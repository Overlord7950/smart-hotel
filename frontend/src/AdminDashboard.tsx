import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSocket } from './hooks/useSocket';
import { translations, Language } from './i18n/config';
import { apiUrl } from './utils/api';
import {
  broadcastRoomUpdate,
  useRoomSync,
  localDateString,
  PHONE_DIGITS_REGEX,
  RoomStatus,
  broadcastCleaningUpdate,
  useCleaningSync,
  CleaningSyncMessage
} from './utils/roomSync';
import { CleaningFeed, RoomCleaningEditor } from './components/CleaningFeed';
import { CLEANING_TEXT, CleaningRequest, CleaningStatus, cleaningError } from './i18n/cleaning';

type Category = 'standard' | 'business' | 'lux';

interface RoomData {
  id: number;
  room_number: string;
  floor: number;
  category: Category;
  status: RoomStatus;
  price: number;
  available_until?: string | null;
}

interface RoomBooking {
  id: number;
  payments?: Array<{ type: string; amount: number | string; status: string; method: string | null; transaction_id: string | null }>;
  check_in_date: string;
  check_out_date: string;
  guests_count: number;
  total_amount: string;
  prepaid_amount: string;
  remaining_amount: string;
  paid_amount: string;
  status: string;
  guest_name: string | null;
  guest_phone: string | null;
  source: string;
  services: Array<{ code: string; quantity: number; price: string }>;
}

const STATUSES: RoomStatus[] = ['green', 'red', 'orange', 'yellow', 'gray'];
const CATEGORIES: Category[] = ['standard', 'business', 'lux'];
const SERVICE_KEYS = ['breakfast', 'transfer', 'spa'] as const;
const CHECK_IN_METHODS = ['cash', 'uzcard', 'humo', 'visa', 'mastercard', 'payme', 'click'] as const;
const METHOD_NAMES: Record<string, string> = {
  uzcard: 'Uzcard',
  humo: 'Humo',
  visa: 'Visa',
  mastercard: 'Mastercard',
  payme: 'Payme',
  click: 'Click'
};

const STATUS_STYLES: Record<RoomStatus, { cell: string; button: string; dot: string }> = {
  green: { cell: 'bg-emerald-500 text-white shadow-emerald-500/20', button: 'bg-emerald-600 hover:bg-emerald-500 text-white', dot: 'bg-emerald-500' },
  red: { cell: 'bg-rose-500 text-white shadow-rose-500/20', button: 'bg-rose-600 hover:bg-rose-500 text-white', dot: 'bg-rose-500' },
  orange: { cell: 'bg-orange-500 text-white shadow-orange-500/20', button: 'bg-orange-600 hover:bg-orange-500 text-white', dot: 'bg-orange-500' },
  yellow: { cell: 'bg-yellow-400 text-slate-900 shadow-yellow-400/20', button: 'bg-yellow-400 hover:bg-yellow-300 text-slate-900', dot: 'bg-yellow-400' },
  gray: { cell: 'bg-slate-600 text-white', button: 'bg-slate-600 hover:bg-slate-500 text-white', dot: 'bg-slate-500' }
};

const UI = {
  ru: {
    title: 'Панель ресепшн',
    releaseTitle: 'Освобождение номера',
    releaseQuestion: 'Вы точно хотите освободить номер?',
    releaseHint: 'Номер сейчас занят. Для смены статуса введите пароль администратора.',
    newStatus: 'Новый статус',
    occupiedBy: 'Проживает',
    adminPassword: 'Пароль администратора',
    confirmRelease: 'Подтвердить',
    cancel: 'Отмена',
    passwordRequired: 'Введите пароль администратора',
    passwordInvalid: 'Неверный пароль администратора',
    attemptsLeft: 'Осталось попыток',
    checking: 'Проверка...',
    totalRooms: 'Всего номеров',
    all: 'Все',
    allStatuses: 'Все статусы',
    floor: 'Этаж',
    room: 'Номер',
    category: 'Категория',
    currentStatus: 'Текущий статус',
    changeStatus: 'Сменить статус',
    walkIn: 'Walk-in заселение',
    checkIn: 'Заселить',
    guestName: 'ФИО гостя',
    phone: 'Телефон',
    dateFrom: 'Дата заезда',
    dateTo: 'Дата выезда',
    availableUntil: 'Недоступен до',
    services: 'Доп. услуги',
    guestInfo: 'Информация о проживании',
    noBooking: 'Активного бронирования нет',
    loading: 'Загрузка...',
    stay: 'Период',
    total: 'Итого',
    prepaid: 'Предоплата 20%',
    remaining: 'Остаток 80%',
    paid: 'Оплачено',
    source: 'Источник',
    online: 'Онлайн',
    walkInSource: 'Walk-in',
    bookingStatus: 'Статус брони',
    statusFailed: 'Не удалось обновить статус номера',
    networkError: 'Ошибка сети: сервер недоступен',
    walkInSuccess: 'Гость заселён',
    checkInTitle: 'Заселение (Check-in)',
    checkInHint: 'Гость внёс предоплату 20%. Примите остаток 80% — номер станет «Занят».',
    checkInPay: 'Принять оплату 80% и заселить',
    remainingToPay: 'К оплате при заселении',
    paymentMethod: 'Способ оплаты',
    checkInSuccess: 'Гость заселён, остаток 80% оплачен',
    checkInFailed: 'Не удалось заселить гостя',
    remainingPaid: 'Остаток 80% оплачен',
    remainingPending: 'Остаток 80% ожидает оплаты',
    cash: 'Наличные',
    statusUpdated: 'Статус обновлён',
    nameRequired: 'Укажите ФИО гостя (минимум 3 символа)',
    phoneInvalid: 'Телефон: ровно 9 цифр после +998',
    dateInvalid: 'Дата выезда должна быть позже даты заезда',
    staff: 'Сотрудник',
    live: 'Онлайн-синхронизация',
    offline: 'Нет связи с сервером',
    statusLabels: { green: 'Свободен', red: 'Занят', orange: 'Уборка', yellow: 'Бронь/ожидание', gray: 'Ремонт' } as Record<RoomStatus, string>,
    bookingStatuses: { pending: 'Ожидает', confirmed: 'Подтверждено', checked_in: 'Заселён', checked_out: 'Выезд', cancelled: 'Отменено' } as Record<string, string>,
    currency: 'сум'
  },
  en: {
    title: 'Reception Dashboard',
    releaseTitle: 'Release room',
    releaseQuestion: 'Are you sure you want to release the room?',
    releaseHint: 'The room is currently occupied. Enter the administrator password to change its status.',
    newStatus: 'New status',
    occupiedBy: 'Occupied by',
    adminPassword: 'Administrator password',
    confirmRelease: 'Confirm',
    cancel: 'Cancel',
    passwordRequired: 'Enter the administrator password',
    passwordInvalid: 'Invalid administrator password',
    attemptsLeft: 'Attempts left',
    checking: 'Checking...',
    totalRooms: 'Total rooms',
    all: 'All',
    allStatuses: 'All statuses',
    floor: 'Floor',
    room: 'Room',
    category: 'Category',
    currentStatus: 'Current status',
    changeStatus: 'Change status',
    walkIn: 'Walk-in check-in',
    checkIn: 'Check in',
    guestName: 'Guest full name',
    phone: 'Phone',
    dateFrom: 'Check-in date',
    dateTo: 'Check-out date',
    availableUntil: 'Unavailable until',
    services: 'Extra services',
    guestInfo: 'Stay information',
    noBooking: 'No active booking',
    loading: 'Loading...',
    stay: 'Stay',
    total: 'Total',
    prepaid: 'Prepayment 20%',
    remaining: 'Remaining 80%',
    paid: 'Paid',
    source: 'Source',
    online: 'Online',
    walkInSource: 'Walk-in',
    bookingStatus: 'Booking status',
    statusFailed: 'Failed to update room status',
    networkError: 'Network error: server unavailable',
    walkInSuccess: 'Guest checked in',
    checkInTitle: 'Check-in',
    checkInHint: 'The guest paid the 20% prepayment. Collect the remaining 80% — the room becomes "Occupied".',
    checkInPay: 'Collect 80% and check in',
    remainingToPay: 'Due at check-in',
    paymentMethod: 'Payment method',
    checkInSuccess: 'Guest checked in, remaining 80% paid',
    checkInFailed: 'Failed to check in the guest',
    remainingPaid: 'Remaining 80% paid',
    remainingPending: 'Remaining 80% pending',
    cash: 'Cash',
    statusUpdated: 'Status updated',
    nameRequired: 'Enter guest full name (min 3 characters)',
    phoneInvalid: 'Phone: exactly 9 digits after +998',
    dateInvalid: 'Check-out must be after check-in',
    staff: 'Staff',
    live: 'Live sync',
    offline: 'Server disconnected',
    statusLabels: { green: 'Available', red: 'Occupied', orange: 'Cleaning', yellow: 'Reserved', gray: 'Maintenance' } as Record<RoomStatus, string>,
    bookingStatuses: { pending: 'Pending', confirmed: 'Confirmed', checked_in: 'Checked in', checked_out: 'Checked out', cancelled: 'Cancelled' } as Record<string, string>,
    currency: 'UZS'
  },
  uz: {
    title: 'Qabulxona paneli',
    releaseTitle: 'Xonani bo\'shatish',
    releaseQuestion: 'Xonani rostdan ham bo\'shatmoqchimisiz?',
    releaseHint: 'Xona hozir band. Statusni o\'zgartirish uchun administrator parolini kiriting.',
    newStatus: 'Yangi status',
    occupiedBy: 'Yashovchi',
    adminPassword: 'Administrator paroli',
    confirmRelease: 'Tasdiqlash',
    cancel: 'Bekor qilish',
    passwordRequired: 'Administrator parolini kiriting',
    passwordInvalid: 'Administrator paroli noto\'g\'ri',
    attemptsLeft: 'Qolgan urinishlar',
    checking: 'Tekshirilmoqda...',
    totalRooms: 'Jami xonalar',
    all: 'Hammasi',
    allStatuses: 'Barcha statuslar',
    floor: 'Qavat',
    room: 'Xona',
    category: 'Kategoriya',
    currentStatus: 'Joriy status',
    changeStatus: 'Statusni o\'zgartirish',
    walkIn: 'Walk-in joylashtirish',
    checkIn: 'Joylashtirish',
    guestName: 'Mehmonning F.I.Sh.',
    phone: 'Telefon',
    dateFrom: 'Kirish sanasi',
    dateTo: 'Chiqish sanasi',
    availableUntil: 'Gacha band',
    services: 'Qo\'shimcha xizmatlar',
    guestInfo: 'Yashash ma\'lumotlari',
    noBooking: 'Faol bron yo\'q',
    loading: 'Yuklanmoqda...',
    stay: 'Davr',
    total: 'Jami',
    prepaid: 'Oldindan to\'lov 20%',
    remaining: 'Qoldiq 80%',
    paid: 'To\'langan',
    source: 'Manba',
    online: 'Onlayn',
    walkInSource: 'Walk-in',
    bookingStatus: 'Bron statusi',
    statusFailed: 'Xona statusini yangilab bo\'lmadi',
    networkError: 'Tarmoq xatosi: server mavjud emas',
    walkInSuccess: 'Mehmon joylashtirildi',
    checkInTitle: 'Joylashtirish (Check-in)',
    checkInHint: 'Mehmon 20% oldindan to\'lov qilgan. Qoldiq 80% ni qabul qiling — xona «Band» bo\'ladi.',
    checkInPay: '80% ni qabul qilish va joylashtirish',
    remainingToPay: 'Joylashishda to\'lanadi',
    paymentMethod: 'To\'lov usuli',
    checkInSuccess: 'Mehmon joylashtirildi, qoldiq 80% to\'landi',
    checkInFailed: 'Mehmonni joylashtirib bo\'lmadi',
    remainingPaid: 'Qoldiq 80% to\'langan',
    remainingPending: 'Qoldiq 80% to\'lov kutilmoqda',
    cash: 'Naqd pul',
    statusUpdated: 'Status yangilandi',
    nameRequired: 'Mehmonning F.I.Sh. ni kiriting (kamida 3 belgi)',
    phoneInvalid: 'Telefon: +998 dan keyin aynan 9 ta raqam',
    dateInvalid: 'Chiqish sanasi kirish sanasidan keyin bo\'lishi kerak',
    staff: 'Xodim',
    live: 'Jonli sinxronizatsiya',
    offline: 'Server bilan aloqa yo\'q',
    statusLabels: { green: 'Bo\'sh', red: 'Band', orange: 'Tozalash', yellow: 'Bron/kutish', gray: 'Ta\'mirlash' } as Record<RoomStatus, string>,
    bookingStatuses: { pending: 'Kutilmoqda', confirmed: 'Tasdiqlangan', checked_in: 'Joylashgan', checked_out: 'Chiqqan', cancelled: 'Bekor qilingan' } as Record<string, string>,
    currency: 'so\'m'
  }
};

const fmt = (n: number | string) => Math.round(Number(n) || 0).toLocaleString('ru-RU');

interface AdminDashboardProps {
  token: string;
  staffName: string;
  onLogout: (expired?: boolean) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ token: staffToken, staffName, onLogout }) => {
  const [lang, setLang] = useState<Language>(() => (localStorage.getItem('admin_lang') as Language) || 'ru');
  const [rooms, setRooms] = useState<RoomData[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<'all' | Category>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | RoomStatus>('all');
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [roomBooking, setRoomBooking] = useState<RoomBooking | null>(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [isWalkInOpen, setIsWalkInOpen] = useState(false);
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInCheckIn, setWalkInCheckIn] = useState(() => localDateString(0));
  const [walkInCheckOut, setWalkInCheckOut] = useState(() => localDateString(1));
  const [walkInServices, setWalkInServices] = useState<string[]>([]);
  const [walkInError, setWalkInError] = useState<string | null>(null);
  const [walkInSubmitting, setWalkInSubmitting] = useState(false);
  const [yellowUntil, setYellowUntil] = useState(() => localDateString(1));
  const [serviceIdByCode, setServiceIdByCode] = useState<Record<string, number>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [releaseRequest, setReleaseRequest] = useState<{ room: RoomData; status: RoomStatus } | null>(null);
  const [releasePassword, setReleasePassword] = useState('');
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const [releaseSubmitting, setReleaseSubmitting] = useState(false);
  const [checkInMethod, setCheckInMethod] = useState<string>('cash');
  const [checkInSubmitting, setCheckInSubmitting] = useState(false);
  const [checkInError, setCheckInError] = useState<string | null>(null);

  const t = translations[lang];
  const ui = UI[lang];

  const selectedRoom = useMemo(() => rooms.find((r) => r.id === selectedRoomId) || null, [rooms, selectedRoomId]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  }, []);

  const applyUpdate = useCallback((data: { room_number: string; status: RoomStatus; available_until?: string | null }) => {
    setRooms((prev) =>
      prev.map((r) =>
        r.room_number === data.room_number ? { ...r, status: data.status, available_until: data.available_until ?? null } : r
      )
    );
  }, []);

  const [cleaningRequests, setCleaningRequests] = useState<CleaningRequest[]>([]);
  const [highlightIds, setHighlightIds] = useState<number[]>([]);
  const [roomCleaning, setRoomCleaning] = useState<CleaningRequest | null>(null);
  const [cleaningSaving, setCleaningSaving] = useState(false);
  const [cleaningErrorMsg, setCleaningErrorMsg] = useState<string | null>(null);
  const ct = CLEANING_TEXT[lang];

  const fetchCleaning = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/v1/cleaning'), { headers: { Authorization: `Bearer ${staffToken}` } });
      if (res.status === 401 || res.status === 403) return;
      const result = await res.json();
      if (result.success) setCleaningRequests(result.data);
    } catch {
    }
  }, [staffToken]);

  const loadRoomCleaning = useCallback(
    async (roomId: number) => {
      try {
        const res = await fetch(apiUrl(`/api/v1/cleaning/room/${roomId}`), { headers: { Authorization: `Bearer ${staffToken}` } });
        const result = await res.json();
        if (result.success) setRoomCleaning(result.data);
      } catch {
      }
    },
    [staffToken]
  );

  const selectedRoomIdRef = React.useRef<number | null>(null);

  const handleCleaningMessage = useCallback(
    (data: CleaningSyncMessage & { room_id?: number }) => {
      fetchCleaning();
      if (data.source === 'guest' && (data.kind === 'requested' || data.kind === 'rescheduled')) {
        const text = data.kind === 'requested' ? CLEANING_TEXT[lang].newRequest : CLEANING_TEXT[lang].rescheduledByGuest;
        setToast(`🧹 ${text}: ${CLEANING_TEXT[lang].room} ${data.room_number} — ${data.scheduled_date} ${data.scheduled_time}`);
        window.setTimeout(() => setToast(null), 6000);
        setHighlightIds((prev) => (prev.includes(data.id) ? prev : [...prev, data.id]));
        window.setTimeout(() => setHighlightIds((prev) => prev.filter((x) => x !== data.id)), 15000);
      }
      if (selectedRoomIdRef.current !== null && (data.room_id === selectedRoomIdRef.current || data.room_id === undefined)) {
        loadRoomCleaning(selectedRoomIdRef.current);
      }
    },
    [fetchCleaning, loadRoomCleaning, lang]
  );

  const { socket } = useSocket({
    roomJoined: 'reception_room',
    token: staffToken,
    onRoomStatusUpdate: applyUpdate,
    onCleaningUpdate: handleCleaningMessage
  });

  useCleaningSync(handleCleaningMessage);

  useEffect(() => {
    fetchCleaning();
  }, [fetchCleaning]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!socket) return;
    const on = () => setConnected(true);
    const off = () => setConnected(false);
    setConnected(socket.connected);
    socket.on('connect', on);
    socket.on('disconnect', off);
    return () => {
      socket.off('connect', on);
      socket.off('disconnect', off);
    };
  }, [socket]);

  useRoomSync(applyUpdate);

  const fetchRooms = useCallback(async () => {
    try {
      const response = await fetch(apiUrl('/api/v1/rooms'));
      const result = await response.json();
      if (result.success) {
        setRooms(
          (result.data as any[]).map((r) => ({
            id: r.id,
            room_number: r.room_number,
            floor: r.floor,
            category: r.code,
            status: r.status,
            price: parseFloat(r.base_price),
            available_until: r.available_until
          }))
        );
      }
    } catch {
      setErrorMsg(UI[lang].networkError);
    }
  }, [lang]);

  useEffect(() => {
    fetchRooms();
    fetch(apiUrl('/api/v1/services'))
      .then((r) => r.json())
      .then((result) => {
        if (!result.success) return;
        const ids: Record<string, number> = {};
        (result.data as any[]).forEach((s) => {
          ids[s.code] = s.id;
        });
        setServiceIdByCode(ids);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    localStorage.setItem('admin_lang', lang);
  }, [lang]);

  useEffect(() => {
    if (socket && connected) fetchRooms();
  }, [socket, connected, fetchRooms]);

  const handleUnauthorized = useCallback(() => {
    onLogout(true);
  }, [onLogout]);

  const loadRoomBooking = useCallback(
    async (roomId: number) => {
      setRoomBooking(null);
      setBookingLoading(true);
      try {
        const res = await fetch(apiUrl(`/api/v1/rooms/${roomId}/current-booking`), {
          headers: { Authorization: `Bearer ${staffToken}` }
        });
        if (res.status === 401 || res.status === 403) {
          handleUnauthorized();
          return;
        }
        const result = await res.json();
        if (result.success) setRoomBooking(result.data.booking);
      } catch {
      } finally {
        setBookingLoading(false);
      }
    },
    [staffToken, handleUnauthorized]
  );

  const handleCleaningStatus = async (request: CleaningRequest, status: CleaningStatus) => {
    try {
      const res = await fetch(apiUrl(`/api/v1/cleaning/${request.id}/status`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${staffToken}` },
        body: JSON.stringify({ status })
      });
      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }
      const result = await res.json();
      if (!result.success) {
        setErrorMsg(cleaningError(result, lang, ui.statusFailed));
        return;
      }
      if (result.room_change) {
        const update = {
          room_id: result.room_change.room_id,
          room_number: request.room_number,
          status: result.room_change.new_status as RoomStatus
        };
        applyUpdate(update);
        broadcastRoomUpdate(update);
      }
      broadcastCleaningUpdate({
        id: request.id,
        room_number: request.room_number,
        scheduled_date: request.scheduled_date,
        scheduled_time: request.scheduled_time,
        status,
        source: request.source,
        kind: 'status'
      });
      showToast(`${ct.statusChanged}: ${ct.room} ${request.room_number} — ${ct.statuses[status]}`);
      fetchCleaning();
      if (selectedRoomIdRef.current === request.room_id) loadRoomCleaning(request.room_id);
    } catch {
      setErrorMsg(ui.networkError);
    }
  };

  const handleSaveCleaning = async (payload: { date: string; time: string; note: string; setOrange: boolean }) => {
    if (!selectedRoom || cleaningSaving) return;
    setCleaningSaving(true);
    setCleaningErrorMsg(null);
    try {
      const res = await fetch(apiUrl(`/api/v1/cleaning/room/${selectedRoom.id}`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${staffToken}` },
        body: JSON.stringify({ date: payload.date, time: payload.time, note: payload.note, set_orange: payload.setOrange })
      });
      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }
      const result = await res.json();
      if (!result.success) {
        setCleaningErrorMsg(cleaningError(result, lang, ui.statusFailed));
        return;
      }
      const request: CleaningRequest = result.data;
      if (payload.setOrange && request.room_status === 'orange') {
        const update = { room_id: selectedRoom.id, room_number: selectedRoom.room_number, status: 'orange' as RoomStatus };
        applyUpdate(update);
        broadcastRoomUpdate(update);
      }
      broadcastCleaningUpdate({
        id: request.id,
        room_number: request.room_number,
        scheduled_date: request.scheduled_date,
        scheduled_time: request.scheduled_time,
        status: request.status,
        source: request.source,
        kind: 'scheduled'
      });
      setRoomCleaning(request);
      showToast(`${ct.saved}: ${ct.room} ${request.room_number} — ${request.scheduled_date} ${request.scheduled_time}`);
      fetchCleaning();
    } catch {
      setCleaningErrorMsg(ui.networkError);
    } finally {
      setCleaningSaving(false);
    }
  };

  const openRoomById = (roomId: number) => {
    const room = rooms.find((r) => r.id === roomId);
    if (room) openRoom(room);
  };

  const openRoom = (room: RoomData) => {
    selectedRoomIdRef.current = room.id;
    setRoomCleaning(null);
    setCleaningErrorMsg(null);
    loadRoomCleaning(room.id);
    setSelectedRoomId(room.id);
    setCheckInMethod('cash');
    setCheckInError(null);
    setIsWalkInOpen(false);
    setYellowUntil(room.available_until || localDateString(1));
    loadRoomBooking(room.id);
  };

  useEffect(() => {
    if (selectedRoomId) loadRoomBooking(selectedRoomId);
  }, [selectedRoom?.status]);

  const closeModals = () => {
    selectedRoomIdRef.current = null;
    setSelectedRoomId(null);
    setIsWalkInOpen(false);
    setRoomBooking(null);
  };

  const closeRelease = () => {
    setReleaseRequest(null);
    setReleasePassword('');
    setReleaseError(null);
    setReleaseSubmitting(false);
  };

  const updateStatus = async (room: RoomData, newStatus: RoomStatus, adminPassword?: string): Promise<boolean> => {
    try {
      const response = await fetch(apiUrl(`/api/v1/rooms/${room.id}/status`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${staffToken}` },
        body: JSON.stringify({
          status: newStatus,
          available_until: newStatus === 'yellow' ? yellowUntil : null,
          admin_password: adminPassword
        })
      });

      if (response.status === 401 || response.status === 403) {
        closeRelease();
        handleUnauthorized();
        return false;
      }
      const result = await response.json();
      const code = result?.error?.code;

      if (code === 'CONFIRMATION_REQUIRED') {
        setReleaseRequest({ room: { ...room, status: 'red' }, status: newStatus });
        setReleaseError(null);
        return false;
      }
      if (code === 'ADMIN_PASSWORD_INVALID') {
        const left = typeof result.error.attempts_left === 'number' ? ` (${ui.attemptsLeft}: ${result.error.attempts_left})` : '';
        setReleaseError(`${ui.passwordInvalid}${left}`);
        setReleasePassword('');
        return false;
      }
      if (code === 'ADMIN_PASSWORD_REQUIRED' || code === 'TOO_MANY_ATTEMPTS') {
        setReleaseError(result.error[`message_${lang}`] || ui.passwordRequired);
        setReleasePassword('');
        return false;
      }
      if (!response.ok || !result.success) {
        const message = result?.error?.[`message_${lang}`] || ui.statusFailed;
        if (releaseRequest) setReleaseError(message);
        else setErrorMsg(message);
        return false;
      }

      const update = {
        room_id: room.id,
        room_number: room.room_number,
        status: newStatus,
        available_until: result.data.available_until ?? null
      };
      applyUpdate(update);
      broadcastRoomUpdate(update);
      setErrorMsg(null);
      showToast(`${ui.room} ${room.room_number}: ${ui.statusLabels[newStatus]}`);
      closeRelease();
      closeModals();
      return true;
    } catch {
      if (releaseRequest) setReleaseError(ui.networkError);
      else setErrorMsg(ui.networkError);
      return false;
    }
  };

  const requestStatusChange = (room: RoomData, newStatus: RoomStatus) => {
    if (room.status === 'red' && newStatus !== 'red') {
      setReleaseRequest({ room, status: newStatus });
      setReleasePassword('');
      setReleaseError(null);
      return;
    }
    updateStatus(room, newStatus);
  };

  const handleReleaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!releaseRequest || releaseSubmitting) return;
    if (!releasePassword) {
      setReleaseError(ui.passwordRequired);
      return;
    }
    setReleaseSubmitting(true);
    setReleaseError(null);
    await updateStatus(releaseRequest.room, releaseRequest.status, releasePassword);
    setReleaseSubmitting(false);
  };

  const handleCheckIn = async () => {
    if (!selectedRoom || !roomBooking || checkInSubmitting) return;
    setCheckInSubmitting(true);
    setCheckInError(null);
    try {
      const res = await fetch(apiUrl(`/api/v1/bookings/${roomBooking.id}/check-in`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${staffToken}` },
        body: JSON.stringify({ payment_method: checkInMethod })
      });
      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }
      const result = await res.json();
      if (!result.success) {
        setCheckInError(result?.error?.[`message_${lang}`] || ui.checkInFailed);
        return;
      }
      const update = { room_id: selectedRoom.id, room_number: selectedRoom.room_number, status: 'red' as RoomStatus };
      applyUpdate(update);
      broadcastRoomUpdate(update);
      showToast(`${ui.room} ${selectedRoom.room_number}: ${ui.checkInSuccess}`);
      loadRoomBooking(selectedRoom.id);
    } catch {
      setCheckInError(ui.networkError);
    } finally {
      setCheckInSubmitting(false);
    }
  };

  const openWalkIn = () => {
    setWalkInName('');
    setWalkInPhone('');
    setWalkInCheckIn(localDateString(0));
    setWalkInCheckOut(localDateString(1));
    setWalkInServices([]);
    setWalkInError(null);
    setIsWalkInOpen(true);
  };

  const handleWalkInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom || walkInSubmitting) return;

    if (walkInName.trim().length < 3) {
      setWalkInError(ui.nameRequired);
      return;
    }
    if (!PHONE_DIGITS_REGEX.test(walkInPhone)) {
      setWalkInError(ui.phoneInvalid);
      return;
    }
    if (walkInCheckOut <= walkInCheckIn) {
      setWalkInError(ui.dateInvalid);
      return;
    }

    setWalkInSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/v1/bookings/walk-in'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${staffToken}` },
        body: JSON.stringify({
          room_id: selectedRoom.id,
          guest_name: walkInName.trim(),
          guest_phone: `+998${walkInPhone}`,
          check_in_date: walkInCheckIn,
          check_out_date: walkInCheckOut,
          guests_count: 1,
          services: walkInServices.filter((c) => serviceIdByCode[c]).map((c) => ({ service_id: serviceIdByCode[c], quantity: 1 }))
        })
      });

      if (res.status === 401 || res.status === 403) {
        handleUnauthorized();
        return;
      }

      const result = await res.json();
      if (!result.success) {
        setWalkInError(result?.error?.[`message_${lang}`] || ui.statusFailed);
        return;
      }

      const update = { room_id: selectedRoom.id, room_number: selectedRoom.room_number, status: 'red' as RoomStatus };
      applyUpdate(update);
      broadcastRoomUpdate(update);
      showToast(`${ui.walkInSuccess}: ${ui.room} ${selectedRoom.room_number}`);
      setIsWalkInOpen(false);
      loadRoomBooking(selectedRoom.id);
    } catch {
      setWalkInError(ui.networkError);
    } finally {
      setWalkInSubmitting(false);
    }
  };

  const filteredRooms = useMemo(
    () =>
      rooms.filter(
        (room) =>
          (categoryFilter === 'all' || room.category === categoryFilter) &&
          (statusFilter === 'all' || room.status === statusFilter)
      ),
    [rooms, categoryFilter, statusFilter]
  );

  const floors = useMemo(() => {
    const map = new Map<number, RoomData[]>();
    filteredRooms.forEach((r) => {
      if (!map.has(r.floor)) map.set(r.floor, []);
      map.get(r.floor)!.push(r);
    });
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [filteredRooms]);

  const statusCounts = useMemo(() => {
    const counts: Record<RoomStatus, number> = { green: 0, red: 0, orange: 0, yellow: 0, gray: 0 };
    rooms.forEach((r) => {
      counts[r.status] += 1;
    });
    return counts;
  }, [rooms]);

  const categoryCounts = useMemo(() => {
    const counts: Record<Category, number> = { standard: 0, business: 0, lux: 0 };
    rooms.forEach((r) => {
      counts[r.category] += 1;
    });
    return counts;
  }, [rooms]);

  const filterBtn = (active: boolean, activeClass = 'bg-indigo-600 text-white') =>
    `px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${active ? activeClass : 'text-slate-400 hover:text-white'}`;

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 lg:p-8">
      <header className="flex flex-col xl:flex-row justify-between xl:items-center mb-6 gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tighter uppercase">{ui.title}</h1>
          <p className="text-xs text-slate-400 mt-1">
            {ui.totalRooms}: {rooms.length} ({CATEGORIES.map((c) => `${t.categories[c]}: ${categoryCounts[c]}`).join(', ')})
          </p>
          <p className={`text-xs mt-1 font-bold ${connected ? 'text-emerald-400' : 'text-rose-400'}`}>
            ● {connected ? ui.live : ui.offline}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1 bg-slate-900 p-1.5 rounded-xl border border-white/5">
            <button onClick={() => setCategoryFilter('all')} className={filterBtn(categoryFilter === 'all')}>
              {ui.all}
            </button>
            {CATEGORIES.map((c) => (
              <button key={c} onClick={() => setCategoryFilter(c)} className={filterBtn(categoryFilter === c)}>
                {t.categories[c]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1 bg-slate-900 p-1.5 rounded-xl border border-white/5">
            <button onClick={() => setStatusFilter('all')} className={filterBtn(statusFilter === 'all', 'bg-slate-700 text-white')}>
              {ui.allStatuses}
            </button>
            {STATUSES.map((s) => (
              <button key={s} onClick={() => setStatusFilter(s)} className={filterBtn(statusFilter === s, STATUS_STYLES[s].button)}>
                {ui.statusLabels[s]} ({statusCounts[s]})
              </button>
            ))}
          </div>

          <div className="flex gap-1 bg-slate-900 p-1.5 rounded-xl border border-white/5">
            {(['ru', 'en', 'uz'] as Language[]).map((l) => (
              <button key={l} onClick={() => setLang(l)} className={filterBtn(lang === l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">
              {ui.staff}: <b className="text-white">{staffName}</b>
            </span>
            <button
              onClick={() => onLogout()}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600/10 text-rose-400 border border-rose-500/20 hover:bg-rose-600 hover:text-white transition-all"
            >
              {t.auth.logout}
            </button>
          </div>
        </div>
      </header>

      {errorMsg && (
        <div className="mb-6 bg-rose-500/10 border border-rose-500/30 text-rose-400 px-4 py-3 rounded-xl text-sm font-bold flex justify-between items-center">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg(null)} className="text-rose-300 hover:text-white text-xl leading-none">
            &times;
          </button>
        </div>
      )}

      <CleaningFeed
        lang={lang}
        requests={cleaningRequests}
        highlightIds={highlightIds}
        onChangeStatus={handleCleaningStatus}
        onOpenRoom={openRoomById}
      />

      <div className="space-y-4">
        {floors.map(([floor, floorRooms]) => (
          <div key={floor} className="flex items-start gap-4">
            <div className="w-20 shrink-0 pt-4 text-xs font-black uppercase text-slate-500">
              {ui.floor} {floor}
            </div>
            <div className="flex flex-wrap gap-2">
              {floorRooms.map((room) => (
                <button
                  key={room.id}
                  onClick={() => openRoom(room)}
                  title={`${ui.room} ${room.room_number} — ${ui.statusLabels[room.status]}`}
                  className={`w-16 h-16 rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-all hover:scale-105 active:scale-95 shadow-lg ${STATUS_STYLES[room.status].cell}`}
                >
                  <span className="text-base font-black">{room.room_number}</span>
                  <span className="text-[9px] font-bold uppercase opacity-80">{t.categories[room.category]}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {selectedRoom && !isWalkInOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm" onClick={closeModals}>
          <div
            className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8 max-w-lg w-full shadow-2xl relative max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={closeModals} className="absolute top-6 right-8 text-slate-500 hover:text-white text-2xl">
              &times;
            </button>
            <h2 className="text-4xl font-black mb-1 tracking-tighter">
              {ui.room} {selectedRoom.room_number}
            </h2>
            <p className="text-indigo-400 font-bold uppercase tracking-widest text-sm mb-1">
              {ui.category}: {t.categories[selectedRoom.category]} · {fmt(selectedRoom.price)} {ui.currency}
            </p>
            <p className="text-slate-400 text-sm mb-6 flex items-center gap-2">
              {ui.currentStatus}:
              <span className={`inline-block w-3 h-3 rounded-full ${STATUS_STYLES[selectedRoom.status].dot}`}></span>
              <strong className="text-white">{ui.statusLabels[selectedRoom.status]}</strong>
              {selectedRoom.status === 'yellow' && selectedRoom.available_until && (
                <span className="text-xs">({ui.availableUntil} {selectedRoom.available_until})</span>
              )}
            </p>

            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 mb-6 text-sm">
              <h3 className="text-xs font-black uppercase text-slate-400 mb-3">{ui.guestInfo}</h3>
              {bookingLoading ? (
                <p className="text-slate-500">{ui.loading}</p>
              ) : roomBooking ? (
                <div className="space-y-1.5">
                  <div className="text-lg font-black text-white">{roomBooking.guest_name || '—'}</div>
                  <div className="text-slate-300">
                    {ui.phone}: {roomBooking.guest_phone || '—'}
                  </div>
                  <div className="text-slate-300">
                    {ui.stay}: {roomBooking.check_in_date} — {roomBooking.check_out_date}
                  </div>
                  <div className="text-slate-300">
                    {ui.bookingStatus}: {ui.bookingStatuses[roomBooking.status] || roomBooking.status} · {ui.source}:{' '}
                    {roomBooking.source === 'walk_in' ? ui.walkInSource : ui.online}
                  </div>
                  {roomBooking.services.length > 0 && (
                    <div className="text-slate-300">
                      {ui.services}: {roomBooking.services.map((s) => (t.services as Record<string, string>)[s.code] || s.code).join(', ')}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2 pt-3 mt-2 border-t border-slate-800">
                    <div>
                      <div className="text-[10px] uppercase text-slate-500 font-bold">{ui.total}</div>
                      <div className="font-black">{fmt(roomBooking.total_amount)} {ui.currency}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-slate-500 font-bold">{ui.paid}</div>
                      <div className="font-black text-emerald-400">{fmt(roomBooking.paid_amount)} {ui.currency}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-slate-500 font-bold">{ui.prepaid}</div>
                      <div className="font-bold">{fmt(roomBooking.prepaid_amount)} {ui.currency}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-slate-500 font-bold">{ui.remaining}</div>
                      <div className="font-bold">{fmt(roomBooking.remaining_amount)} {ui.currency}</div>
                    </div>
                  </div>
                  {(() => {
                    const rest = (roomBooking.payments || []).find((p) => p.type === 'remaining');
                    const paid = !rest || rest.status === 'paid';
                    return (
                      <div className={`mt-2 text-xs font-black ${paid ? 'text-emerald-400' : 'text-yellow-300'}`}>
                        {paid ? ui.remainingPaid : ui.remainingPending}
                        {paid && rest?.method ? ` · ${rest.method === 'cash' ? ui.cash : METHOD_NAMES[rest.method] || rest.method}` : ''}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <p className="text-slate-500">{ui.noBooking}</p>
              )}
            </div>

            <div className="space-y-3">
              {roomBooking && ['pending', 'confirmed'].includes(roomBooking.status) && (
                <div className="bg-yellow-400/10 border border-yellow-400/40 rounded-2xl p-4 space-y-3">
                  <h3 className="text-sm font-black uppercase text-yellow-300">{ui.checkInTitle}</h3>
                  <p className="text-xs text-slate-300">{ui.checkInHint}</p>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400">{ui.remainingToPay}</span>
                    <b className="text-lg text-white">
                      {fmt(roomBooking.remaining_amount)} {ui.currency}
                    </b>
                  </div>
                  <div>
                    <div className="text-[10px] font-black uppercase text-slate-400 mb-2">{ui.paymentMethod}</div>
                    <div className="flex flex-wrap gap-2">
                      {CHECK_IN_METHODS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setCheckInMethod(m)}
                          aria-pressed={checkInMethod === m}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                            checkInMethod === m ? 'bg-yellow-400 text-slate-900 border-yellow-300' : 'bg-slate-950 text-slate-400 border-slate-700 hover:text-white'
                          }`}
                        >
                          {m === 'cash' ? ui.cash : METHOD_NAMES[m]}
                        </button>
                      ))}
                    </div>
                  </div>
                  {checkInError && (
                    <div role="alert" className="bg-rose-500/10 border border-rose-500/30 text-rose-400 px-3 py-2 rounded-xl text-xs font-bold">
                      {checkInError}
                    </div>
                  )}
                  <button
                    onClick={handleCheckIn}
                    disabled={checkInSubmitting}
                    className="w-full py-3 bg-rose-600 hover:bg-rose-500 disabled:bg-slate-700 rounded-2xl font-black uppercase tracking-wider text-sm text-white transition-all"
                  >
                    {checkInSubmitting ? ui.loading : `${ui.checkInPay} · ${fmt(roomBooking.remaining_amount)} ${ui.currency}`}
                  </button>
                </div>
              )}
              {(selectedRoom.status === 'green' || selectedRoom.status === 'yellow') &&
                !(roomBooking && ['pending', 'confirmed'].includes(roomBooking.status)) && (
                <button
                  onClick={openWalkIn}
                  className="w-full py-4 bg-indigo-600 rounded-2xl font-black uppercase tracking-widest hover:bg-indigo-500 transition-all text-white"
                >
                  {ui.walkIn}
                </button>
              )}
              <RoomCleaningEditor
                key={selectedRoom.id}
                lang={lang}
                roomStatus={selectedRoom.status}
                current={roomCleaning}
                saving={cleaningSaving}
                error={cleaningErrorMsg}
                onSave={handleSaveCleaning}
                onChangeStatus={handleCleaningStatus}
              />
              <h3 className="text-xs font-black uppercase text-slate-400 pt-2">{ui.changeStatus}</h3>
              <div className="grid grid-cols-2 gap-2">
                {STATUSES.filter((s) => s !== 'yellow').map((s) => (
                  <button
                    key={s}
                    disabled={selectedRoom.status === s}
                    onClick={() => requestStatusChange(selectedRoom, s)}
                    className={`py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all disabled:opacity-40 disabled:cursor-not-allowed ${STATUS_STYLES[s].button}`}
                  >
                    {ui.statusLabels[s]}
                  </button>
                ))}
              </div>
              <div className="flex gap-2 items-center">
                <input
                  type="date"
                  value={yellowUntil}
                  min={localDateString(0)}
                  onChange={(e) => setYellowUntil(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-3 text-white text-sm outline-none"
                  title={ui.availableUntil}
                />
                <button
                  onClick={() => requestStatusChange(selectedRoom, 'yellow')}
                  className={`flex-1 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all ${STATUS_STYLES.yellow.button}`}
                >
                  {ui.statusLabels.yellow}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isWalkInOpen && selectedRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8 max-w-md w-full shadow-2xl relative max-h-[92vh] overflow-y-auto">
            <button onClick={() => setIsWalkInOpen(false)} className="absolute top-6 right-8 text-slate-500 hover:text-white text-2xl">
              &times;
            </button>
            <h2 className="text-3xl font-black mb-1 tracking-tighter">{ui.walkIn}</h2>
            <p className="text-indigo-400 font-bold uppercase tracking-widest mb-6">
              {ui.room} {selectedRoom.room_number} · {t.categories[selectedRoom.category]}
            </p>

            <form onSubmit={handleWalkInSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{ui.guestName} *</label>
                <input
                  type="text"
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                  minLength={3}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{ui.phone} (+998 XX XXX XX XX) *</label>
                <div className="flex gap-2">
                  <span className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-3 text-slate-400 font-bold">+998</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={walkInPhone}
                    onChange={(e) => setWalkInPhone(e.target.value.replace(/\D/g, '').slice(0, 9))}
                    placeholder="XX XXX XX XX"
                    pattern="\d{9}"
                    className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{ui.dateFrom}</label>
                  <input
                    type="date"
                    value={walkInCheckIn}
                    min={localDateString(0)}
                    onChange={(e) => setWalkInCheckIn(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-3 text-white outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{ui.dateTo}</label>
                  <input
                    type="date"
                    value={walkInCheckOut}
                    min={walkInCheckIn}
                    onChange={(e) => setWalkInCheckOut(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-3 text-white outline-none"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-2 uppercase">{ui.services}</label>
                <div className="grid grid-cols-3 gap-2">
                  {SERVICE_KEYS.map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => setWalkInServices((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]))}
                      className={`px-2 py-2 rounded-xl border text-xs font-bold transition-all ${
                        walkInServices.includes(s) ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-950 border-slate-700 text-slate-400'
                      }`}
                    >
                      {t.services[s]}
                    </button>
                  ))}
                </div>
              </div>

              {walkInError && (
                <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 px-4 py-3 rounded-xl text-sm font-bold">{walkInError}</div>
              )}

              <button
                type="submit"
                disabled={walkInSubmitting}
                className="w-full py-4 bg-indigo-600 disabled:bg-slate-700 rounded-2xl font-black uppercase tracking-widest hover:bg-indigo-500 transition-all text-white"
              >
                {walkInSubmitting ? ui.loading : ui.checkIn}
              </button>
            </form>
          </div>
        </div>
      )}

      {releaseRequest && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm">
          <form
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="release-title"
            onSubmit={handleReleaseSubmit}
            className="bg-slate-900 border border-rose-500/40 rounded-[2rem] p-8 max-w-md w-full shadow-2xl"
            noValidate
          >
            <div className="w-14 h-14 rounded-2xl bg-rose-600 flex items-center justify-center text-2xl font-black mb-4">!</div>
            <h2 id="release-title" className="text-2xl font-black tracking-tight mb-1">
              {ui.releaseTitle} {releaseRequest.room.room_number}
            </h2>
            <p className="text-lg font-bold text-rose-300 mb-2">{ui.releaseQuestion}</p>
            <p className="text-sm text-slate-400 mb-4">{ui.releaseHint}</p>

            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 text-sm space-y-1 mb-5">
              {roomBooking && selectedRoomId === releaseRequest.room.id && roomBooking.guest_name && (
                <div className="text-slate-300">
                  {ui.occupiedBy}: <b className="text-white">{roomBooking.guest_name}</b>
                  {roomBooking.guest_phone ? ` · ${roomBooking.guest_phone}` : ''}
                </div>
              )}
              <div className="text-slate-300 flex items-center gap-2">
                {ui.newStatus}:
                <span className={`inline-block w-3 h-3 rounded-full ${STATUS_STYLES[releaseRequest.status].dot}`}></span>
                <b className="text-white">{ui.statusLabels[releaseRequest.status]}</b>
                {releaseRequest.status === 'yellow' && <span className="text-xs">({ui.availableUntil} {yellowUntil})</span>}
              </div>
            </div>

            <label htmlFor="release-password" className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest">
              {ui.adminPassword}
            </label>
            <input
              id="release-password"
              type="password"
              autoComplete="current-password"
              autoFocus
              value={releasePassword}
              onChange={(e) => {
                setReleasePassword(e.target.value);
                setReleaseError(null);
              }}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-rose-500"
            />

            {releaseError && (
              <div role="alert" className="mt-4 bg-rose-500/10 border border-rose-500/30 text-rose-400 px-4 py-3 rounded-xl text-sm font-bold">
                {releaseError}
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={closeRelease}
                disabled={releaseSubmitting}
                className="flex-1 py-3 rounded-xl font-bold text-slate-300 bg-slate-700 hover:bg-slate-600 disabled:opacity-50"
              >
                {ui.cancel}
              </button>
              <button
                type="submit"
                disabled={releaseSubmitting}
                className="flex-1 py-3 rounded-xl font-black text-white bg-rose-600 hover:bg-rose-500 disabled:bg-slate-700"
              >
                {releaseSubmitting ? ui.checking : ui.confirmRelease}
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] bg-emerald-600 text-white px-6 py-4 rounded-2xl shadow-2xl font-bold animate-fade-in-up">
          {toast}
        </div>
      )}

    </div>
  );
};
