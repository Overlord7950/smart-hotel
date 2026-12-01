import React, { useMemo, useState } from 'react';
import { Language, translations } from '../i18n/config';

export type PaymentMethod = 'uzcard' | 'humo' | 'visa' | 'mastercard' | 'payme' | 'click';

export interface PaymentSummary {
  category: 'standard' | 'business' | 'lux';
  roomCount: number;
  checkIn: string;
  checkOut: string;
  nights: number;
  guestName: string;
  guestPhone: string;
  services: string[];
  accommodationTotal: number;
  servicesTotal: number;
  grandTotal: number;
  prepayment: number;
  remaining: number;
}

export interface PaymentReceipt {
  method: PaymentMethod;
  transactions: Array<{ bookingId: number; roomNumber: string; transactionId: string; prepaid: number; remaining: number }>;
  paidAt: string;
  totalPaid: number;
  totalRemaining: number;
  grandTotal: number;
  checkIn: string;
  checkOut: string;
}

const CARD_METHODS: PaymentMethod[] = ['uzcard', 'humo', 'visa', 'mastercard'];
const WALLET_METHODS: PaymentMethod[] = ['payme', 'click'];

export const PAYMENT_METHOD_NAMES: Record<string, string> = {
  uzcard: 'Uzcard',
  humo: 'Humo',
  visa: 'Visa',
  mastercard: 'Mastercard',
  payme: 'Payme',
  click: 'Click',
  cash: 'Cash',
  online: 'Online'
};

const METHOD_STYLES: Record<PaymentMethod, string> = {
  uzcard: 'from-sky-600 to-blue-800',
  humo: 'from-emerald-600 to-teal-800',
  visa: 'from-indigo-600 to-blue-900',
  mastercard: 'from-orange-500 to-rose-700',
  payme: 'from-cyan-500 to-teal-600',
  click: 'from-blue-500 to-indigo-700'
};

export const PAYMENT_TEXT = {
  ru: {
    title: 'Подтверждение оплаты',
    goToPayment: 'Перейти к оплате',
    subtitle: 'Для гарантии бронирования внесите предоплату 20%',
    summary: 'Детали бронирования',
    guest: 'Гость',
    stay: 'Период',
    rooms: 'Номеров',
    nights: 'ночей',
    accommodation: 'Проживание',
    services: 'Доп. услуги',
    total: 'Итого',
    payNow: 'К оплате сейчас (20%)',
    payLater: 'Остаток 80% — при заселении',
    fixedNote: 'Сумма остатка фиксируется в момент оплаты и не изменится.',
    method: 'Способ оплаты',
    cards: 'Банковская карта',
    wallets: 'Платёжные системы',
    cardNumber: 'Номер карты',
    expiry: 'Срок (ММ/ГГ)',
    holder: 'Имя на карте',
    walletPhone: 'Телефон, привязанный к кошельку',
    walletNote: 'Запрос на оплату будет отправлен в приложение',
    agree: 'Я согласен с условиями: предоплата 20% списывается сейчас, остаток 80% оплачивается при заселении.',
    confirm: 'Оплатить',
    processing: 'Обработка платежа...',
    back: 'Назад к бронированию',
    secure: 'Данные карты не сохраняются на сервере отеля',
    errMethod: 'Выберите способ оплаты',
    errCard: 'Введите 16 цифр номера карты',
    errExpiry: 'Введите корректный срок действия карты',
    errHolder: 'Введите имя владельца карты',
    errPhone: 'Телефон: ровно 9 цифр после +998',
    errAgree: 'Подтвердите согласие с условиями оплаты',
    successTitle: 'Оплата прошла успешно',
    successSub: 'Бронирование подтверждено',
    paid: 'Оплачено (предоплата 20%)',
    remainingFixed: 'Остаток 80% к оплате при заселении',
    transaction: 'Транзакция',
    paidAt: 'Дата оплаты',
    paymentMethod: 'Способ оплаты',
    status: 'Статус оплаты',
    statusPrepaid: 'Предоплата внесена',
    statusFull: 'Оплачено полностью',
    statusPending: 'Ожидает оплаты',
    statusRefunded: 'Возвращено',
    toBooking: 'Перейти к моей брони',
    room: 'Номер'
  },
  en: {
    title: 'Payment confirmation',
    goToPayment: 'Proceed to payment',
    subtitle: 'Pay a 20% prepayment to guarantee your booking',
    summary: 'Booking details',
    guest: 'Guest',
    stay: 'Stay',
    rooms: 'Rooms',
    nights: 'nights',
    accommodation: 'Accommodation',
    services: 'Extra services',
    total: 'Total',
    payNow: 'Pay now (20%)',
    payLater: 'Remaining 80% — at check-in',
    fixedNote: 'The remaining amount is fixed at the moment of payment and will not change.',
    method: 'Payment method',
    cards: 'Bank card',
    wallets: 'Payment systems',
    cardNumber: 'Card number',
    expiry: 'Expiry (MM/YY)',
    holder: 'Cardholder name',
    walletPhone: 'Phone linked to the wallet',
    walletNote: 'A payment request will be sent to the app',
    agree: 'I agree: the 20% prepayment is charged now, the remaining 80% is paid at check-in.',
    confirm: 'Pay',
    processing: 'Processing payment...',
    back: 'Back to booking',
    secure: 'Card details are not stored on the hotel server',
    errMethod: 'Choose a payment method',
    errCard: 'Enter the 16-digit card number',
    errExpiry: 'Enter a valid expiry date',
    errHolder: 'Enter the cardholder name',
    errPhone: 'Phone: exactly 9 digits after +998',
    errAgree: 'Please accept the payment terms',
    successTitle: 'Payment successful',
    successSub: 'Booking confirmed',
    paid: 'Paid (20% prepayment)',
    remainingFixed: 'Remaining 80% due at check-in',
    transaction: 'Transaction',
    paidAt: 'Paid at',
    paymentMethod: 'Payment method',
    status: 'Payment status',
    statusPrepaid: 'Prepayment received',
    statusFull: 'Fully paid',
    statusPending: 'Awaiting payment',
    statusRefunded: 'Refunded',
    toBooking: 'Go to my booking',
    room: 'Room'
  },
  uz: {
    title: 'To\'lovni tasdiqlash',
    goToPayment: 'To\'lovga o\'tish',
    subtitle: 'Bronni kafolatlash uchun 20% oldindan to\'lov qiling',
    summary: 'Bron tafsilotlari',
    guest: 'Mehmon',
    stay: 'Davr',
    rooms: 'Xonalar',
    nights: 'kecha',
    accommodation: 'Yashash',
    services: 'Qo\'shimcha xizmatlar',
    total: 'Jami',
    payNow: 'Hozir to\'lanadi (20%)',
    payLater: 'Qoldiq 80% — joylashishda',
    fixedNote: 'Qoldiq summasi to\'lov paytida qayd etiladi va o\'zgarmaydi.',
    method: 'To\'lov usuli',
    cards: 'Bank kartasi',
    wallets: 'To\'lov tizimlari',
    cardNumber: 'Karta raqami',
    expiry: 'Amal qilish muddati (OO/YY)',
    holder: 'Karta egasining ismi',
    walletPhone: 'Hamyonga bog\'langan telefon',
    walletNote: 'To\'lov so\'rovi ilovaga yuboriladi',
    agree: 'Roziman: 20% oldindan to\'lov hozir yechiladi, qolgan 80% joylashishda to\'lanadi.',
    confirm: 'To\'lash',
    processing: 'To\'lov amalga oshirilmoqda...',
    back: 'Bronga qaytish',
    secure: 'Karta ma\'lumotlari mehmonxona serverida saqlanmaydi',
    errMethod: 'To\'lov usulini tanlang',
    errCard: 'Karta raqamining 16 ta raqamini kiriting',
    errExpiry: 'Karta muddatini to\'g\'ri kiriting',
    errHolder: 'Karta egasining ismini kiriting',
    errPhone: 'Telefon: +998 dan keyin aynan 9 ta raqam',
    errAgree: 'To\'lov shartlariga roziligingizni tasdiqlang',
    successTitle: 'To\'lov muvaffaqiyatli o\'tdi',
    successSub: 'Bron tasdiqlandi',
    paid: 'To\'langan (20% oldindan to\'lov)',
    remainingFixed: 'Qoldiq 80% joylashishda to\'lanadi',
    transaction: 'Tranzaksiya',
    paidAt: 'To\'lov sanasi',
    paymentMethod: 'To\'lov usuli',
    status: 'To\'lov holati',
    statusPrepaid: 'Oldindan to\'lov qilingan',
    statusFull: 'To\'liq to\'langan',
    statusPending: 'To\'lov kutilmoqda',
    statusRefunded: 'Qaytarilgan',
    toBooking: 'Mening bronimga o\'tish',
    room: 'Xona'
  }
};

const fmt = (n: number) => Math.round(n).toLocaleString('ru-RU');

const formatCard = (digits: string) => digits.replace(/(\d{4})(?=\d)/g, '$1 ');

const isValidExpiry = (value: string) => {
  const m = /^(\d{2})\/(\d{2})$/.exec(value);
  if (!m) return false;
  const month = parseInt(m[1], 10);
  const year = 2000 + parseInt(m[2], 10);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
};

interface PaymentStepProps {
  lang: Language;
  summary: PaymentSummary;
  isSubmitting: boolean;
  serverError: string | null;
  onBack: () => void;
  onConfirm: (method: PaymentMethod) => void;
}

export const PaymentStep: React.FC<PaymentStepProps> = ({ lang, summary, isSubmitting, serverError, onBack, onConfirm }) => {
  const t = PAYMENT_TEXT[lang];
  const dict = translations[lang];
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [holder, setHolder] = useState('');
  const [walletPhone, setWalletPhone] = useState(summary.guestPhone);
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isCard = method !== null && CARD_METHODS.includes(method);
  const isWallet = method !== null && WALLET_METHODS.includes(method);

  const serviceNames = useMemo(
    () => summary.services.map((s) => (dict.services as Record<string, string>)[s] || s).join(', '),
    [summary.services, dict]
  );

  const handleExpiry = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    setExpiry(digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!method) return setError(t.errMethod);
    if (isCard) {
      if (!/^\d{16}$/.test(cardNumber)) return setError(t.errCard);
      if (!isValidExpiry(expiry)) return setError(t.errExpiry);
      if (holder.trim().length < 2) return setError(t.errHolder);
    }
    if (isWallet && !/^\d{9}$/.test(walletPhone)) return setError(t.errPhone);
    if (!agree) return setError(t.errAgree);
    setError(null);
    onConfirm(method);
  };

  const methodButton = (m: PaymentMethod) => (
    <button
      type="button"
      key={m}
      onClick={() => {
        setMethod(m);
        setError(null);
      }}
      aria-pressed={method === m}
      className={`relative h-16 rounded-2xl bg-gradient-to-br ${METHOD_STYLES[m]} font-black text-white text-sm tracking-wide transition-all ${
        method === m ? 'ring-4 ring-white/80 scale-[1.03]' : 'opacity-70 hover:opacity-100'
      }`}
    >
      {PAYMENT_METHOD_NAMES[m]}
      {method === m && <span className="absolute top-1.5 right-2 text-xs">✓</span>}
    </button>
  );

  return (
    <section className="bg-slate-800/90 border border-indigo-500/30 rounded-3xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl max-w-4xl mx-auto animate-fade-in-up">
      <div className="mb-6">
        <h2 className="text-2xl font-black text-white">{t.title}</h2>
        <p className="text-slate-400 text-sm">{t.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <aside className="lg:col-span-2 bg-slate-900/80 rounded-2xl p-5 border border-slate-700 space-y-3 text-sm h-fit">
          <h3 className="text-xs font-black uppercase text-slate-400">{t.summary}</h3>
          <div className="text-lg font-black text-white">{dict.categories[summary.category]}</div>
          <div className="text-slate-300">
            {t.guest}: <b className="text-white">{summary.guestName}</b>
          </div>
          <div className="text-slate-300">+998 {summary.guestPhone}</div>
          <div className="text-slate-300">
            {t.stay}: {summary.checkIn} — {summary.checkOut} ({summary.nights} {t.nights})
          </div>
          <div className="text-slate-300">
            {t.rooms}: {summary.roomCount}
          </div>
          {serviceNames && (
            <div className="text-slate-300">
              {t.services}: {serviceNames}
            </div>
          )}
          <div className="pt-3 border-t border-slate-800 space-y-1.5">
            <div className="flex justify-between text-slate-400">
              <span>{t.accommodation}</span>
              <span>{fmt(summary.accommodationTotal)} {dict.common.currency}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>{t.services}</span>
              <span>{fmt(summary.servicesTotal)} {dict.common.currency}</span>
            </div>
            <div className="flex justify-between font-black text-white">
              <span>{t.total}</span>
              <span>{fmt(summary.grandTotal)} {dict.common.currency}</span>
            </div>
          </div>
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <div className="bg-indigo-600/20 border border-indigo-500/40 rounded-xl p-3">
              <div className="text-[10px] font-black uppercase text-indigo-300">{t.payNow}</div>
              <div className="text-2xl font-black text-white">{fmt(summary.prepayment)} {dict.common.currency}</div>
            </div>
            <div className="bg-slate-950/60 border border-slate-700 rounded-xl p-3">
              <div className="text-[10px] font-black uppercase text-slate-400">{t.payLater}</div>
              <div className="text-lg font-black text-slate-200">{fmt(summary.remaining)} {dict.common.currency}</div>
            </div>
            <p className="text-[11px] text-slate-500">{t.fixedNote}</p>
          </div>
        </aside>

        <form onSubmit={handleSubmit} className="lg:col-span-3 space-y-5" noValidate>
          <div>
            <h3 className="text-xs font-black uppercase text-slate-400 mb-3">
              {t.method} — {t.cards}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{CARD_METHODS.map(methodButton)}</div>
          </div>
          <div>
            <h3 className="text-xs font-black uppercase text-slate-400 mb-3">{t.wallets}</h3>
            <div className="grid grid-cols-2 gap-3">{WALLET_METHODS.map(methodButton)}</div>
          </div>

          {isCard && (
            <div className="space-y-3 bg-slate-900/60 border border-slate-700 rounded-2xl p-4">
              <div>
                <label htmlFor="card-number" className="block text-xs font-bold text-slate-400 mb-2 uppercase">
                  {t.cardNumber}
                </label>
                <input
                  id="card-number"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  value={formatCard(cardNumber)}
                  onChange={(e) => {
                    setCardNumber(e.target.value.replace(/\D/g, '').slice(0, 16));
                    setError(null);
                  }}
                  placeholder="0000 0000 0000 0000"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white tracking-widest outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="card-expiry" className="block text-xs font-bold text-slate-400 mb-2 uppercase">
                    {t.expiry}
                  </label>
                  <input
                    id="card-expiry"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    value={expiry}
                    onChange={(e) => handleExpiry(e.target.value)}
                    placeholder="MM/YY"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label htmlFor="card-holder" className="block text-xs font-bold text-slate-400 mb-2 uppercase">
                    {t.holder}
                  </label>
                  <input
                    id="card-holder"
                    autoComplete="cc-name"
                    value={holder}
                    onChange={(e) => {
                      setHolder(e.target.value.toUpperCase());
                      setError(null);
                    }}
                    placeholder="IVAN IVANOV"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-500">🔒 {t.secure}</p>
            </div>
          )}

          {isWallet && (
            <div className="space-y-2 bg-slate-900/60 border border-slate-700 rounded-2xl p-4">
              <label htmlFor="wallet-phone" className="block text-xs font-bold text-slate-400 uppercase">
                {t.walletPhone}
              </label>
              <div className="flex gap-2">
                <span className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-3 text-slate-400 font-bold">+998</span>
                <input
                  id="wallet-phone"
                  inputMode="numeric"
                  value={walletPhone}
                  onChange={(e) => {
                    setWalletPhone(e.target.value.replace(/\D/g, '').slice(0, 9));
                    setError(null);
                  }}
                  className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <p className="text-[11px] text-slate-500">{t.walletNote}</p>
            </div>
          )}

          <label className="flex items-start gap-3 text-sm text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => {
                setAgree(e.target.checked);
                setError(null);
              }}
              className="mt-1 w-4 h-4 accent-indigo-500"
            />
            <span>{t.agree}</span>
          </label>

          {(error || serverError) && (
            <div role="alert" className="bg-rose-500/10 border border-rose-500/30 text-rose-400 px-4 py-3 rounded-xl text-sm font-bold">
              {error || serverError}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-3">
            <button
              type="button"
              onClick={onBack}
              disabled={isSubmitting}
              className="sm:w-1/3 py-4 rounded-xl font-bold text-slate-300 bg-slate-700 hover:bg-slate-600 disabled:opacity-50"
            >
              {t.back}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:cursor-wait py-4 rounded-xl font-black text-white shadow-xl shadow-emerald-600/30 transition-all active:scale-95 text-lg"
            >
              {isSubmitting ? t.processing : `${t.confirm} ${fmt(summary.prepayment)} ${dict.common.currency}`}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

interface PaymentSuccessProps {
  lang: Language;
  receipt: PaymentReceipt;
  onClose: () => void;
}

export const PaymentSuccess: React.FC<PaymentSuccessProps> = ({ lang, receipt, onClose }) => {
  const t = PAYMENT_TEXT[lang];
  const currency = translations[lang].common.currency;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" className="bg-slate-900 border border-emerald-500/40 rounded-3xl p-8 max-w-lg w-full shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="w-16 h-16 rounded-full bg-emerald-600 flex items-center justify-center text-3xl font-black mb-4">✓</div>
        <h2 className="text-2xl font-black text-white">{t.successTitle}</h2>
        <p className="text-emerald-400 font-bold mb-6">{t.successSub}</p>

        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-slate-300">
            <span>{t.paymentMethod}</span>
            <b className="text-white">{PAYMENT_METHOD_NAMES[receipt.method]}</b>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>{t.paidAt}</span>
            <b className="text-white">{new Date(receipt.paidAt).toLocaleString('ru-RU')}</b>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>{t.stay}</span>
            <b className="text-white">
              {receipt.checkIn} — {receipt.checkOut}
            </b>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>{t.status}</span>
            <b className="text-emerald-400">{t.statusPrepaid}</b>
          </div>
        </div>

        <div className="mt-5 space-y-2">
          {receipt.transactions.map((tx) => (
            <div key={tx.bookingId} className="bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-3 text-xs flex justify-between gap-3">
              <div>
                <div className="font-bold text-white">
                  {t.room} {tx.roomNumber}
                </div>
                <div className="text-slate-500 font-mono">
                  {t.transaction}: {tx.transactionId}
                </div>
              </div>
              <div className="text-right font-bold text-emerald-400">
                {fmt(tx.prepaid)} {currency}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 mt-5">
          <div className="bg-emerald-600/15 border border-emerald-500/40 rounded-xl p-3">
            <div className="text-[10px] font-black uppercase text-emerald-300">{t.paid}</div>
            <div className="text-lg font-black text-white">
              {fmt(receipt.totalPaid)} {currency}
            </div>
          </div>
          <div className="bg-slate-950/60 border border-slate-700 rounded-xl p-3">
            <div className="text-[10px] font-black uppercase text-slate-400">{t.remainingFixed}</div>
            <div className="text-lg font-black text-slate-200">
              {fmt(receipt.totalRemaining)} {currency}
            </div>
          </div>
        </div>
        <p className="text-[11px] text-slate-500 mt-3">{t.fixedNote}</p>

        <button
          onClick={onClose}
          autoFocus
          className="w-full mt-6 bg-indigo-600 hover:bg-indigo-500 py-4 rounded-xl font-black text-white transition-all"
        >
          {t.toBooking}
        </button>
      </div>
    </div>
  );
};
