import React, { useEffect, useMemo, useState } from 'react';
import { Language } from '../i18n/config';
import {
  CLEANING_TEXT,
  CLEANING_TIME_SLOTS,
  CLEANING_STATUS_STYLES,
  CleaningRequest,
  CleaningStatus,
  isSlotPast,
  hasFreeSlot,
  firstFreeSlot,
  defaultCleaningDate,
  slotOptions,
  useClockTick
} from '../i18n/cleaning';
import { localDateString } from '../utils/roomSync';

interface CleaningFeedProps {
  lang: Language;
  requests: CleaningRequest[];
  highlightIds: number[];
  onChangeStatus: (request: CleaningRequest, status: CleaningStatus) => void;
  onOpenRoom: (roomId: number) => void;
}

const ACTIVE: CleaningStatus[] = ['pending', 'accepted', 'in_progress'];

export const CleaningFeed: React.FC<CleaningFeedProps> = ({ lang, requests, highlightIds, onChangeStatus, onOpenRoom }) => {
  const t = CLEANING_TEXT[lang];
  const [filter, setFilter] = useState<'active' | 'all'>('active');
  const [collapsed, setCollapsed] = useState(false);

  const visible = useMemo(
    () => (filter === 'active' ? requests.filter((r) => ACTIVE.includes(r.status)) : requests),
    [requests, filter]
  );
  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  return (
    <section className="mb-6 bg-slate-900 border border-white/5 rounded-2xl" aria-label={t.feedTitle}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-white/5">
        <button type="button" onClick={() => setCollapsed((v) => !v)} className="flex items-center gap-3 text-left">
          <h2 className="text-sm font-black uppercase tracking-wider">🧹 {t.feedTitle}</h2>
          {pendingCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-yellow-400 text-slate-900 text-xs font-black animate-pulse">{pendingCount}</span>
          )}
          <span className="text-slate-500 text-xs">{collapsed ? '▼' : '▲'}</span>
        </button>
        {!collapsed && (
          <div className="flex gap-1 bg-slate-950 p-1 rounded-lg">
            {(['active', 'all'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-md text-xs font-bold ${filter === f ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                {f === 'active' ? t.active : t.all}
              </button>
            ))}
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="max-h-72 overflow-y-auto divide-y divide-white/5" aria-live="polite">
          {visible.length === 0 ? (
            <p className="px-5 py-4 text-sm text-slate-500">{t.feedEmpty}</p>
          ) : (
            visible.map((r) => (
              <div
                key={r.id}
                className={`px-5 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors ${
                  highlightIds.includes(r.id) ? 'bg-yellow-400/10' : ''
                }`}
              >
                <button type="button" onClick={() => onOpenRoom(r.room_id)} className="text-left">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-black">
                      {t.room} {r.room_number}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${CLEANING_STATUS_STYLES[r.status]}`}>
                      {t.statuses[r.status]}
                    </span>
                    <span className="text-[10px] uppercase text-slate-500 font-bold">
                      {r.source === 'guest' ? t.fromGuest : t.fromReception}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300">
                    🕒 <b className="text-white">{r.scheduled_date} {r.scheduled_time}</b>
                    {r.guest_name && (
                      <>
                        {' '}
                        · {t.guest}: {r.guest_name}
                      </>
                    )}
                  </div>
                  {r.note && <div className="text-xs text-slate-500">«{r.note}»</div>}
                </button>
                {ACTIVE.includes(r.status) && (
                  <div className="flex gap-1.5">
                    {r.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => onChangeStatus(r, 'accepted')}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white"
                      >
                        {t.accept}
                      </button>
                    )}
                    {r.status !== 'in_progress' && (
                      <button
                        type="button"
                        onClick={() => onChangeStatus(r, 'in_progress')}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-orange-500 hover:bg-orange-400 text-white"
                      >
                        {t.start}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onChangeStatus(r, 'done')}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white"
                    >
                      {t.finish}
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeStatus(r, 'cancelled')}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-700 hover:bg-slate-600 text-slate-200"
                    >
                      {t.cancel}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
};

interface RoomCleaningEditorProps {
  lang: Language;
  roomStatus: string;
  current: CleaningRequest | null;
  saving: boolean;
  error: string | null;
  onSave: (payload: { date: string; time: string; note: string; setOrange: boolean }) => void;
  onChangeStatus: (request: CleaningRequest, status: CleaningStatus) => void;
}

export const RoomCleaningEditor: React.FC<RoomCleaningEditorProps> = ({
  lang,
  roomStatus,
  current,
  saving,
  error,
  onSave,
  onChangeStatus
}) => {
  const t = CLEANING_TEXT[lang];
  const clock = useClockTick();
  const today = localDateString(0);
  const tomorrow = localDateString(1);
  const initialDate = current && current.scheduled_date >= today ? current.scheduled_date : defaultCleaningDate(today, tomorrow);
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState(() =>
    current && current.scheduled_date === initialDate && !isSlotPast(initialDate, current.scheduled_time, today)
      ? current.scheduled_time
      : firstFreeSlot(initialDate, today)
  );
  const [note, setNote] = useState(current?.note || '');
  const occupied = roomStatus === 'red';
  const [setOrange, setSetOrange] = useState(!occupied && roomStatus !== 'orange');

  useEffect(() => {
    const nextDate = current && current.scheduled_date >= today ? current.scheduled_date : defaultCleaningDate(today, tomorrow);
    setDate(nextDate);
    setTime(
      current && current.scheduled_date === nextDate && !isSlotPast(nextDate, current.scheduled_time, today)
        ? current.scheduled_time
        : firstFreeSlot(nextDate, today)
    );
    setNote(current?.note || '');
  }, [current?.id, current?.scheduled_date, current?.scheduled_time]);

  useEffect(() => {
    if (occupied) setSetOrange(false);
  }, [occupied]);

  const options = useMemo(() => slotOptions(current && current.scheduled_date === date ? current.scheduled_time : null), [current, date]);
  const dateHasSlots = hasFreeSlot(date, today);

  useEffect(() => {
    if (date < today || (date === today && !hasFreeSlot(today, today))) {
      setDate(tomorrow);
    }
  }, [date, today, tomorrow, clock]);

  useEffect(() => {
    if (isSlotPast(date, time, today) || !options.includes(time)) {
      setTime(firstFreeSlot(date, today));
    }
  }, [date, time, today, options, clock]);

  return (
    <div className="bg-orange-500/10 border border-orange-500/30 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-black uppercase text-orange-300">🧹 {t.roomCleaning}</h3>
        {current ? (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${CLEANING_STATUS_STYLES[current.status]}`}>
            {t.statuses[current.status]}
          </span>
        ) : null}
      </div>
      <p className="text-xs text-slate-300">
        {current ? (
          <>
            {t.currentSchedule}: <b className="text-white">{current.scheduled_date} {current.scheduled_time}</b>
            {' · '}
            {current.source === 'guest' ? t.fromGuest : t.fromReception}
            {current.note ? ` · «${current.note}»` : ''}
          </>
        ) : (
          t.noSchedule
        )}
      </p>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="room-cleaning-date" className="block text-[10px] font-black uppercase text-slate-400 mb-1">
            {t.date}
          </label>
          <input
            id="room-cleaning-date"
            type="date"
            value={date}
            min={today}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm outline-none"
          />
        </div>
        <div>
          <label htmlFor="room-cleaning-time" className="block text-[10px] font-black uppercase text-slate-400 mb-1">
            {t.time}
          </label>
          <select
            id="room-cleaning-time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm outline-none"
          >
            {options.map((slot) => {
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
      <input
        value={note}
        maxLength={300}
        onChange={(e) => setNote(e.target.value)}
        placeholder={t.notePlaceholder}
        aria-label={t.note}
        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm outline-none"
      />

      <label className={`flex items-start gap-2 text-xs ${occupied ? 'text-slate-500' : 'text-slate-300 cursor-pointer'}`}>
        <input
          type="checkbox"
          checked={setOrange}
          disabled={occupied || roomStatus === 'orange'}
          onChange={(e) => setSetOrange(e.target.checked)}
          className="mt-0.5 w-4 h-4 accent-orange-500"
        />
        <span>{occupied ? t.occupiedNoOrange : t.setOrange}</span>
      </label>

      {!dateHasSlots && <p className="text-xs text-yellow-300">{t.noSlotsToday}</p>}

      {error && (
        <div role="alert" className="bg-rose-500/10 border border-rose-500/30 text-rose-400 px-3 py-2 rounded-xl text-xs font-bold">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={saving || !dateHasSlots}
          onClick={() => {
            if (isSlotPast(date, time, today)) {
              setTime(firstFreeSlot(date, today));
              return;
            }
            onSave({ date, time, note, setOrange: setOrange && !occupied });
          }}
          className="flex-1 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider text-white bg-orange-500 hover:bg-orange-400 disabled:bg-slate-700"
        >
          {saving ? '...' : t.save}
        </button>
        {current && current.status !== 'in_progress' && (
          <button
            type="button"
            onClick={() => onChangeStatus(current, 'in_progress')}
            className="px-3 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-orange-300"
          >
            {t.start}
          </button>
        )}
        {current && (
          <button
            type="button"
            onClick={() => onChangeStatus(current, 'done')}
            className="px-3 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white"
          >
            {t.finish}
          </button>
        )}
      </div>
    </div>
  );
};
