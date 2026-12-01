import React from 'react';
import { translations, Language } from '../i18n/config';

interface BookingFormProps {
  selectedCategory: 'standard' | 'business' | 'lux';
  onClose: () => void;
  roomCount: number;
  setRoomCount: (val: number) => void;
  maxRooms?: number;
  checkIn: string;
  setCheckIn: (val: string) => void;
  checkOut: string;
  setCheckOut: (val: string) => void;
  guestName: string;
  setGuestName: (val: string) => void;
  guestPhone: string;
  setGuestPhone: (val: string) => void;
  selectedServices: string[];
  handleToggleService: (key: string) => void;
  servicePrices: Record<string, number>;
  nights: number;
  accommodationTotal: number;
  servicesTotal: number;
  grandTotal: number;
  prepayment: number;
  remaining: number;
  handleConfirmBooking: () => void;
  isSubmitting?: boolean;
  submitLabel?: string;
  formError?: string | null;
  lang: Language;
}

const SERVICE_KEYS = ['breakfast', 'transfer', 'spa'] as const;

const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const BookingForm: React.FC<BookingFormProps> = ({
  selectedCategory,
  onClose,
  roomCount,
  setRoomCount,
  maxRooms = 5,
  checkIn,
  setCheckIn,
  checkOut,
  setCheckOut,
  guestName,
  setGuestName,
  guestPhone,
  setGuestPhone,
  selectedServices,
  handleToggleService,
  servicePrices,
  nights,
  accommodationTotal,
  servicesTotal,
  grandTotal,
  prepayment,
  remaining,
  handleConfirmBooking,
  isSubmitting = false,
  submitLabel,
  formError,
  lang
}) => {
  const dict = translations[lang];
  const t = dict.booking;
  const currency = dict.common.currency;
  const fmt = (n: number) => Math.round(n).toLocaleString('ru-RU');

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 9);
    setGuestPhone(digits);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleConfirmBooking();
  };

  return (
    <section className="bg-slate-800/90 border border-indigo-500/30 rounded-3xl p-8 backdrop-blur-xl shadow-2xl max-w-3xl mx-auto animate-fade-in-up">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-2xl font-black text-white">
          {t.title} — {dict.categories[selectedCategory]}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="w-10 h-10 rounded-full bg-slate-700 hover:bg-slate-600 text-white font-bold flex items-center justify-center transition-colors"
        >
          &times;
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{t.fullName} *</label>
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500"
              required
              minLength={3}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{t.guestPhone} *</label>
            <div className="flex gap-2">
              <span className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-3 text-slate-400 font-bold">+998</span>
              <input
                type="tel"
                inputMode="numeric"
                value={guestPhone}
                onChange={handlePhoneChange}
                placeholder="XX XXX XX XX"
                pattern="\d{9}"
                className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{t.checkIn}</label>
            <input
              type="date"
              value={checkIn}
              min={localToday()}
              onChange={(e) => setCheckIn(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{t.checkOut}</label>
            <input
              type="date"
              value={checkOut}
              min={checkIn}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{t.roomCount}</label>
            <input
              type="number"
              min={1}
              max={Math.max(1, maxRooms)}
              value={roomCount}
              onChange={(e) => setRoomCount(Math.min(Math.max(1, parseInt(e.target.value) || 1), Math.max(1, maxRooms)))}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold text-slate-400 mb-3 uppercase">{t.services}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {SERVICE_KEYS.map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => handleToggleService(s)}
                className={`px-4 py-3 rounded-xl border text-sm font-bold transition-all text-left ${
                  selectedServices.includes(s)
                    ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'
                }`}
              >
                <div>{dict.services[s]}</div>
                <div className="text-xs opacity-80">{fmt(servicePrices[s] || 0)} {currency}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-slate-900/80 rounded-2xl p-6 border border-slate-700 space-y-3">
          <div className="flex justify-between text-sm text-slate-300">
            <span>{t.accommodation} ({nights} {t.nights.toLowerCase()} × {roomCount})</span>
            <span className="font-bold">{fmt(accommodationTotal)} {currency}</span>
          </div>
          <div className="flex justify-between text-sm text-slate-300">
            <span>{t.servicesTotal}</span>
            <span className="font-bold">{fmt(servicesTotal)} {currency}</span>
          </div>
          <div className="flex justify-between items-center text-sm pt-3 border-t border-slate-800">
            <span className="text-slate-400 font-bold uppercase">{t.total}:</span>
            <span className="text-xl font-black text-white">{fmt(grandTotal)} {currency}</span>
          </div>
          <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-800">
            <div>
              <p className="text-[10px] font-bold text-indigo-400 uppercase mb-1">{t.prepayment}</p>
              <p className="text-lg font-black text-indigo-400">{fmt(prepayment)} {currency}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">{t.remaining}</p>
              <p className="text-lg font-black text-slate-300">{fmt(remaining)} {currency}</p>
            </div>
          </div>
        </div>

        {formError && (
          <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 px-4 py-3 rounded-xl text-sm font-bold">
            {formError}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 disabled:cursor-wait py-4 rounded-xl font-black text-white shadow-xl shadow-indigo-600/30 transition-all active:scale-95 text-lg"
        >
          {isSubmitting ? t.processing : submitLabel || t.confirm}
        </button>
      </form>
    </section>
  );
};
