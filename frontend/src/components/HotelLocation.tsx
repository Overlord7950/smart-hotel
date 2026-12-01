import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Language } from '../i18n/config';

export const HOTEL_LOCATION = {
  lat: 41.3152,
  lng: 69.2478,
  zoom: 16
};

const TEXT = {
  ru: {
    title: 'Как добраться до отеля',
    subtitle: 'Smart Hotel находится в деловом квартале Tashkent City — в самом центре Ташкента. Удобно добираться на метро, такси и личном автомобиле.',
    address: 'Адрес',
    addressValue: 'г. Ташкент, Шайхантахурский район, комплекс Tashkent City (ул. Фуркат / просп. Навои)',
    landmarks: 'Ориентиры',
    landmarkItems: [
      '🌳 Tashkent City Park — рядом с отелем',
      '🛍️ Tashkent City Mall — в шаговой доступности',
      '🛣️ Улицы Навои, Фуркат, Заргарлик и Алмазар',
      '🚇 Метро «Алишер Навои» и «Пахтакор» — несколько минут пешком'
    ],
    schedule: 'Время заезда и выезда',
    checkIn: 'Заезд',
    checkOut: 'Выезд',
    checkInFrom: 'с 14:00',
    checkOutUntil: 'до 12:00',
    contacts: 'Контакты',
    route: 'Построить маршрут',
    googleMaps: 'Google Maps',
    yandexMaps: 'Яндекс Карты',
    twoGis: '2GIS',
    copy: 'Скопировать адрес',
    copied: 'Адрес скопирован',
    openOsm: 'Открыть карту в OpenStreetMap',
    mapHint: 'Нажмите на карту, чтобы масштабировать колёсиком мыши',
    popup: 'Tashkent City · заезд с 14:00, выезд до 12:00',
    mapLabel: 'Карта расположения отеля'
  },
  en: {
    title: 'How to get to the hotel',
    subtitle: 'Smart Hotel is located in the Tashkent City business district, right in the heart of Tashkent. Easy to reach by metro, taxi or car.',
    address: 'Address',
    addressValue: 'Tashkent City complex (Furqat St / Navoiy Ave), Shaykhantakhur district, Tashkent',
    landmarks: 'Landmarks',
    landmarkItems: [
      '🌳 Tashkent City Park — next to the hotel',
      '🛍️ Tashkent City Mall — within walking distance',
      '🛣️ Navoiy, Furqat, Zargarlik and Olmazor streets',
      '🚇 Alisher Navoiy and Paxtakor metro stations — a few minutes’ walk'
    ],
    schedule: 'Check-in and check-out',
    checkIn: 'Check-in',
    checkOut: 'Check-out',
    checkInFrom: 'from 14:00',
    checkOutUntil: 'until 12:00',
    contacts: 'Contacts',
    route: 'Get directions',
    googleMaps: 'Google Maps',
    yandexMaps: 'Yandex Maps',
    twoGis: '2GIS',
    copy: 'Copy address',
    copied: 'Address copied',
    openOsm: 'Open map in OpenStreetMap',
    mapHint: 'Click the map to enable mouse-wheel zoom',
    popup: 'Tashkent City · check-in from 14:00, check-out until 12:00',
    mapLabel: 'Hotel location map'
  },
  uz: {
    title: 'Mehmonxonaga qanday yetib borish mumkin',
    subtitle: 'Smart Hotel Tashkent City biznes kvartalida — Toshkentning qoq markazida joylashgan. Metro, taksi yoki shaxsiy avtomobilda yetib borish qulay.',
    address: 'Manzil',
    addressValue: 'Toshkent sh., Shayxontohur tumani, Tashkent City majmuasi (Furqat ko\'chasi / Navoiy shoh ko\'chasi)',
    landmarks: 'Mo\'ljallar',
    landmarkItems: [
      '🌳 Tashkent City Park — mehmonxona yonida',
      '🛍️ Tashkent City Mall — piyoda yetib boriladigan masofada',
      '🛣️ Navoiy, Furqat, Zargarlik va Olmazor ko\'chalari',
      '🚇 «Alisher Navoiy» va «Paxtakor» metro bekatlari — bir necha daqiqa piyoda'
    ],
    schedule: 'Kirish va chiqish vaqti',
    checkIn: 'Kirish',
    checkOut: 'Chiqish',
    checkInFrom: '14:00 dan',
    checkOutUntil: '12:00 gacha',
    contacts: 'Aloqa',
    route: 'Yo\'nalish qurish',
    googleMaps: 'Google Maps',
    yandexMaps: 'Yandex Xaritalar',
    twoGis: '2GIS',
    copy: 'Manzilni nusxalash',
    copied: 'Manzil nusxalandi',
    openOsm: 'Xaritani OpenStreetMap da ochish',
    mapHint: 'Sichqoncha g\'ildiragi bilan kattalashtirish uchun xaritani bosing',
    popup: 'Tashkent City · kirish 14:00 dan, chiqish 12:00 gacha',
    mapLabel: 'Mehmonxona joylashuvi xaritasi'
  }
};

const { lat, lng } = HOTEL_LOCATION;

const ROUTE_LINKS = {
  google: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
  yandex: `https://yandex.uz/maps/?rtext=~${lat}%2C${lng}&rtt=auto`,
  twoGis: `https://2gis.uz/tashkent/directions/points/%7C${lng}%2C${lat}`,
  osm: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${HOTEL_LOCATION.zoom}/${lat}/${lng}`
};

const markerIcon = L.divIcon({
  className: '',
  html: '<div style="width:44px;height:44px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:#4f46e5;border:3px solid #fff;box-shadow:0 6px 18px rgba(79,70,229,.55);display:flex;align-items:center;justify-content:center"><span style="transform:rotate(45deg);color:#fff;font:900 13px/1 system-ui,sans-serif">SH</span></div>',
  iconSize: [44, 44],
  iconAnchor: [22, 44],
  popupAnchor: [0, -44]
});

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] as string);

interface HotelLocationProps {
  lang: Language;
}

export const HotelLocation: React.FC<HotelLocationProps> = ({ lang }) => {
  const t = TEXT[lang];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: HOTEL_LOCATION.zoom,
      scrollWheelZoom: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
    }).addTo(map);

    markerRef.current = L.marker([lat, lng], { icon: markerIcon, keyboard: true, title: 'Smart Hotel' }).addTo(map);

    map.on('click', () => map.scrollWheelZoom.enable());
    map.on('mouseout', () => map.scrollWheelZoom.disable());

    mapRef.current = map;
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 200);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;
    marker.bindPopup(
      `<div style="font:600 13px/1.4 system-ui,sans-serif;color:#0f172a"><b style="font-size:14px">Smart Hotel</b><br>${escapeHtml(t.addressValue)}<br><span style="color:#4f46e5">${escapeHtml(t.popup)}</span></div>`
    );
    marker.openPopup();
  }, [t]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(t.addressValue);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const routeButton = (href: string, label: string, color: string) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex-1 min-w-[8rem] text-center px-4 py-3 rounded-xl font-black text-sm text-white transition-all ${color}`}
    >
      {label}
    </a>
  );

  return (
    <section id="location" aria-labelledby="location-title" className="bg-slate-800/40 border border-slate-700/60 rounded-3xl overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-5">
        <div className="lg:col-span-2 p-8 space-y-6">
          <div>
            <h2 id="location-title" className="text-2xl font-black text-white">
              📍 {t.title}
            </h2>
            <p className="text-slate-400 text-sm mt-2">{t.subtitle}</p>
          </div>

          <div>
            <h3 className="text-[10px] font-black uppercase text-slate-400 mb-1">{t.address}</h3>
            <p className="text-white font-bold">{t.addressValue}</p>
            <button type="button" onClick={handleCopy} className="mt-1 text-xs font-bold text-indigo-400 hover:text-indigo-300">
              {copied ? `✓ ${t.copied}` : t.copy}
            </button>
          </div>

          <div>
            <h3 className="text-[10px] font-black uppercase text-slate-400 mb-2">{t.landmarks}</h3>
            <ul className="space-y-1.5">
              {t.landmarkItems.map((item) => (
                <li key={item} className="text-sm text-slate-300">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[10px] font-black uppercase text-slate-400 mb-2">{t.schedule}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-emerald-600/15 border border-emerald-500/30 rounded-xl p-3">
                <div className="text-[10px] font-black uppercase text-emerald-300">{t.checkIn}</div>
                <div className="text-xl font-black text-white">{t.checkInFrom}</div>
              </div>
              <div className="bg-rose-600/15 border border-rose-500/30 rounded-xl p-3">
                <div className="text-[10px] font-black uppercase text-rose-300">{t.checkOut}</div>
                <div className="text-xl font-black text-white">{t.checkOutUntil}</div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-[10px] font-black uppercase text-slate-400 mb-1">{t.contacts}</h3>
            <p className="text-sm text-slate-300">
              <a href="tel:+998712000000" className="hover:text-white">+998 71 200 00 00</a>
              {' · '}
              <a href="mailto:booking@smarthotel.uz" className="hover:text-white">booking@smarthotel.uz</a>
            </p>
          </div>

          <div>
            <h3 className="text-[10px] font-black uppercase text-slate-400 mb-2">{t.route}</h3>
            <div className="flex flex-wrap gap-2">
              {routeButton(ROUTE_LINKS.twoGis, t.twoGis, 'bg-emerald-600 hover:bg-emerald-500')}
              {routeButton(ROUTE_LINKS.yandex, t.yandexMaps, 'bg-rose-600 hover:bg-rose-500')}
              {routeButton(ROUTE_LINKS.google, t.googleMaps, 'bg-sky-600 hover:bg-sky-500')}
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 relative isolate min-h-[22rem] lg:min-h-full">
          <div ref={containerRef} role="region" aria-label={t.mapLabel} className="absolute inset-0 bg-slate-900" />
          <div className="absolute bottom-3 left-3 z-[500] flex flex-wrap gap-2 pointer-events-none">
            <span className="px-3 py-1.5 rounded-lg bg-slate-950/80 text-slate-300 text-[11px] font-semibold">{t.mapHint}</span>
            <a
              href={ROUTE_LINKS.osm}
              target="_blank"
              rel="noopener noreferrer"
              className="pointer-events-auto px-3 py-1.5 rounded-lg bg-slate-950/80 text-indigo-300 hover:text-white text-[11px] font-bold"
            >
              {t.openOsm}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
