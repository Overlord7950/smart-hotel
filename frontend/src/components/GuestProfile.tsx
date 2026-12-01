import React, { useState, useEffect } from 'react';
import { translations, Language } from '../i18n/config';
import { PAYMENT_TEXT, PAYMENT_METHOD_NAMES } from './PaymentStep';
import { apiUrl } from '../utils/api';

interface GuestProfileProps {
  user: any;
  token: string;
  lang: Language;
  onUpdate: (updatedUser: any) => void;
  onClose: () => void;
}

const HISTORY_LABELS = {
  ru: {
    title: 'Мои бронирования',
    empty: 'Бронирований пока нет',
    room: 'Номер',
    statuses: { pending: 'Ожидает', confirmed: 'Подтверждено', checked_in: 'Заселён', checked_out: 'Выезд', cancelled: 'Отменено' } as Record<string, string>
  },
  en: {
    title: 'My bookings',
    empty: 'No bookings yet',
    room: 'Room',
    statuses: { pending: 'Pending', confirmed: 'Confirmed', checked_in: 'Checked in', checked_out: 'Checked out', cancelled: 'Cancelled' } as Record<string, string>
  },
  uz: {
    title: 'Mening bronlarim',
    empty: "Hozircha bronlar yo'q",
    room: 'Xona',
    statuses: { pending: 'Kutilmoqda', confirmed: 'Tasdiqlangan', checked_in: 'Joylashgan', checked_out: 'Chiqqan', cancelled: 'Bekor qilingan' } as Record<string, string>
  }
};

export const GuestProfile: React.FC<GuestProfileProps> = ({ user, token, lang, onUpdate, onClose }) => {
  const [firstName, setFirstName] = useState(user.first_name);
  const [lastName, setLastName] = useState(user.last_name);
  const [phone, setPhone] = useState(user.phone.replace('+998', ''));
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [bookings, setBookings] = useState<any[]>([]);

  const t = translations[lang].auth;
  const commonT = translations[lang].common;
  const h = HISTORY_LABELS[lang];
  const pt = PAYMENT_TEXT[lang];

  const paymentInfo = (b: any) => {
    const list: any[] = Array.isArray(b.payments) ? b.payments : [];
    const pre = list.find((p) => p.type === 'prepayment');
    const rest = list.find((p) => p.type === 'remaining');
    if (pre?.status === 'refunded') return { label: pt.statusRefunded, color: 'text-slate-400', method: pre.method, remaining: 0 };
    if (pre?.status === 'paid' && (!rest || rest.status === 'paid')) return { label: pt.statusFull, color: 'text-emerald-400', method: pre.method, remaining: 0 };
    if (pre?.status === 'paid') return { label: pt.statusPrepaid, color: 'text-indigo-400', method: pre.method, remaining: Number(rest?.amount || b.remaining_amount) };
    return { label: pt.statusPending, color: 'text-amber-400', method: pre?.method, remaining: Number(b.remaining_amount) };
  };

  useEffect(() => {
    let cancelled = false;
    fetch(apiUrl('/api/v1/bookings/my'), { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((result) => {
        if (!cancelled && result.success) setBookings(result.data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    if (value.length <= 9) {
      setPhone(value);
      setError(null);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length !== 9) {
      setError(t.phoneRequired);
      return;
    }
    try {
      const response = await fetch(apiUrl('/api/v1/auth/profile'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          phone: '+998' + phone
        })
      });
      const result = await response.json();
      if (result.success) {
        onUpdate(result.data);
        setSuccess(commonT.success);
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError(result.error?.[`message_${lang}`] || commonT.error);
      }
    } catch (err) {
      setError(t.networkError);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setError(t.password);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t.passwordsDoNotMatch);
      return;
    }
    try {
      const response = await fetch(apiUrl('/api/v1/auth/change-password'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          old_password: oldPassword,
          new_password: newPassword
        })
      });
      const result = await response.json();
      if (result.success) {
        setSuccess(commonT.success);
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError(result.error?.[`message_${lang}`] || commonT.error);
      }
    } catch (err) {
      setError(t.networkError);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
      <div className="bg-slate-800 border border-slate-700 rounded-3xl shadow-2xl max-w-2xl w-full p-8 relative max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-6 right-6 text-slate-400 hover:text-white transition-colors text-2xl">
          &times;
        </button>

        <h2 className="text-3xl font-black text-white mb-8">{t.profileSettings}</h2>

        <div className="space-y-8">
          <form onSubmit={handleProfileUpdate} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{t.firstName}</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => { setFirstName(e.target.value); setError(null); }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{t.lastName}</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => { setLastName(e.target.value); setError(null); }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{t.phone}</label>
              <div className="flex gap-2">
                <span className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-3 text-slate-400">+998</span>
                <input
                  type="text"
                  value={phone}
                  onChange={handlePhoneChange}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none"
                />
              </div>
            </div>
            <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-500 py-3 rounded-xl font-bold text-white">
              {commonT.save}
            </button>
          </form>

          <hr className="border-slate-700" />

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{t.oldPassword}</label>
              <input
                type="password"
                value={oldPassword}
                onChange={(e) => { setOldPassword(e.target.value); setError(null); }}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{t.newPassword}</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => { setNewPassword(e.target.value); setError(null); }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{t.confirmPassword}</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setError(null); }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none"
                />
              </div>
            </div>
            <button type="submit" className="w-full bg-slate-700 hover:bg-slate-600 py-3 rounded-xl font-bold text-white">
              {t.changePassword}
            </button>
          </form>

          <hr className="border-slate-700" />

          <div>
            <h3 className="text-lg font-black text-white mb-4">{h.title}</h3>
            {bookings.length === 0 ? (
              <p className="text-slate-400 text-sm">{h.empty}</p>
            ) : (
              <div className="space-y-2">
                {bookings.map((b) => (
                  <div key={b.id} className="flex justify-between items-center bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm">
                    <div>
                      <div className="font-bold text-white">
                        {h.room} {b.room_number} · {(translations[lang].categories as Record<string, string>)[b.code] || b.code}
                      </div>
                      <div className="text-slate-400 text-xs">
                        {b.check_in_date} — {b.check_out_date}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-indigo-400">
                        {Math.round(Number(b.total_amount)).toLocaleString('ru-RU')} {commonT.currency}
                      </div>
                      <div className="text-xs text-slate-400">{h.statuses[b.status] || b.status}</div>
                      {(() => {
                        const info = paymentInfo(b);
                        return (
                          <>
                            <div className={`text-[11px] font-bold ${info.color}`}>
                              {info.label}
                              {info.method ? ` · ${PAYMENT_METHOD_NAMES[info.method] || info.method}` : ''}
                            </div>
                            {info.remaining > 0 && (
                              <div className="text-[11px] text-slate-500">
                                {pt.remainingFixed}: {Math.round(info.remaining).toLocaleString('ru-RU')} {commonT.currency}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && <div className="text-rose-500 text-sm font-bold text-center">{error}</div>}
          {success && <div className="text-emerald-500 text-sm font-bold text-center">{success}</div>}
        </div>
      </div>
    </div>
  );
};
