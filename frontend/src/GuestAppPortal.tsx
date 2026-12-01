import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { AuthModal } from './components/AuthModal';
import { GuestProfile } from './components/GuestProfile';
import { BookingForm } from './components/BookingForm';
import { translations, Language } from './i18n/config';
import { useSocket } from './hooks/useSocket';
import { GuestCleaningPanel } from './components/GuestCleaningPanel';
import { HotelLocation } from './components/HotelLocation';
import { RoomCategoryCard } from './components/RoomCategoryCard';
import { ROOM_CATEGORIES } from './data/roomCategories';
import { PaymentStep, PaymentSuccess, PaymentMethod, PaymentReceipt, PAYMENT_TEXT, PAYMENT_METHOD_NAMES } from './components/PaymentStep';
import { broadcastRoomUpdate, useRoomSync, localDateString, PHONE_DIGITS_REGEX, RoomStatus, useCleaningSync, CleaningSyncMessage } from './utils/roomSync';
import { apiUrl } from './utils/api';

type Category = 'standard' | 'business' | 'lux';

const CATEGORIES: Category[] = ['standard', 'business', 'lux'];

const DEFAULT_CATEGORY_PRICES: Record<Category, number> = {
  standard: 800000,
  business: 1500000,
  lux: 2500000
};

const DEFAULT_SERVICE_PRICES: Record<string, number> = {
  breakfast: 100000,
  transfer: 300000,
  spa: 400000
};

const ACTIVE_STATUSES = ['pending', 'confirmed', 'checked_in'];

interface RoomInfo {
  id: number;
  room_number: string;
  floor: number;
  category: Category;
  status: RoomStatus;
}

interface BookedRoom {
  bookingId: number;
  roomId: number;
  roomNumber: string;
  floor: number;
  category: Category;
  totalAmount: number;
  prepaidAmount: number;
  remainingAmount: number;
  status: string;
  prepaymentStatus: string;
  prepaymentMethod: string | null;
  transactionId: string | null;
  paidAt: string | null;
  remainingStatus: string;
}

interface ActiveBooking {
  rooms: BookedRoom[];
  guestName: string;
  phone: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  services: string[];
  totalPrice: number;
  prepayment: number;
  remaining: number;
}

interface UserProfile {
  id: number;
  first_name: string;
  last_name: string;
  phone: string;
  role: string;
}

const TRANSLATIONS = {
  ru: {
    title: 'Smart Hotel',
    subtitle: 'Инновационный отель нового поколения',
    aboutTitle: 'Об отеле',
    aboutText: 'Smart Hotel объединяет передовые технологии умного дома и безупречный гостиничный сервис. Мы создали пространство для вашего максимального комфорта и безопасности.',
    checkInTime: 'Время заезда: 14:00',
    checkOutTime: 'Время выезда: 12:00',
    categoriesTitle: 'Категории номеров',
    categorySelectSub: 'Выберите подходящую категорию номера для бронирования',
    roomsTotal: 'Всего номеров',
    freeNow: 'Свободно сейчас',
    perNight: 'сум/ночь',
    bookButton: 'Забронировать',
    loginButton: 'Войти / Регистрация',
    logoutButton: 'Выйти',
    activeBookingTitle: 'Активное бронирование',
    stayDates: 'Период проживания',
    nightsCount: 'ночей',
    bookedRooms: 'Забронированные номера',
    selfCheckout: 'Экспресс-выезд (Check-out)',
    checkoutConfirm: 'Подтвердить выезд? Номер будет передан на уборку.',
    awaitingCheckIn: 'Ожидает заселения',
    checkedIn: 'Заселён',
    checkInHint: 'Номер забронирован. При заселении на ресепшн оплатите остаток 80% — после этого номер станет вашим и будет доступен экспресс-выезд.',
    checkedInNotification: 'Вы заселены! Остаток 80% оплачен.',
    roomBooked: 'Забронирован',
    checkoutSuccessNotification: 'Вы успешно выехали из номеров',
    bookingSuccessNotification: 'Бронирование успешно оформлено! Предоплата 20% внесена.',
    room: 'Номер',
    floor: 'Этаж',
    sumSuffix: 'сум',
    totalPrice: 'Итого',
    prepaid: 'Предоплата 20% (оплачено)',
    remaining80: 'Остаток 80% (при заселении)',
    loginSuccess: 'Успешный вход в систему',
    logoutSuccess: 'Вы вышли из системы',
    profileUpdateSuccess: 'Данные успешно обновлены',
    networkError: 'Ошибка сети: сервер недоступен',
    dateError: 'Дата выезда должна быть позже даты заезда',
    notEnoughRooms: (n: number) => `На эти даты свободно только ${n} номер(ов) этой категории`,
    serverError: 'Ошибка сервера'
  },
  en: {
    title: 'Smart Hotel',
    subtitle: 'Next-generation innovative hotel',
    aboutTitle: 'About Hotel',
    aboutText: 'Smart Hotel combines smart home technology and impeccable hotel service. We created a space for your ultimate comfort and safety.',
    checkInTime: 'Check-in time: 14:00',
    checkOutTime: 'Check-out time: 12:00',
    categoriesTitle: 'Room Categories',
    categorySelectSub: 'Choose the suitable room category for booking',
    roomsTotal: 'Total rooms',
    freeNow: 'Available now',
    perNight: 'UZS/night',
    bookButton: 'Book Now',
    loginButton: 'Login / Register',
    logoutButton: 'Logout',
    activeBookingTitle: 'Active Booking',
    stayDates: 'Stay Period',
    nightsCount: 'nights',
    bookedRooms: 'Booked Rooms',
    selfCheckout: 'Express Check-out',
    checkoutConfirm: 'Confirm check-out? The room will be sent to cleaning.',
    awaitingCheckIn: 'Awaiting check-in',
    checkedIn: 'Checked in',
    checkInHint: 'Your room is reserved. Pay the remaining 80% at reception on check-in — after that the room is yours and express check-out becomes available.',
    checkedInNotification: 'You are checked in! Remaining 80% paid.',
    roomBooked: 'Reserved',
    checkoutSuccessNotification: 'Successfully checked out',
    bookingSuccessNotification: 'Booking confirmed! 20% prepayment received.',
    room: 'Room',
    floor: 'Floor',
    sumSuffix: 'UZS',
    totalPrice: 'Total',
    prepaid: 'Prepayment 20% (paid)',
    remaining80: 'Remaining 80% (at check-in)',
    loginSuccess: 'Successful login',
    logoutSuccess: 'Successful logout',
    profileUpdateSuccess: 'Profile successfully updated',
    networkError: 'Network error: server unavailable',
    dateError: 'Check-out must be after check-in',
    notEnoughRooms: (n: number) => `Only ${n} room(s) of this category are available for these dates`,
    serverError: 'Server error'
  },
  uz: {
    title: 'Smart Hotel',
    subtitle: 'Yangi avlod innovatsion mehmonxonasi',
    aboutTitle: 'Mehmonxona haqida',
    aboutText: 'Smart Hotel aqlli uy texnologiyalari va mukammal servisni birlashtiradi. Biz sizning qulayligingiz va xavfsizligingiz uchun makon yaratdik.',
    checkInTime: 'Kirish vaqti: 14:00',
    checkOutTime: 'Chiqish vaqti: 12:00',
    categoriesTitle: 'Xona kategoriyalari',
    categorySelectSub: 'Bron qilish uchun mos xona kategoriyasini tanlang',
    roomsTotal: 'Jami xonalar',
    freeNow: 'Hozir bo\'sh',
    perNight: 'so\'m/kecha',
    bookButton: 'Bron qilish',
    loginButton: 'Kirish / Ro\'yxatdan o\'tish',
    logoutButton: 'Chiqish',
    activeBookingTitle: 'Faol bron',
    stayDates: 'Yashash davri',
    nightsCount: 'kecha',
    bookedRooms: 'Bron qilingan xonalar',
    selfCheckout: 'Tezkor chiqish (Check-out)',
    checkoutConfirm: 'Chiqishni tasdiqlaysizmi? Xona tozalashga beriladi.',
    awaitingCheckIn: 'Joylashish kutilmoqda',
    checkedIn: 'Joylashgan',
    checkInHint: 'Xona bron qilingan. Qabulxonada joylashishda qoldiq 80% ni to\'lang — shundan so\'ng xona sizniki bo\'ladi va tezkor chiqish mavjud bo\'ladi.',
    checkedInNotification: 'Siz joylashdingiz! Qoldiq 80% to\'landi.',
    roomBooked: 'Bron qilingan',
    checkoutSuccessNotification: 'Xonalardan muvaffaqiyatli chiqdingiz',
    bookingSuccessNotification: 'Bron rasmiylashtirildi! 20% oldindan to\'lov qabul qilindi.',
    room: 'Xona',
    floor: 'Qavat',
    sumSuffix: 'so\'m',
    totalPrice: 'Jami',
    prepaid: 'Oldindan to\'lov 20% (to\'langan)',
    remaining80: 'Qoldiq 80% (kirishda)',
    loginSuccess: 'Tizimga muvaffaqiyatli kirdingiz',
    logoutSuccess: 'Tizimdan chiqdingiz',
    profileUpdateSuccess: 'Ma\'lumotlar muvaffaqiyatli yangilandi',
    networkError: 'Tarmoq xatosi: server mavjud emas',
    dateError: 'Chiqish sanasi kirish sanasidan keyin bo\'lishi kerak',
    notEnoughRooms: (n: number) => `Bu sanalarga ushbu kategoriyada faqat ${n} ta xona bo'sh`,
    serverError: 'Server xatosi'
  }
};

const extractPayments = (payments: any) => {
  const list: any[] = Array.isArray(payments) ? payments : [];
  const pre = list.find((p) => p.type === 'prepayment');
  const rest = list.find((p) => p.type === 'remaining');
  return {
    prepaymentStatus: pre?.status || 'pending',
    prepaymentMethod: pre?.method || null,
    transactionId: pre?.transaction_id || null,
    paidAt: pre?.paid_at || null,
    remainingStatus: rest?.status || 'paid'
  };
};

const nightsBetween = (checkIn: string, checkOut: string) => {
  const diff = Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000);
  return Number.isFinite(diff) && diff > 0 ? diff : 1;
};

export const GuestAppPortal: React.FC = () => {
  const [lang, setLang] = useState<Language>(() => (localStorage.getItem('smart_hotel_lang') as Language) || 'ru');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const [rooms, setRooms] = useState<RoomInfo[]>([]);
  const [categoryPrices, setCategoryPrices] = useState<Record<Category, number>>(DEFAULT_CATEGORY_PRICES);
  const [servicePrices, setServicePrices] = useState<Record<string, number>>(DEFAULT_SERVICE_PRICES);
  const [serviceIdByCode, setServiceIdByCode] = useState<Record<string, number>>({});

  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [roomCount, setRoomCount] = useState(1);
  const [checkIn, setCheckIn] = useState(() => localDateString(0));
  const [checkOut, setCheckOut] = useState(() => localDateString(1));
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [activeBooking, setActiveBooking] = useState<ActiveBooking | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isBooking, setIsBooking] = useState(false);
  const [bookingStep, setBookingStep] = useState<'form' | 'payment'>('form');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);

  const t = TRANSLATIONS[lang];
  const pt = PAYMENT_TEXT[lang];
  const dict = translations[lang];

  const showNotification = useCallback((msg: string) => {
    setNotification(msg);
    window.setTimeout(() => setNotification(null), 4000);
  }, []);

  const applyRoomUpdate = useCallback((data: { room_number: string; status: RoomStatus }) => {
    setRooms((prev) => prev.map((r) => (r.room_number === data.room_number ? { ...r, status: data.status } : r)));
  }, []);

  const myRoomsRef = useRef<{ numbers: Set<string>; token: string | null; statuses: Record<string, string> }>({
    numbers: new Set(),
    token: null,
    statuses: {}
  });
  const reloadTimerRef = useRef<number | null>(null);

  const handleRemoteRoomUpdate = useCallback((data: { room_number: string; status: RoomStatus }) => {
    applyRoomUpdate(data);
    const mine = myRoomsRef.current;
    if (!mine.token || !mine.numbers.has(data.room_number)) return;
    if (reloadTimerRef.current) window.clearTimeout(reloadTimerRef.current);
    reloadTimerRef.current = window.setTimeout(() => {
      loadActiveBookingRef.current?.(mine.token as string);
    }, 300);
  }, [applyRoomUpdate]);

  const loadActiveBookingRef = useRef<((authToken: string) => Promise<boolean>) | null>(null);

  const [cleaningSignal, setCleaningSignal] = useState(0);
  const handleCleaningMessage = useCallback((data: CleaningSyncMessage) => {
    if (myRoomsRef.current.numbers.has(data.room_number)) setCleaningSignal((n) => n + 1);
  }, []);

  useSocket({ onRoomStatusUpdate: handleRemoteRoomUpdate, onCleaningUpdate: handleCleaningMessage });
  useCleaningSync(handleCleaningMessage);
  useRoomSync(handleRemoteRoomUpdate);

  const fetchRooms = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/v1/rooms'));
      const result = await res.json();
      if (!result.success) return;
      const prices: Record<Category, number> = { ...DEFAULT_CATEGORY_PRICES };
      setRooms(
        (result.data as any[]).map((r) => {
          prices[r.code as Category] = parseFloat(r.base_price);
          return { id: r.id, room_number: r.room_number, floor: r.floor, category: r.code, status: r.status };
        })
      );
      setCategoryPrices(prices);
    } catch {
    }
  }, []);

  const fetchServices = useCallback(async () => {
    try {
      const res = await fetch(apiUrl(`/api/v1/services?lang=${lang}`));
      const result = await res.json();
      if (!result.success) return;
      const prices: Record<string, number> = { ...DEFAULT_SERVICE_PRICES };
      const ids: Record<string, number> = {};
      (result.data as any[]).forEach((s) => {
        prices[s.code] = parseFloat(s.price);
        ids[s.code] = s.id;
      });
      setServicePrices(prices);
      setServiceIdByCode(ids);
    } catch {
    }
  }, [lang]);

  const loadActiveBooking = useCallback(async (authToken: string) => {
    try {
      const res = await fetch(apiUrl('/api/v1/bookings/my'), { headers: { Authorization: `Bearer ${authToken}` } });
      if (res.status === 401) return false;
      const result = await res.json();
      if (!result.success) return true;
      const active = (result.data as any[]).filter((b) => ACTIVE_STATUSES.includes(b.status));
      if (active.length === 0) {
        setActiveBooking(null);
        return true;
      }
      const first = active[0];
      const group = active.filter((b) => b.check_in_date === first.check_in_date && b.check_out_date === first.check_out_date);
      const bookedRooms: BookedRoom[] = group.map((b) => ({
        bookingId: b.id,
        roomId: b.room_id,
        roomNumber: b.room_number,
        floor: b.floor,
        category: b.code,
        totalAmount: Number(b.total_amount),
        prepaidAmount: Number(b.prepaid_amount),
        remainingAmount: Number(b.remaining_amount),
        status: b.status,
        ...extractPayments(b.payments)
      }));
      const services = Array.from(new Set(group.flatMap((b) => (Array.isArray(b.services) ? b.services : [])))) as string[];
      const total = bookedRooms.reduce((s, r) => s + r.totalAmount, 0);
      const prepaid = bookedRooms.reduce((s, r) => s + r.prepaidAmount, 0);
      setActiveBooking({
        rooms: bookedRooms,
        guestName: first.guest_name || '',
        phone: first.guest_phone || '',
        checkIn: first.check_in_date,
        checkOut: first.check_out_date,
        nights: nightsBetween(first.check_in_date, first.check_out_date),
        services,
        totalPrice: total,
        prepayment: prepaid,
        remaining: total - prepaid
      });
      return true;
    } catch {
      return true;
    }
  }, []);

  useEffect(() => {
    loadActiveBookingRef.current = loadActiveBooking;
  }, [loadActiveBooking]);

  useEffect(() => {
    const prev = myRoomsRef.current.statuses;
    const statuses: Record<string, string> = {};
    (activeBooking?.rooms || []).forEach((r) => {
      statuses[r.roomNumber] = r.status;
      if (prev[r.roomNumber] && prev[r.roomNumber] !== 'checked_in' && r.status === 'checked_in') {
        showNotification(t.checkedInNotification);
      }
    });
    myRoomsRef.current = {
      numbers: new Set(Object.keys(statuses)),
      token,
      statuses
    };
  }, [activeBooking, token]);

  const clearSession = useCallback(() => {
    setUser(null);
    setToken(null);
    setActiveBooking(null);
    setSelectedCategory(null);
    localStorage.removeItem('smart_hotel_user');
    localStorage.removeItem('smart_hotel_token');
    localStorage.removeItem('smart_hotel_active_booking');
  }, []);

  useEffect(() => {
    fetchRooms();
    const savedUser = localStorage.getItem('smart_hotel_user');
    const savedToken = localStorage.getItem('smart_hotel_token');
    localStorage.removeItem('smart_hotel_active_booking');
    if (savedUser && savedToken) {
      try {
        setUser(JSON.parse(savedUser));
        setToken(savedToken);
        loadActiveBooking(savedToken).then((ok) => {
          if (!ok) clearSession();
        });
      } catch {
        clearSession();
      }
    }
  }, [fetchRooms, loadActiveBooking, clearSession]);

  useEffect(() => {
    fetchServices();
    localStorage.setItem('smart_hotel_lang', lang);
  }, [fetchServices, lang]);

  const freeByCategory = useMemo(() => {
    const counts: Record<Category, number> = { standard: 0, business: 0, lux: 0 };
    rooms.forEach((r) => {
      if (r.status === 'green' && counts[r.category] !== undefined) counts[r.category] += 1;
    });
    return counts;
  }, [rooms]);

  const handleAuthSuccess = (userData: UserProfile, userToken: string) => {
    setUser(userData);
    setToken(userToken);
    localStorage.setItem('smart_hotel_user', JSON.stringify(userData));
    localStorage.setItem('smart_hotel_token', userToken);
    setShowAuthModal(false);
    showNotification(t.loginSuccess);
    loadActiveBooking(userToken);
  };

  const handleUpdateProfile = (updatedUser: UserProfile) => {
    setUser(updatedUser);
    localStorage.setItem('smart_hotel_user', JSON.stringify(updatedUser));
    showNotification(t.profileUpdateSuccess);
  };

  const handleLogout = () => {
    clearSession();
    showNotification(t.logoutSuccess);
  };

  const handleAuthExpired = () => {
    clearSession();
    setShowAuthModal(true);
  };

  const goHome = (e?: React.MouseEvent) => {
    e?.preventDefault();
    setSelectedCategory(null);
    setBookingStep('form');
    setPaymentError(null);
    setShowProfileModal(false);
    setShowAuthModal(false);
    setFormError(null);
    setSelectedServices([]);
    setRoomCount(1);
    if (window.location.pathname !== '/' || window.location.hash || window.location.search) {
      window.history.pushState(null, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenBooking = (category: Category) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    setGuestName(`${user.first_name} ${user.last_name}`.trim());
    setGuestPhone(user.phone.replace(/^\+998/, ''));
    setRoomCount(1);
    setFormError(null);
    setPaymentError(null);
    setBookingStep('form');
    setSelectedCategory(category);
  };

  const nights = useMemo(() => nightsBetween(checkIn, checkOut), [checkIn, checkOut]);
  const roomPrice = selectedCategory ? categoryPrices[selectedCategory] : 0;
  const accommodationTotal = nights * roomPrice * roomCount;
  const servicesTotal = selectedServices.reduce((sum, s) => sum + (servicePrices[s] || 0), 0);
  const grandTotal = accommodationTotal + servicesTotal;
  const prepayment = Math.round(grandTotal * 0.2);
  const remaining = grandTotal - prepayment;

  const handleToggleService = (sKey: string) => {
    setSelectedServices((prev) => (prev.includes(sKey) ? prev.filter((s) => s !== sKey) : [...prev, sKey]));
  };

  const getErrorMessage = (result: any) => result?.error?.[`message_${lang}`] || result?.error?.message_en || t.serverError;

  const fetchFreeRooms = async (): Promise<any[] | string> => {
    const availableRes = await fetch(apiUrl(`/api/v1/bookings/available?check_in_date=${checkIn}&check_out_date=${checkOut}`));
    const availableResult = await availableRes.json();
    if (!availableResult.success) return getErrorMessage(availableResult);
    const freeRooms = (availableResult.data as any[]).filter((r) => r.code === selectedCategory);
    if (freeRooms.length < roomCount) return t.notEnoughRooms(freeRooms.length);
    return freeRooms;
  };

  const handleConfirmBooking = async () => {
    if (!user || !token || !selectedCategory || isBooking) return;
    setFormError(null);

    if (guestName.trim().length < 3) {
      setFormError(dict.booking.nameRequired);
      return;
    }
    if (!PHONE_DIGITS_REGEX.test(guestPhone)) {
      setFormError(dict.booking.phoneInvalid);
      return;
    }
    if (checkOut <= checkIn) {
      setFormError(t.dateError);
      return;
    }

    setIsBooking(true);
    try {
      const free = await fetchFreeRooms();
      if (typeof free === 'string') {
        setFormError(free);
        return;
      }
      setPaymentError(null);
      setBookingStep('payment');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setFormError(t.networkError);
    } finally {
      setIsBooking(false);
    }
  };

  const handlePay = async (method: PaymentMethod) => {
    if (!user || !token || !selectedCategory || isBooking) return;
    setPaymentError(null);
    setIsBooking(true);

    try {
      const free = await fetchFreeRooms();
      if (typeof free === 'string') {
        setPaymentError(free);
        return;
      }

      const servicesPayload = selectedServices
        .filter((code) => serviceIdByCode[code])
        .map((code) => ({ service_id: serviceIdByCode[code], quantity: 1 }));

      const transactions: PaymentReceipt['transactions'] = [];
      let paidAt = new Date().toISOString();
      let grand = 0;

      for (let i = 0; i < roomCount; i++) {
        const room = free[i];
        const res = await fetch(apiUrl('/api/v1/bookings'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            room_id: room.id,
            check_in_date: checkIn,
            check_out_date: checkOut,
            guests_count: 1,
            guest_name: guestName.trim(),
            guest_phone: `+998${guestPhone}`,
            services: i === 0 ? servicesPayload : [],
            payment_method: method
          })
        });

        if (res.status === 401) {
          handleAuthExpired();
          return;
        }

        const result = await res.json();
        if (!result.success) {
          setPaymentError(getErrorMessage(result));
          break;
        }

        const data = result.data;
        paidAt = data.payment?.paid_at || paidAt;
        grand += Number(data.total_amount);
        transactions.push({
          bookingId: data.booking_id,
          roomNumber: data.room_number,
          transactionId: data.payment?.transaction_id || '',
          prepaid: Number(data.prepaid_amount),
          remaining: Number(data.remaining_amount)
        });

        const update = { room_id: room.id, room_number: room.room_number, status: (data.room_status || 'yellow') as RoomStatus };
        applyRoomUpdate(update);
        broadcastRoomUpdate(update);
      }

      if (transactions.length === 0) return;

      setReceipt({
        method,
        transactions,
        paidAt,
        totalPaid: transactions.reduce((sum, tx) => sum + tx.prepaid, 0),
        totalRemaining: transactions.reduce((sum, tx) => sum + tx.remaining, 0),
        grandTotal: grand,
        checkIn,
        checkOut
      });

      await loadActiveBooking(token);
      setSelectedCategory(null);
      setBookingStep('form');
      setSelectedServices([]);
      showNotification(t.bookingSuccessNotification);
    } catch {
      setPaymentError(t.networkError);
    } finally {
      setIsBooking(false);
    }
  };

  const handleCheckout = async () => {
    if (!activeBooking || !token) return;
    if (!window.confirm(t.checkoutConfirm)) return;

    const checkedInRooms = activeBooking.rooms.filter((r) => r.status === 'checked_in');
    if (checkedInRooms.length === 0) {
      showNotification(t.checkInHint);
      return;
    }

    try {
      for (const room of checkedInRooms) {
        const res = await fetch(apiUrl(`/api/v1/bookings/${room.bookingId}/checkout`), {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.status === 401) {
          handleAuthExpired();
          return;
        }
        const result = await res.json();
        if (!result.success) {
          showNotification(getErrorMessage(result));
          continue;
        }
        const update = { room_id: room.roomId, room_number: room.roomNumber, status: 'orange' as RoomStatus };
        applyRoomUpdate(update);
        broadcastRoomUpdate(update);
      }
    } catch {
      showNotification(t.networkError);
      return;
    }

    await loadActiveBooking(token);
    showNotification(t.checkoutSuccessNotification);
  };

  const fmt = (n: number) => Math.round(n).toLocaleString('ru-RU');


  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans flex flex-col justify-between">
      <div>
        <header className="bg-slate-800/90 border-b border-slate-700/80 sticky top-0 z-40 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
            <a
              href="/"
              onClick={goHome}
              aria-label={t.title}
              className="flex items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 hover:opacity-90 transition-opacity"
            >
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center font-black text-lg shadow-lg">SH</div>
              <span className="text-xl font-black tracking-tight text-white">{t.title}</span>
            </a>

            <div className="flex items-center gap-4">
              <div className="flex bg-slate-900/80 rounded-xl p-1 border border-slate-700">
                {(['ru', 'en', 'uz'] as Language[]).map((l) => (
                  <button
                    key={l}
                    onClick={() => setLang(l)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                      lang === l ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {l.toUpperCase()}
                  </button>
                ))}
              </div>

              {user ? (
                <div className="flex items-center gap-3 bg-slate-900/80 px-4 py-2 rounded-xl border border-slate-700">
                  <button
                    onClick={() => setShowProfileModal(true)}
                    className="text-sm font-bold text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    {user.first_name}
                  </button>
                  <div className="w-px h-4 bg-slate-700 mx-1"></div>
                  <button onClick={handleLogout} className="text-xs font-bold text-slate-400 hover:text-white transition-colors">
                    {t.logoutButton}
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 rounded-xl text-xs font-black transition-all shadow-lg shadow-indigo-600/30"
                >
                  {t.loginButton}
                </button>
              )}
            </div>
          </div>
        </header>

        {notification && (
          <div className="fixed bottom-6 right-6 z-50 bg-indigo-600 text-white px-6 py-4 rounded-2xl shadow-2xl font-bold border border-indigo-400 animate-fade-in-up">
            {notification}
          </div>
        )}

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
          <section className="text-center space-y-4 py-12 bg-gradient-to-b from-indigo-950/50 to-slate-900 rounded-3xl border border-indigo-500/20 shadow-2xl">
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white">{t.title}</h1>
            <p className="text-lg text-indigo-200 max-w-2xl mx-auto font-medium">{t.subtitle}</p>
          </section>

          {activeBooking && !selectedCategory && (
            <section className="bg-gradient-to-r from-indigo-900/60 to-slate-800/80 border border-indigo-500/40 rounded-3xl p-6 sm:p-10 shadow-2xl space-y-6 max-w-3xl mx-auto">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-700/60 pb-6">
                <div>
                  <span className="px-3 py-1 bg-indigo-600 text-white rounded-full text-xs font-bold uppercase mb-2 inline-block">
                    {t.activeBookingTitle}
                  </span>
                  <h2 className="text-3xl font-black text-white">{activeBooking.guestName}</h2>
                  <p className="text-slate-400 text-sm">{activeBooking.phone}</p>
                  <p className="text-slate-300 text-sm mt-1">
                    {t.stayDates}: {activeBooking.checkIn} — {activeBooking.checkOut} ({activeBooking.nights} {t.nightsCount})
                  </p>
                  {activeBooking.services.length > 0 && (
                    <p className="text-slate-400 text-xs mt-1">
                      {dict.booking.services}:{' '}
                      {activeBooking.services
                        .map((s) => (dict.services as Record<string, string>)[s] || s)
                        .join(', ')}
                    </p>
                  )}
                </div>
                {activeBooking.rooms.some((r) => r.status === 'checked_in') ? (
                  <button
                    onClick={handleCheckout}
                    className="bg-rose-600 hover:bg-rose-500 px-6 py-3 rounded-2xl font-black text-white text-sm transition-all shadow-lg shadow-rose-600/30"
                  >
                    {t.selfCheckout}
                  </button>
                ) : (
                  <span className="px-4 py-2 rounded-2xl bg-yellow-400 text-slate-900 text-xs font-black uppercase">{t.awaitingCheckIn}</span>
                )}
              </div>

              {activeBooking.rooms.some((r) => r.status !== 'checked_in') && (
                <div className="bg-yellow-400/10 border border-yellow-400/40 text-yellow-200 rounded-2xl px-4 py-3 text-sm">{t.checkInHint}</div>
              )}

              <div>
                <h3 className="text-lg font-black text-white mb-4">
                  {t.bookedRooms} ({activeBooking.rooms.length}):
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeBooking.rooms.map((room) => (
                    <div key={room.bookingId} className="bg-slate-900/80 p-5 rounded-2xl border border-slate-700 flex justify-between items-center">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2.5 py-0.5 bg-indigo-600 text-white rounded-full text-[10px] font-bold uppercase">
                            {dict.categories[room.category] || room.category}
                          </span>
                          <span className="text-xs text-slate-400 font-semibold">
                            {t.floor} {room.floor}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              room.status === 'checked_in' ? 'bg-rose-500 text-white' : 'bg-yellow-400 text-slate-900'
                            }`}
                          >
                            {room.status === 'checked_in' ? t.checkedIn : t.roomBooked}
                          </span>
                        </div>
                        <div className="text-2xl font-black text-white">
                          {t.room} {room.roomNumber}
                        </div>
                      </div>
                      <div className="text-right font-bold text-indigo-400">
                        {fmt(room.totalAmount)} {t.sumSuffix}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-900/60 rounded-2xl p-5 border border-slate-700">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">{t.totalPrice}</p>
                  <p className="text-lg font-black text-white">{fmt(activeBooking.totalPrice)} {t.sumSuffix}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-emerald-400 uppercase mb-1">{t.prepaid}</p>
                  <p className="text-lg font-black text-emerald-400">{fmt(activeBooking.prepayment)} {t.sumSuffix}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">{t.remaining80}</p>
                  <p className="text-lg font-black text-slate-200">{fmt(activeBooking.remaining)} {t.sumSuffix}</p>
                </div>
              </div>

              <div className="bg-slate-900/60 rounded-2xl p-5 border border-slate-700 space-y-3">
                <h3 className="text-xs font-black uppercase text-slate-400">{pt.status}</h3>
                {activeBooking.rooms.map((room) => {
                  const prepaid = room.prepaymentStatus === 'paid';
                  const fullyPaid = prepaid && room.remainingStatus === 'paid';
                  const refunded = room.prepaymentStatus === 'refunded';
                  const label = refunded ? pt.statusRefunded : fullyPaid ? pt.statusFull : prepaid ? pt.statusPrepaid : pt.statusPending;
                  const color = refunded ? 'bg-slate-600' : fullyPaid ? 'bg-emerald-600' : prepaid ? 'bg-indigo-600' : 'bg-amber-600';
                  return (
                    <div key={room.bookingId} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm border-b border-slate-800 last:border-0 pb-3 last:pb-0">
                      <div>
                        <div className="font-bold text-white">
                          {t.room} {room.roomNumber}
                        </div>
                        <div className="text-xs text-slate-400">
                          {pt.paymentMethod}: {room.prepaymentMethod ? PAYMENT_METHOD_NAMES[room.prepaymentMethod] || room.prepaymentMethod : '—'}
                          {room.paidAt && <> · {new Date(room.paidAt).toLocaleString('ru-RU')}</>}
                        </div>
                        {room.transactionId && (
                          <div className="text-[11px] text-slate-500 font-mono">
                            {pt.transaction}: {room.transactionId}
                          </div>
                        )}
                      </div>
                      <div className="sm:text-right">
                        <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-black uppercase text-white ${color}`}>{label}</span>
                        <div className="text-xs text-slate-400 mt-1">
                          {pt.remainingFixed}: <b className="text-slate-200">{fmt(room.remainingStatus === 'paid' ? 0 : room.remainingAmount)} {t.sumSuffix}</b>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <p className="text-[11px] text-slate-500">{pt.fixedNote}</p>
              </div>

              {token && (
                <GuestCleaningPanel
                  lang={lang}
                  token={token}
                  rooms={activeBooking.rooms.map((r) => ({
                    bookingId: r.bookingId,
                    roomNumber: r.roomNumber,
                    status: r.status,
                    checkOut: activeBooking.checkOut
                  }))}
                  refreshSignal={cleaningSignal}
                  onNotify={showNotification}
                  onAuthExpired={handleAuthExpired}
                />
              )}
            </section>
          )}

          {!selectedCategory && (
              <section id="categories" className="space-y-6">
                <div className="text-center space-y-2">
                  <h2 className="text-3xl font-black text-white">{t.categoriesTitle}</h2>
                  <p className="text-slate-400">{t.categorySelectSub}</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {ROOM_CATEGORIES.map((info) => (
                    <RoomCategoryCard
                      key={info.code}
                      info={info}
                      lang={lang}
                      price={categoryPrices[info.code] || info.pricePerNight}
                      freeCount={rooms.length > 0 ? freeByCategory[info.code] : null}
                      perNightLabel={t.perNight}
                      roomsTotalLabel={t.roomsTotal}
                      freeNowLabel={t.freeNow}
                      bookLabel={t.bookButton}
                      onBook={() => handleOpenBooking(info.code)}
                    />
                  ))}
                </div>
              </section>
          )}

          {selectedCategory && bookingStep === 'payment' && (
            <PaymentStep
              lang={lang}
              summary={{
                category: selectedCategory,
                roomCount,
                checkIn,
                checkOut,
                nights,
                guestName: guestName.trim(),
                guestPhone,
                services: selectedServices,
                accommodationTotal,
                servicesTotal,
                grandTotal,
                prepayment,
                remaining
              }}
              isSubmitting={isBooking}
              serverError={paymentError}
              onBack={() => {
                setPaymentError(null);
                setBookingStep('form');
              }}
              onConfirm={handlePay}
            />
          )}

          {selectedCategory && bookingStep === 'form' && (
            <BookingForm
              selectedCategory={selectedCategory}
              onClose={() => setSelectedCategory(null)}
              roomCount={roomCount}
              setRoomCount={setRoomCount}
              maxRooms={Math.max(1, Math.min(5, freeByCategory[selectedCategory] || 5))}
              checkIn={checkIn}
              setCheckIn={(v) => {
                setCheckIn(v);
                if (checkOut <= v) {
                  const d = new Date(`${v}T00:00:00`);
                  d.setDate(d.getDate() + 1);
                  setCheckOut(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
                }
              }}
              checkOut={checkOut}
              setCheckOut={setCheckOut}
              guestName={guestName}
              setGuestName={setGuestName}
              guestPhone={guestPhone}
              setGuestPhone={setGuestPhone}
              selectedServices={selectedServices}
              handleToggleService={handleToggleService}
              servicePrices={servicePrices}
              nights={nights}
              accommodationTotal={accommodationTotal}
              servicesTotal={servicesTotal}
              grandTotal={grandTotal}
              prepayment={prepayment}
              remaining={remaining}
              handleConfirmBooking={handleConfirmBooking}
              submitLabel={pt.goToPayment}
              isSubmitting={isBooking}
              formError={formError}
              lang={lang}
            />
          )}

          <section className="space-y-8 pt-8 border-t border-slate-800">
            <div className="bg-slate-800/40 border border-slate-700/60 rounded-3xl p-8 backdrop-blur-sm space-y-4">
              <h3 className="text-xl font-black text-white">{t.aboutTitle}</h3>
              <p className="text-slate-300 text-sm leading-relaxed">{t.aboutText}</p>
              <div className="pt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm font-semibold text-indigo-300">
                <div>{t.checkInTime}</div>
                <div>{t.checkOutTime}</div>
              </div>
            </div>

            <HotelLocation lang={lang} />
          </section>
        </main>
      </div>

      <footer className="mt-16 bg-slate-950 py-8 border-t border-slate-800 text-center text-xs text-slate-500">
        <p>© 2026 Smart Hotel. All rights reserved.</p>
      </footer>

      {receipt && <PaymentSuccess lang={lang} receipt={receipt} onClose={() => { setReceipt(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}

      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} lang={lang} onSuccess={handleAuthSuccess} />

      {user && token && showProfileModal && (
        <GuestProfile
          user={user}
          token={token}
          lang={lang}
          onUpdate={handleUpdateProfile}
          onClose={() => setShowProfileModal(false)}
        />
      )}
    </div>
  );
};

export default GuestAppPortal;
