import { useState } from 'react';
import { translations, Language } from '../../i18n/config';

interface SmartRoomProps {
  lang?: Language;
  bookingData: {
    roomId: number;
    roomNumber: string;
    guestName: string;
    floor: number;
    checkIn: Date;
    checkOut: Date;
    guestId: number;
    categoryLabel?: string;
  };
  onCheckout: () => void;
}

export default function SmartRoom({ lang = 'ru', bookingData, onCheckout }: SmartRoomProps) {
  const t = translations[lang];
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const showNotification = (message: string) => {
    setNotification(message);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleCheckout = () => {
    setShowCheckoutModal(true);
  };

  const confirmCheckout = () => {
    setShowCheckoutModal(false);
    showNotification(t.smartRoom.selfCheckoutSuccess);
    setTimeout(onCheckout, 1500);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8 bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="bg-indigo-600 px-6 py-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-2xl font-bold text-white">{t.smartRoom.title}</h1>
                <p className="text-indigo-200">{t.smartRoom.welcome}, {bookingData.guestName}</p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-white">{bookingData.roomNumber}</div>
                <div className="text-sm text-indigo-200">{t.smartRoom.floor} {bookingData.floor}</div>
              </div>
            </div>
            {bookingData.categoryLabel && (
              <span className="px-3 py-1 bg-white/20 text-white rounded-full text-xs font-bold uppercase">
                {bookingData.categoryLabel}
              </span>
            )}
          </div>
          
          <div className="px-6 py-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-slate-50 p-6 rounded-xl border border-slate-100">
              <div>
                <div className="text-sm text-slate-500 font-bold uppercase tracking-wider mb-1">{t.smartRoom.checkIn}</div>
                <div className="text-xl font-black text-slate-900">{new Date(bookingData.checkIn).toLocaleDateString()}</div>
              </div>
              <div>
                <div className="text-sm text-slate-500 font-bold uppercase tracking-wider mb-1">{t.smartRoom.checkOut}</div>
                <div className="text-xl font-black text-slate-900">{new Date(bookingData.checkOut).toLocaleDateString()}</div>
              </div>
            </div>

            <button
              onClick={handleCheckout}
              className="w-full py-6 bg-rose-600 text-white rounded-2xl font-black text-xl hover:bg-rose-700 transition-all shadow-xl shadow-rose-200 flex items-center justify-center gap-3"
            >
              <span>🚪</span>
              <span>{t.smartRoom.selfCheckout}</span>
            </button>
          </div>
        </div>
      </div>

      {showCheckoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-8 text-center">
            <div className="w-20 h-20 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center text-4xl mx-auto mb-6">
              🚪
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-4">{t.smartRoom.selfCheckout}</h3>
            <p className="text-slate-600 mb-8">{t.smartRoom.selfCheckoutConfirm}</p>
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setShowCheckoutModal(false)}
                className="py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all"
              >
                {t.common.cancel}
              </button>
              <button
                onClick={confirmCheckout}
                className="py-4 bg-rose-600 text-white rounded-2xl font-bold hover:bg-rose-700 transition-all shadow-lg shadow-rose-200"
              >
                {t.common.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {notification && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 px-6 py-3 bg-slate-900 text-white rounded-full shadow-2xl text-sm font-bold flex items-center gap-3">
          <span className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse" />
          {notification}
        </div>
      )}
    </div>
  );
}
