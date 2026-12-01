import React, { useState } from 'react';
import { Language, translations } from '../i18n/config';
import { RoomCategoryInfo, CATEGORY_LABELS } from '../data/roomCategories';

interface RoomCategoryCardProps {
  info: RoomCategoryInfo;
  lang: Language;
  price: number;
  freeCount: number | null;
  perNightLabel: string;
  roomsTotalLabel: string;
  freeNowLabel: string;
  bookLabel: string;
  onBook: () => void;
}

type PhotoStage = 'primary' | 'fallback' | 'none';

const VISIBLE_AMENITIES = 4;

export const RoomCategoryCard: React.FC<RoomCategoryCardProps> = ({
  info,
  lang,
  price,
  freeCount,
  perNightLabel,
  roomsTotalLabel,
  freeNowLabel,
  bookLabel,
  onBook
}) => {
  const [photoStage, setPhotoStage] = useState<PhotoStage>('primary');
  const [expanded, setExpanded] = useState(false);

  const text = info.i18n[lang];
  const labels = CATEGORY_LABELS[lang];
  const title = translations[lang].categories[info.code];
  const amenities = expanded ? text.amenities : text.amenities.slice(0, VISIBLE_AMENITIES);

  const handlePhotoError = () => {
    setPhotoStage((stage) => (stage === 'primary' ? 'fallback' : 'none'));
  };

  return (
    <article className="bg-slate-800/60 border border-slate-700/80 rounded-3xl overflow-hidden backdrop-blur-md shadow-xl flex flex-col">
      <div className={`relative h-52 bg-gradient-to-br ${info.gradient}`}>
        {photoStage !== 'none' ? (
          <img
            src={photoStage === 'primary' ? info.photo : info.fallbackPhoto}
            alt={title}
            loading="lazy"
            onError={handlePhotoError}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-white/80">
            <span className="text-4xl font-black tracking-widest uppercase">{title}</span>
            <span className="text-xs mt-2">{labels.photoMissing}</span>
          </div>
        )}
        <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-slate-950/70 text-white text-xs font-bold backdrop-blur">
          {roomsTotalLabel}: {info.totalRooms}
        </div>
        {freeCount !== null && (
          <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-emerald-600/90 text-white text-xs font-bold">
            {freeNowLabel}: {freeCount}
          </div>
        )}
      </div>

      <div className="p-6 flex flex-col flex-1 gap-5">
        <div>
          <h3 className="text-2xl font-black text-white">{title}</h3>
          <p className="text-indigo-300 text-sm font-semibold">{text.tagline}</p>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-slate-900/70 rounded-xl py-2">
            <div className="text-[10px] uppercase text-slate-500 font-bold">{labels.area}</div>
            <div className="text-sm font-black text-white">{info.area} {labels.sqm}</div>
          </div>
          <div className="bg-slate-900/70 rounded-xl py-2">
            <div className="text-[10px] uppercase text-slate-500 font-bold">{labels.guests}</div>
            <div className="text-sm font-black text-white">{info.capacity}</div>
          </div>
          <div className="bg-slate-900/70 rounded-xl py-2">
            <div className="text-[10px] uppercase text-slate-500 font-bold">{labels.floor}</div>
            <div className="text-sm font-black text-white">{info.floors}</div>
          </div>
        </div>

        <p className="text-slate-300 text-sm leading-relaxed">{text.description}</p>

        <div>
          <h4 className="text-xs font-black uppercase text-slate-400 mb-2">{labels.amenities}</h4>
          <ul className="space-y-1.5">
            {amenities.map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-slate-300">
                <span className="text-emerald-400 font-black">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          {text.amenities.length > VISIBLE_AMENITIES && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="mt-2 text-xs font-bold text-indigo-400 hover:text-indigo-300"
            >
              {expanded ? labels.showLess : `${labels.showAll} (${text.amenities.length})`}
            </button>
          )}
        </div>

        <div className="mt-auto pt-4 border-t border-slate-700/60 flex items-end justify-between gap-4">
          <div>
            <div className="text-2xl font-black text-white">{Math.round(price).toLocaleString('ru-RU')}</div>
            <div className="text-xs text-slate-400 font-semibold">{perNightLabel}</div>
          </div>
          <button
            onClick={onBook}
            className="bg-indigo-600 hover:bg-indigo-500 px-6 py-3 rounded-2xl font-black text-white transition-all shadow-lg shadow-indigo-600/30"
          >
            {bookLabel}
          </button>
        </div>
      </div>
    </article>
  );
};
