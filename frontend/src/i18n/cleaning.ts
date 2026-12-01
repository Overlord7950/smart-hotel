import { useEffect, useState } from 'react';
import { Language } from './config';

export type CleaningStatus = 'pending' | 'accepted' | 'in_progress' | 'done' | 'cancelled';

export interface CleaningRequest {
  id: number;
  room_id: number;
  booking_id: number | null;
  source: 'guest' | 'reception';
  status: CleaningStatus;
  note: string | null;
  scheduled_date: string;
  scheduled_time: string;
  created_at?: string;
  updated_at?: string;
  room_number: string;
  floor?: number;
  room_status?: string;
  guest_name?: string | null;
  guest_phone?: string | null;
}

export const CLEANING_TIME_SLOTS: string[] = ['09:00', '10:00', '11:00', '12:00', '14:00', '16:00', '18:00', '20:00'];

export const CLEANING_STATUS_STYLES: Record<CleaningStatus, string> = {
  pending: 'bg-yellow-400 text-slate-900',
  accepted: 'bg-sky-500 text-white',
  in_progress: 'bg-orange-500 text-white',
  done: 'bg-emerald-600 text-white',
  cancelled: 'bg-slate-600 text-white'
};

export const CLEANING_TEXT = {
  ru: {
    guestTitle: 'Уборка номера',
    guestHint: 'Выберите удобное время — горничная придёт в указанный час.',
    notCheckedIn: 'Запрос уборки станет доступен после заселения.',
    room: 'Номер',
    date: 'Дата уборки',
    time: 'Время уборки',
    note: 'Пожелания (необязательно)',
    notePlaceholder: 'Например: заменить полотенца',
    request: 'Запросить уборку',
    reschedule: 'Изменить время уборки',
    sending: 'Отправка...',
    sent: 'Запрос уборки отправлен на ресепшн',
    updated: 'Время уборки изменено',
    cancel: 'Отменить',
    cancelled: 'Запрос уборки отменён',
    myRequests: 'Мои запросы уборки',
    none: 'Запросов пока нет',
    networkError: 'Ошибка сети: сервер недоступен',
    errorGeneric: 'Не удалось отправить запрос',
    feedTitle: 'Запросы уборки',
    feedEmpty: 'Новых запросов нет',
    active: 'Активные',
    all: 'Все',
    guest: 'Гость',
    fromGuest: 'от гостя',
    fromReception: 'ресепшн',
    accept: 'Принять',
    start: 'Начать',
    finish: 'Готово',
    newRequest: 'Новый запрос уборки',
    rescheduledByGuest: 'Гость изменил время уборки',
    roomCleaning: 'Уборка номера',
    currentSchedule: 'Назначено',
    noSchedule: 'Уборка не назначена',
    setOrange: 'Перевести номер в статус «Уборка»',
    occupiedNoOrange: 'Номер занят гостем — уборка назначается без смены статуса',
    save: 'Сохранить время уборки',
    saved: 'Время уборки сохранено',
    statusChanged: 'Статус уборки обновлён',
    slotPast: 'прошло',
    noSlotsToday: 'На сегодня свободных слотов нет — выберите другую дату',
    statuses: {
      pending: 'Ожидает',
      accepted: 'Принят',
      in_progress: 'В работе',
      done: 'Выполнено',
      cancelled: 'Отменён'
    } as Record<CleaningStatus, string>
  },
  en: {
    guestTitle: 'Room cleaning',
    guestHint: 'Choose a convenient time — housekeeping will come at that hour.',
    notCheckedIn: 'Cleaning requests become available after check-in.',
    room: 'Room',
    date: 'Cleaning date',
    time: 'Cleaning time',
    note: 'Wishes (optional)',
    notePlaceholder: 'E.g. replace towels',
    request: 'Request cleaning',
    reschedule: 'Change cleaning time',
    sending: 'Sending...',
    sent: 'Cleaning request sent to reception',
    updated: 'Cleaning time changed',
    cancel: 'Cancel',
    cancelled: 'Cleaning request cancelled',
    myRequests: 'My cleaning requests',
    none: 'No requests yet',
    networkError: 'Network error: server unavailable',
    errorGeneric: 'Failed to send the request',
    feedTitle: 'Cleaning requests',
    feedEmpty: 'No new requests',
    active: 'Active',
    all: 'All',
    guest: 'Guest',
    fromGuest: 'from guest',
    fromReception: 'reception',
    accept: 'Accept',
    start: 'Start',
    finish: 'Done',
    newRequest: 'New cleaning request',
    rescheduledByGuest: 'Guest changed the cleaning time',
    roomCleaning: 'Room cleaning',
    currentSchedule: 'Scheduled',
    noSchedule: 'No cleaning scheduled',
    setOrange: 'Set room status to "Cleaning"',
    occupiedNoOrange: 'The room is occupied — cleaning is scheduled without changing the status',
    save: 'Save cleaning time',
    saved: 'Cleaning time saved',
    statusChanged: 'Cleaning status updated',
    slotPast: 'passed',
    noSlotsToday: 'No free slots left today — choose another date',
    statuses: {
      pending: 'Pending',
      accepted: 'Accepted',
      in_progress: 'In progress',
      done: 'Done',
      cancelled: 'Cancelled'
    } as Record<CleaningStatus, string>
  },
  uz: {
    guestTitle: 'Xonani tozalash',
    guestHint: 'Qulay vaqtni tanlang — xizmatchi belgilangan soatda keladi.',
    notCheckedIn: 'Tozalash so\'rovi joylashgandan keyin mavjud bo\'ladi.',
    room: 'Xona',
    date: 'Tozalash sanasi',
    time: 'Tozalash vaqti',
    note: 'Istaklar (ixtiyoriy)',
    notePlaceholder: 'Masalan: sochiqlarni almashtirish',
    request: 'Tozalashni so\'rash',
    reschedule: 'Tozalash vaqtini o\'zgartirish',
    sending: 'Yuborilmoqda...',
    sent: 'Tozalash so\'rovi qabulxonaga yuborildi',
    updated: 'Tozalash vaqti o\'zgartirildi',
    cancel: 'Bekor qilish',
    cancelled: 'Tozalash so\'rovi bekor qilindi',
    myRequests: 'Mening tozalash so\'rovlarim',
    none: 'Hozircha so\'rovlar yo\'q',
    networkError: 'Tarmoq xatosi: server mavjud emas',
    errorGeneric: 'So\'rovni yuborib bo\'lmadi',
    feedTitle: 'Tozalash so\'rovlari',
    feedEmpty: 'Yangi so\'rovlar yo\'q',
    active: 'Faol',
    all: 'Hammasi',
    guest: 'Mehmon',
    fromGuest: 'mehmondan',
    fromReception: 'qabulxona',
    accept: 'Qabul qilish',
    start: 'Boshlash',
    finish: 'Bajarildi',
    newRequest: 'Yangi tozalash so\'rovi',
    rescheduledByGuest: 'Mehmon tozalash vaqtini o\'zgartirdi',
    roomCleaning: 'Xonani tozalash',
    currentSchedule: 'Belgilangan',
    noSchedule: 'Tozalash belgilanmagan',
    setOrange: 'Xona statusini «Tozalash» ga o\'tkazish',
    occupiedNoOrange: 'Xona band — tozalash statusni o\'zgartirmasdan belgilanadi',
    save: 'Tozalash vaqtini saqlash',
    saved: 'Tozalash vaqti saqlandi',
    statusChanged: 'Tozalash holati yangilandi',
    slotPast: 'o\'tgan',
    noSlotsToday: 'Bugun bo\'sh vaqt qolmadi — boshqa sanani tanlang',
    statuses: {
      pending: 'Kutilmoqda',
      accepted: 'Qabul qilingan',
      in_progress: 'Bajarilmoqda',
      done: 'Bajarildi',
      cancelled: 'Bekor qilingan'
    } as Record<CleaningStatus, string>
  }
} satisfies Record<Language, unknown>;

export function cleaningError(result: any, lang: Language, fallback: string): string {
  return result?.error?.[`message_${lang}`] || result?.error?.message_en || fallback;
}

export function useClockTick(intervalMs = 30000): number {
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setTick(Date.now()), intervalMs);
    const onVisible = () => {
      if (document.visibilityState === 'visible') setTick(Date.now());
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [intervalMs]);
  return tick;
}

export function currentTimeString(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function isSlotPast(date: string, slot: string, today: string): boolean {
  return date < today || (date === today && slot <= currentTimeString());
}

export function hasFreeSlot(date: string, today: string): boolean {
  return CLEANING_TIME_SLOTS.some((slot) => !isSlotPast(date, slot, today));
}

export function firstFreeSlot(date: string, today: string): string {
  return CLEANING_TIME_SLOTS.find((slot) => !isSlotPast(date, slot, today)) || CLEANING_TIME_SLOTS[0];
}

export function defaultCleaningDate(today: string, tomorrow: string, maxDate?: string): string {
  if (hasFreeSlot(today, today)) return today;
  if (maxDate && tomorrow > maxDate) return today;
  return tomorrow;
}

export function slotOptions(extra?: string | null): string[] {
  if (!extra || CLEANING_TIME_SLOTS.includes(extra)) return CLEANING_TIME_SLOTS;
  return [...CLEANING_TIME_SLOTS, extra].sort();
}
