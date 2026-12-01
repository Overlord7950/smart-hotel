import { useState, useMemo } from 'react';

const ROOM_TYPES = [
  {
    id: 1,
    code: 'standard',
    name: { ru: 'Стандарт', en: 'Standard', uz: 'Standart' },
    description: {
      ru: 'Уютный номер с всеми удобствами для комфортного проживания',
      en: 'Cozy room with all amenities for a comfortable stay',
      uz: 'Qulay yashash uchun barcha qulayliklarga ega qulay xona'
    },
    basePrice: 800000,
    capacity: 2,
    amenities: {
      ru: ['Wi-Fi', 'Кондиционер', 'Телевизор', 'Душ'],
      en: ['Wi-Fi', 'Air Conditioning', 'TV', 'Shower'],
      uz: ['Wi-Fi', 'Konditsioner', 'Televideniye', 'Dush']
    },
    image: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&q=80'
  },
  {
    id: 2,
    code: 'business',
    name: { ru: 'Бизнес', en: 'Business', uz: 'Biznes' },
    description: {
      ru: 'Просторный номер для деловых путешественников с рабочей зоной',
      en: 'Spacious room for business travelers with work area',
      uz: 'Ish maydoni bilan бизнес sayyohlari uchun keng xona'
    },
    basePrice: 1500000,
    capacity: 2,
    amenities: {
      ru: ['Wi-Fi', 'Кондиционер', 'Телевизор', 'Ванна', 'Мини-бар', 'Рабочий стол'],
      en: ['Wi-Fi', 'Air Conditioning', 'TV', 'Bathtub', 'Mini-bar', 'Work Desk'],
      uz: ['Wi-Fi', 'Konditsioner', 'Televideniye', 'Vanna', 'Mini-bar', 'Ish stoli']
    },
    image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=80'
  },
  {
    id: 3,
    code: 'lux',
    name: { ru: 'Люкс', en: 'Lux', uz: 'Lyuks' },
    description: {
      ru: 'Роскошный номер с гостиной и панорамным видом',
      en: 'Luxurious suite with living room and panoramic view',
      uz: 'Mehmonxona va panoramik ko\'rinish bilan hashamatli lyuks'
    },
    basePrice: 3000000,
    capacity: 4,
    amenities: {
      ru: ['Wi-Fi', 'Кондиционер', 'Телевизор', 'Джакузи', 'Мини-бар', 'Гостиная', 'Балкон'],
      en: ['Wi-Fi', 'Air Conditioning', 'TV', 'Jacuzzi', 'Mini-bar', 'Living Room', 'Balcony'],
      uz: ['Wi-Fi', 'Konditsioner', 'Televideniye', 'Jakuzi', 'Mini-bar', 'Mehmonxona', 'Balkon']
    },
    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80'
  }
];

const SERVICES = [
  {
    id: 1,
    code: 'breakfast',
    name: { ru: 'Завтрак', en: 'Breakfast', uz: 'Nonushta' },
    description: {
      ru: 'Завтрак шведский стол в ресторане отеля',
      en: 'Buffet breakfast at hotel restaurant',
      uz: 'Mehmonxona restoranida shved stoli nonushtasi'
    },
    price: 100000,
    icon: '🍽️'
  },
  {
    id: 2,
    code: 'car_rental',
    name: { ru: 'Аренда машины', en: 'Car Rental', uz: 'Avtomobil ijarasi' },
    description: {
      ru: 'Аренда автомобиля на весь период проживания',
      en: 'Car rental for entire stay period',
      uz: 'Butun qolish muddati uchun avtomobil ijarasi'
    },
    price: 500000,
    icon: '🚗'
  },
  {
    id: 3,
    code: 'spa',
    name: { ru: 'СПА', en: 'SPA', uz: 'SPA' },
    description: {
      ru: 'Полный комплекс СПА процедур: массаж, сауна, бассейн',
      en: 'Full SPA treatment: massage, sauna, pool',
      uz: 'To\'liq SPA protsedurasi: massaj, sauna, basseyn'
    },
    price: 400000,
    icon: '💆'
  }
];

export default function GuestApp() {
  const [lang, setLang] = useState<'ru' | 'en' | 'uz'>('ru');
  const [selectedRoom, setSelectedRoom] = useState<number | null>(null);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState(1);
  const [selectedServices, setSelectedServices] = useState<number[]>([]);
  const [showModal, setShowModal] = useState(false);

  const minDate = new Date().toISOString().split('T')[0];

  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 0;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  }, [checkIn, checkOut]);

  const roomType = useMemo(() => ROOM_TYPES.find(r => r.id === selectedRoom), [selectedRoom]);

  const pricing = useMemo(() => {
    if (!roomType || nights === 0) return null;

    const roomTotal = roomType.basePrice * nights;
    const servicesTotal = selectedServices.reduce((sum, id) => {
      const service = SERVICES.find(s => s.id === id);
      return sum + (service?.price || 0);
    }, 0);

    const total = roomTotal + servicesTotal;
    const prepayment = Math.ceil(total * 0.2);
    const remaining = total - prepayment;

    return { roomTotal, servicesTotal, total, prepayment, remaining };
  }, [roomType, nights, selectedServices]);

  const handleBooking = () => {
    if (!pricing || !roomType) return;
    setShowModal(true);
  };

  const toggleService = (id: number) => {
    setSelectedServices(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-lg">
                SH
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Smart Hotel</h1>
                <p className="text-xs text-slate-500">Бронирование номеров</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex bg-slate-100 rounded-lg p-1">
                {(['ru', 'en', 'uz'] as const).map(l => (
                  <button
                    key={l}
                    onClick={() => setLang(l)}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${lang === l ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    {l.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-12">
          <div className="text-center mb-8">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
              {lang === 'ru' ? 'Выберите номер' : lang === 'en' ? 'Choose your room' : 'Xonani tanlang'}
            </h2>
            <p className="text-slate-600 max-w-2xl mx-auto">
              {lang === 'ru' ? 'Забронируйте идеальный номер для вашего отдыха' : lang === 'en' ? 'Book the perfect room for your stay' : 'Dam olish uchun mukammal xonani band qiling'}
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 mb-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  {lang === 'ru' ? 'Дата заезда' : lang === 'en' ? 'Check-in' : 'Kirish sanasi'}
                </label>
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  min={minDate}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  {lang === 'ru' ? 'Дата выезда' : lang === 'en' ? 'Check-out' : 'Chiqish sanasi'}
                </label>
                <input
                  type="date"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  min={checkIn || minDate}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  {lang === 'ru' ? 'Гостей' : lang === 'en' ? 'Guests' : 'Mehmonlar'}
                </label>
                <select
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                >
                  {[1, 2, 3, 4].map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            </div>
            {nights > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-200">
                <p className="text-sm text-slate-600">
                  {lang === 'ru' ? `Выбрано ночей: ${nights}` : lang === 'en' ? `Selected nights: ${nights}` : `Tanlangan tunlar: ${nights}`}
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ROOM_TYPES.map(room => (
              <div
                key={room.id}
                onClick={() => setSelectedRoom(room.id)}
                className={`bg-white rounded-2xl overflow-hidden shadow-lg transition-all cursor-pointer hover:shadow-xl ${selectedRoom === room.id ? 'ring-2 ring-indigo-600 ring-offset-2' : ''}`}
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={room.image}
                    alt={room.name[lang]}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-lg">
                    <span className="text-lg font-bold text-slate-900">{room.basePrice.toLocaleString()}</span>
                    <span className="text-sm text-slate-600 ml-1">сум</span>
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="text-xl font-bold text-slate-900 mb-2">{room.name[lang]}</h3>
                  <p className="text-sm text-slate-600 mb-4 line-clamp-2">{room.description[lang]}</p>
                  <div className="flex flex-wrap gap-2">
                    {room.amenities[lang].slice(0, 3).map((amenity, i) => (
                      <span key={i} className="text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded-md">
                        {amenity}
                      </span>
                    ))}
                    {room.amenities[lang].length > 3 && (
                      <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded-md">
                        +{room.amenities[lang].length - 3}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {selectedRoom && (
          <div className="mb-12">
            <h3 className="text-2xl font-bold text-slate-900 mb-6">
              {lang === 'ru' ? 'Дополнительные услуги' : lang === 'en' ? 'Additional services' : 'Qo\'shimcha xizmatlar'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {SERVICES.map(service => (
                <label
                  key={service.id}
                  className={`bg-white rounded-xl p-5 shadow-lg cursor-pointer transition-all hover:shadow-xl ${selectedServices.includes(service.id) ? 'ring-2 ring-indigo-600' : ''}`}
                >
                  <div className="flex items-start gap-4">
                    <input
                      type="checkbox"
                      checked={selectedServices.includes(service.id)}
                      onChange={() => toggleService(service.id)}
                      className="w-5 h-5 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 mt-1"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-2xl">{service.icon}</span>
                        <span className="font-semibold text-slate-900">{service.name[lang]}</span>
                      </div>
                      <p className="text-sm text-slate-600 mb-2">{service.description[lang]}</p>
                      <p className="text-lg font-bold text-indigo-600">{service.price.toLocaleString()} сум</p>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        {pricing && (
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="bg-indigo-600 px-6 py-4">
              <h3 className="text-xl font-bold text-white">
                {lang === 'ru' ? 'Итого к оплате' : lang === 'en' ? 'Total amount' : 'To\'lov miqdori'}
              </h3>
            </div>
            <div className="p-6">
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-slate-700">
                  <span>{lang === 'ru' ? 'Проживание' : lang === 'en' ? 'Accommodation' : 'Yashash'}</span>
                  <span className="font-medium">{pricing.roomTotal.toLocaleString()} сум</span>
                </div>
                {selectedServices.length > 0 && (
                  <div className="flex justify-between text-slate-700">
                    <span>{lang === 'ru' ? 'Доп. услуги' : lang === 'en' ? 'Additional services' : 'Qo\'shimcha xizmatlar'}</span>
                    <span className="font-medium">{pricing.servicesTotal.toLocaleString()} сум</span>
                  </div>
                )}
                <div className="border-t border-slate-200 pt-3 flex justify-between font-bold text-lg text-slate-900">
                  <span>{lang === 'ru' ? 'Общая сумма' : lang === 'en' ? 'Total' : 'Jami'}</span>
                  <span>{pricing.total.toLocaleString()} сум</span>
                </div>
              </div>

              <div className="bg-indigo-50 rounded-xl p-5 mb-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="bg-white rounded-lg p-4 shadow-sm">
                    <div className="text-sm text-slate-600 mb-1">{lang === 'ru' ? 'Предоплата (20%)' : lang === 'en' ? 'Prepayment (20%)' : 'Oldindan to\'lov (20%)'}</div>
                    <div className="text-2xl font-bold text-indigo-600">{pricing.prepayment.toLocaleString()} сум</div>
                    <div className="text-xs text-slate-500 mt-1">{lang === 'ru' ? 'Оплатить сейчас' : lang === 'en' ? 'Pay now' : 'Hozir to\'lang'}</div>
                  </div>
                  <div className="bg-white rounded-lg p-4 shadow-sm">
                    <div className="text-sm text-slate-600 mb-1">{lang === 'ru' ? 'Остаток (80%)' : lang === 'en' ? 'Remaining (80%)' : 'Qolgan (80%)'}</div>
                    <div className="text-2xl font-bold text-slate-900">{pricing.remaining.toLocaleString()} сум</div>
                    <div className="text-xs text-slate-500 mt-1">{lang === 'ru' ? 'При заселении' : lang === 'en' ? 'At check-in' : 'Kirishda'}</div>
                  </div>
                </div>
              </div>

              <button
                onClick={handleBooking}
                disabled={!checkIn || !checkOut || nights === 0}
                className={`w-full py-4 rounded-xl font-semibold text-lg transition-all ${checkIn && checkOut && nights > 0 ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-200' : 'bg-slate-200 text-slate-500 cursor-not-allowed'}`}
              >
                {lang === 'ru' ? 'Забронировать' : lang === 'en' ? 'Book now' : 'Bron qilish'}
              </button>
            </div>
          </div>
        )}
      </main>

      {showModal && pricing && roomType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="bg-emerald-600 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                  <span className="text-white text-xl">✓</span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {lang === 'ru' ? 'Бронирование подтверждено' : lang === 'en' ? 'Booking confirmed' : 'Bron tasdiqlandi'}
                  </h3>
                  <p className="text-sm text-white/80">
                    {lang === 'ru' ? 'Номер успешно забронирован' : lang === 'en' ? 'Room successfully booked' : 'Xona muvaffaqiyatli band qilindi'}
                  </p>
                </div>
              </div>
            </div>
            <div className="p-6">
              <div className="space-y-4 mb-6">
                <div className="flex justify-between">
                  <span className="text-slate-600">{lang === 'ru' ? 'Номер' : lang === 'en' ? 'Room' : 'Xona'}</span>
                  <span className="font-semibold text-slate-900">{roomType.name[lang]}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">{lang === 'ru' ? 'Заезд' : lang === 'en' ? 'Check-in' : 'Kirish'}</span>
                  <span className="font-semibold text-slate-900">{new Date(checkIn).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">{lang === 'ru' ? 'Выезд' : lang === 'en' ? 'Check-out' : 'Chiqish'}</span>
                  <span className="font-semibold text-slate-900">{new Date(checkOut).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">{lang === 'ru' ? 'Ночей' : lang === 'en' ? 'Nights' : 'Tunlar'}</span>
                  <span className="font-semibold text-slate-900">{nights}</span>
                </div>
              </div>

              <div className="bg-indigo-50 rounded-xl p-4 mb-6">
                <div className="text-sm text-slate-600 mb-2">{lang === 'ru' ? 'К оплате сейчас' : lang === 'en' ? 'Pay now' : 'Hozir to\'lang'}</div>
                <div className="text-3xl font-bold text-indigo-600">{pricing.prepayment.toLocaleString()} сум</div>
              </div>

              <div className="bg-slate-50 rounded-lg p-4 mb-6">
                <div className="flex items-start gap-2">
                  <span className="text-slate-400 mt-0.5">ℹ️</span>
                  <p className="text-sm text-slate-600">
                    {lang === 'ru' ? 'Остаток в размере ' : lang === 'en' ? 'Remaining amount of ' : 'Qolgan miqdor '}<strong>{pricing.remaining.toLocaleString()} сум</strong>{lang === 'ru' ? ' необходимо оплатить при заселении' : lang === 'en' ? ' must be paid at check-in' : ' kirishda to\'lanishi kerak'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold transition-colors"
              >
                {lang === 'ru' ? 'Отлично!' : lang === 'en' ? 'Great!' : 'Ajoyib!'}
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="bg-slate-900 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
                SH
              </div>
              <span className="text-slate-400 text-sm">© 2024 Smart Hotel. All rights reserved.</span>
            </div>
            <div className="flex gap-6">
              <a href="#" className="text-slate-400 hover:text-white text-sm transition-colors">{lang === 'ru' ? 'О нас' : lang === 'en' ? 'About' : 'Biz haqimizda'}</a>
              <a href="#" className="text-slate-400 hover:text-white text-sm transition-colors">{lang === 'ru' ? 'Контакты' : lang === 'en' ? 'Contact' : 'Aloqa'}</a>
              <a href="#" className="text-slate-400 hover:text-white text-sm transition-colors">{lang === 'ru' ? 'Политика' : lang === 'en' ? 'Policy' : 'Siyosat'}</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
