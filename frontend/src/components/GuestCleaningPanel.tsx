import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Language } from '../i18n/config';
import {
  CLEANING_TEXT,
  CLEANING_TIME_SLOTS,
  CLEANING_STATUS_STYLES,
  CleaningRequest,
  cleaningError,
  isSlotPast,
  hasFreeSlot,
  firstFreeSlot,
  defaultCleaningDate,
  useClockTick
} from '../i18n/cleaning';
import { broadcastCleaningUpdate, localDateString } from '../utils/roomSync';
import { apiUrl } from '../utils/api';

interface CleaningRoomOption {
  bookingId: number;
  roomNumber: string;
  status: string;
  checkOut: string;
}

interface GuestCleaningPanelProps {
  lang: Language;
  token: string;
  rooms: CleaningRoomOption[];
  refreshSignal: number;
  onNotify: (message: string) => void;
  onAuthExpired: () => void;
}

export const GuestCleaningPanel: React.FC<GuestCleaningPanelProps> = ({
  lang,
  token,
  rooms,
  refreshSignal,
  onNotify,
  onAuthExpired
}) => {
  const t = CLEANING_TEXT[lang];
  const authExpiredRef = useRef(onAuthExpired);
  authExpiredRef.current = onAuthExpired;
  const clock = useClockTick();
  const today = localDateString(0);
  const tomorrow = localDateString(1);
  const eligible = useMemo(() => rooms.filter((r) => r.status === 'checked_in'), [rooms]);

  const [bookingId, setBookingId] = useState<number | null>(eligible[0]?.bookingId ?? null);
  const initialMax = eligible[0]?.checkOut;
  const [date, setDate] = useState(() => defaultCleaningDate(today, tomorrow, initialMax));
  const [time, setTime] = useState(() => firstFreeSlot(defaultCleaningDate(today, tomorrow, initialMax), today));
  const [note, setNote] = useState('');
  const [requests, setRequests] = useState<CleaningRequest[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eligible.some((r) => r.bookingId === bookingId)) {
      setBookingId(eligible[0]?.bookingId ?? null);
    }
  }, [eligible, bookingId]);

  const selectedRoom = eligible.find((r) => r.bookingId === bookingId) || null;
  const maxDate = selectedRoom?.checkOut || today;

  const dateHasSlots = hasFreeSlot(date, today);

  useEffect(() => {
    if (date === today && !hasFreeSlot(today, today) && tomorrow <= maxDate) {
      setDate(tomorrow);
    }
  }, [date, today, tomorrow, maxDate]);

  useEffect(() => {
    if (date < today) setDate(defaultCleaningDate(today, tomorrow, maxDate));
  }, [date, today, tomorrow, maxDate]);

  useEffect(() => {
    if (isSlotPast(date, time, today) || !CLEANING_TIME_SLOTS.includes(time)) {
      setTime(firstFreeSlot(date, today));
    }
  }, [date, time, today, clock]);

  const loadRequests = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/v1/cleaning/my'), { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401) {
        authExpiredRef.current();
        return;
      }
      const result = await res.json();
      if (result.success) setRequests(result.data);
    } catch {
    }
  }, [token]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests, refreshSignal]);

  const activeForRoom = requests.find(
    (r) => r.booking_id === bookingId && (r.status === 'pending' || r.status === 'accepted')
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom || submitting) return;
    if (!dateHasSlots || isSlotPast(date, time, today)) {
      setError(t.noSlotsToday);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(apiUrl('/api/v1/cleaning'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ booking_id: selectedRoom.bookingId, date, time, note })
      });
      if (res.status === 401) {
        onAuthExpired();
        return;
      }
      const result = await res.json();
      if (!result.success) {
        setError(cleaningError(result, lang, t.errorGeneric));
        return;
      }
      const request: CleaningRequest = result.data;
      broadcastCleaningUpdate({
        id: request.id,
        room_number: request.room_number,
        scheduled_date: request.scheduled_date,
        scheduled_time: request.scheduled_time,
        status: request.status,
        source: request.source,
        kind: result.created ? 'requested' : 'rescheduled'
      });
      setNote('');
      onNotify(`${result.created ? t.sent : t.updated}: ${t.room} ${request.room_number}, ${request.scheduled_date} ${request.scheduled_time}`);
      loadRequests();
    } catch {
      setError(t.networkError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (request: CleaningRequest) => {
    try {
      const res = await fetch(apiUrl(`/api/v1/cleaning/${request.id}/cancel`), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const result = await res.json();
      if (!result.success) {
        setError(cleaningError(result, lang, t.errorGeneric));
        return;
      }
      broadcastCleaningUpdate({
        id: request.id,
        room_number: request.room_number,
        scheduled_date: request.scheduled_date,
        scheduled_time: request.scheduled_time,
        status: 'cancelled',
        kind: 'cancelled'
      });
      onNotify(t.cancelled);
      loadRequests();
    } catch {
      setError(t.networkError);
    }
  };

  return (
    <div className="bg-slate-900/60 rounded-2xl p-5 border border-slate-700 space-y-4">
      <div>
        <h3 className="text-sm font-black uppercase text-white">🧹 {t.guestTitle}</h3>
        <p className="text-xs text-slate-400 mt-1">{eligible.length > 0 ? t.guestHint : t.notCheckedIn}</p>
      </div>

      {eligible.length > 0 && (
        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="cleaning-room" className="block text-[10px] font-black uppercase text-slate-400 mb-1">
                {t.room}
              </label>
              <select
                id="cleaning-room"
                value={bookingId ?? ''}
                onChange={(e) => setBookingId(parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {eligible.map((r) => (
                  <option key={r.bookingId} value={r.bookingId}>
                    {r.roomNumber}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cleaning-date" className="block text-[10px] font-black uppercase text-slate-400 mb-1">
                {t.date}
              </label>
              <input
                id="cleaning-date"
                type="date"
                value={date}
                min={today}
                max={maxDate}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="cleaning-time" className="block text-[10px] font-black uppercase text-slate-400 mb-1">
                {t.time}
              </label>
              <select
                id="cleaning-time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {CLEANING_TIME_SLOTS.map((slot) => {
                  const past = isSlotPast(date, slot, today);
                  return (
                    <option key={slot} value={slot} disabled={past}>
                      {past ? `${slot} (${t.slotPast})` : slot}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="cleaning-note" className="block text-[10px] font-black uppercase text-slate-400 mb-1">
              {t.note}
            </label>
            <input
              id="cleaning-note"
              value={note}
              maxLength={300}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.notePlaceholder}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {!dateHasSlots && <p className="text-xs text-yellow-300">{t.noSlotsToday}</p>}

          {error && (
            <div role="alert" className="bg-rose-500/10 border border-rose-500/30 text-rose-400 px-3 py-2 rounded-xl text-xs font-bold">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !dateHasSlots}
            className="w-full py-3 rounded-xl font-black text-sm text-white bg-orange-500 hover:bg-orange-400 disabled:bg-slate-700 transition-all"
          >
            {submitting ? t.sending : activeForRoom ? t.reschedule : t.request}
          </button>
        </form>
      )}

      <div>
        <h4 className="text-[10px] font-black uppercase text-slate-400 mb-2">{t.myRequests}</h4>
        {requests.length === 0 ? (
          <p className="text-xs text-slate-500">{t.none}</p>
        ) : (
          <ul className="space-y-2">
            {requests.slice(0, 6).map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2 text-xs">
                <div>
                  <div className="font-bold text-white">
                    {t.room} {r.room_number} · {r.scheduled_date} {r.scheduled_time}
                  </div>
                  {r.note && <div className="text-slate-500">{r.note}</div>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${CLEANING_STATUS_STYLES[r.status]}`}>
                    {t.statuses[r.status]}
                  </span>
                  {(r.status === 'pending' || r.status === 'accepted') && (
                    <button type="button" onClick={() => handleCancel(r)} className="text-rose-400 hover:text-rose-300 font-bold">
                      {t.cancel}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
