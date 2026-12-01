import { Language } from '../i18n/config';

export type Category = 'standard' | 'business' | 'lux';

export interface LocalizedCategory {
  tagline: string;
  description: string;
  amenities: string[];
}

export interface RoomCategoryInfo {
  code: Category;
  totalRooms: number;
  pricePerNight: number;
  area: number;
  capacity: number;
  floors: string;
  photo: string;
  fallbackPhoto: string;
  gradient: string;
  i18n: Record<Language, LocalizedCategory>;
}

const base = import.meta.env.BASE_URL;

export const ROOM_CATEGORIES: RoomCategoryInfo[] = [
  {
    code: 'standard',
    totalRooms: 45,
    pricePerNight: 800000,
    area: 22,
    capacity: 2,
    floors: '1–3',
    photo: `${base}images/rooms/standard.jpg`,
    fallbackPhoto: `${base}images/rooms/standard.svg`,
    gradient: 'from-emerald-700 via-teal-800 to-slate-900',
    i18n: {
      ru: {
        tagline: 'Комфорт по разумной цене',
        description:
          'Светлый номер площадью 22 м² с двуспальной или двумя односпальными кроватями, ортопедическими матрасами и звукоизоляцией. Умное управление светом и климатом со смартфона, бесконтактный вход по цифровому ключу. Идеален для туристов и коротких поездок.',
        amenities: ['Бесплатный Wi-Fi 100 Мбит/с', 'Кондиционер и климат-контроль', 'Smart TV 43"', 'Душевая кабина', 'Рабочий стол', 'Сейф', 'Чайник, чай и кофе', 'Фен и косметические принадлежности']
      },
      en: {
        tagline: 'Comfort at a sensible price',
        description:
          'A bright 22 m² room with a double or two single beds, orthopedic mattresses and sound insulation. Smart lighting and climate control from your smartphone, contactless entry with a digital key. Ideal for tourists and short trips.',
        amenities: ['Free Wi-Fi 100 Mbps', 'Air conditioning and climate control', '43" Smart TV', 'Walk-in shower', 'Work desk', 'In-room safe', 'Kettle, tea and coffee', 'Hair dryer and toiletries']
      },
      uz: {
        tagline: 'Maqbul narxda qulaylik',
        description:
          'Ikki kishilik yoki ikkita bir kishilik karavot, ortopedik matraslar va shovqin izolyatsiyasiga ega 22 m² yorug\' xona. Yoritish va iqlimni smartfon orqali aqlli boshqarish, raqamli kalit bilan kontaktsiz kirish. Sayyohlar va qisqa safarlar uchun ideal.',
        amenities: ['Bepul Wi-Fi 100 Mbit/s', 'Konditsioner va iqlim nazorati', 'Smart TV 43"', 'Dush kabinasi', 'Ish stoli', 'Seyf', 'Choynak, choy va qahva', 'Fen va gigiyena vositalari']
      }
    }
  },
  {
    code: 'business',
    totalRooms: 10,
    pricePerNight: 1500000,
    area: 32,
    capacity: 2,
    floors: '4',
    photo: `${base}images/rooms/business.jpg`,
    fallbackPhoto: `${base}images/rooms/business.svg`,
    gradient: 'from-sky-700 via-indigo-800 to-slate-900',
    i18n: {
      ru: {
        tagline: 'Для деловых поездок',
        description:
          'Просторный номер 32 м² с полноценной рабочей зоной, эргономичным креслом и скоростным интернетом. Кровать king-size, панорамные окна на город, кофемашина и мини-бар. Доступ в бизнес-лаунж и экспресс-регистрация.',
        amenities: ['Wi-Fi 300 Мбит/с и Ethernet', 'Рабочая зона с эргономичным креслом', 'Кровать king-size', 'Smart TV 50"', 'Кофемашина', 'Мини-бар', 'Утюг и гладильная доска', 'Доступ в бизнес-лаунж']
      },
      en: {
        tagline: 'Built for business travel',
        description:
          'A spacious 32 m² room with a full work area, ergonomic chair and high-speed internet. King-size bed, panoramic city-view windows, coffee machine and minibar. Business lounge access and express check-in.',
        amenities: ['Wi-Fi 300 Mbps and Ethernet', 'Work area with ergonomic chair', 'King-size bed', '50" Smart TV', 'Coffee machine', 'Minibar', 'Iron and ironing board', 'Business lounge access']
      },
      uz: {
        tagline: 'Ish safarlari uchun',
        description:
          'To\'liq ish maydoni, ergonomik kreslo va tezkor internetga ega 32 m² keng xona. King-size karavot, shaharga qaragan panoramik derazalar, qahva mashinasi va mini-bar. Biznes-launjga kirish va tezkor ro\'yxatdan o\'tish.',
        amenities: ['Wi-Fi 300 Mbit/s va Ethernet', 'Ergonomik kresloli ish maydoni', 'King-size karavot', 'Smart TV 50"', 'Qahva mashinasi', 'Mini-bar', 'Dazmol va dazmol taxtasi', 'Biznes-launjga kirish']
      }
    }
  },
  {
    code: 'lux',
    totalRooms: 15,
    pricePerNight: 2500000,
    area: 55,
    capacity: 4,
    floors: '5',
    photo: `${base}images/rooms/lux.jpg`,
    fallbackPhoto: `${base}images/rooms/lux.svg`,
    gradient: 'from-amber-600 via-rose-800 to-slate-900',
    i18n: {
      ru: {
        tagline: 'Роскошь с панорамным видом',
        description:
          'Двухкомнатный люкс 55 м² на верхнем этаже: спальня с кроватью king-size и отдельная гостиная. Панорамный балкон с видом на Ташкент, ванная с джакузи, система «умный дом» с голосовым управлением. Персональный консьерж и поздний выезд.',
        amenities: ['Спальня и отдельная гостиная', 'Балкон с панорамным видом', 'Джакузи и тропический душ', 'Smart TV 65" и аудиосистема', 'Голосовое управление «умным домом»', 'Премиальный мини-бар', 'Халаты и тапочки', 'Персональный консьерж и поздний выезд']
      },
      en: {
        tagline: 'Luxury with a panoramic view',
        description:
          'A 55 m² two-room suite on the top floor: a bedroom with a king-size bed and a separate living room. Panoramic balcony overlooking Tashkent, bathroom with jacuzzi, voice-controlled smart home system. Personal concierge and late check-out.',
        amenities: ['Bedroom and separate living room', 'Panoramic balcony', 'Jacuzzi and rain shower', '65" Smart TV and sound system', 'Voice-controlled smart home', 'Premium minibar', 'Bathrobes and slippers', 'Personal concierge and late check-out']
      },
      uz: {
        tagline: 'Panoramik manzarali hashamat',
        description:
          'Yuqori qavatdagi 55 m² ikki xonali lyuks: king-size karavotli yotoqxona va alohida mehmonxona. Toshkentga qaragan panoramik balkon, jakuzili hammom, ovozli boshqariladigan «aqlli uy» tizimi. Shaxsiy konsyerj va kech chiqish.',
        amenities: ['Yotoqxona va alohida mehmonxona', 'Panoramik balkon', 'Jakuzi va tropik dush', 'Smart TV 65" va audiotizim', '«Aqlli uy»ni ovozli boshqarish', 'Premium mini-bar', 'Xalat va shippaklar', 'Shaxsiy konsyerj va kech chiqish']
      }
    }
  }
];

export const CATEGORY_LABELS: Record<Language, { area: string; guests: string; floor: string; amenities: string; showAll: string; showLess: string; photoMissing: string; sqm: string }> = {
  ru: { area: 'Площадь', guests: 'Гостей', floor: 'Этаж', amenities: 'Удобства', showAll: 'Все удобства', showLess: 'Свернуть', photoMissing: 'Фото скоро появится', sqm: 'м²' },
  en: { area: 'Area', guests: 'Guests', floor: 'Floor', amenities: 'Amenities', showAll: 'All amenities', showLess: 'Show less', photoMissing: 'Photo coming soon', sqm: 'm²' },
  uz: { area: 'Maydon', guests: 'Mehmonlar', floor: 'Qavat', amenities: 'Qulayliklar', showAll: 'Barcha qulayliklar', showLess: 'Yig\'ish', photoMissing: 'Rasm tez orada', sqm: 'm²' }
};
