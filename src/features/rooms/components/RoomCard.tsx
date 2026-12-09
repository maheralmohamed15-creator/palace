import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { getRoomCoverImage, type Room } from '@/src/features/rooms/rooms.schema';
import { useLang } from '@/src/shared/hooks/useLang';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { formatNumberLatin, formatUsdPrice } from '@/src/shared/lib/format';
import { HotelImage } from '@/src/shared/components/HotelImage';
import { CornerBrackets, formatEditorialIndex } from '@/src/shared/components/EditorialMotion';
import suiteFallbackImg from '@/src/assets/images/palace_suite_fallback_1796855802867.jpg';

interface RoomCardProps {
  room: Room;
  variant?: 'default' | 'featured';
  index?: number;
}

export const RoomCard = React.memo(function RoomCard({
  room,
  variant = 'default',
  index,
}: RoomCardProps) {
  const { t } = useTranslation(['common', 'site']);
  const lang = useLang();
  const localize = useLocalized();

  const name = localize(room.name);
  const description = localize(room.description);
  const cover = getRoomCoverImage(room);
  const beds = localize(room.beds);
  const indexLabel = typeof index === 'number' ? formatEditorialIndex(index) : null;

  const renderMedia = (sizes: string, defaultWidth: number) =>
    cover ? (
      <HotelImage
        image={cover}
        alt={name}
        defaultWidth={defaultWidth}
        sizes={sizes}
        fallbackLabel={name}
        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-106"
      />
    ) : (
      <img
        src={suiteFallbackImg}
        alt={name}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-106"
      />
    );

  if (variant === 'featured') {
    return (
      <article
        data-testid={`room-card-${room.slug}`}
        className="group relative grid grid-cols-1 lg:grid-cols-12 items-stretch bg-[#151515] border border-white/10 hover:border-[#C9A24B]/45 transition-all duration-300 overflow-hidden"
      >
        <CornerBrackets />

        <Link
          to={`/${lang}/rooms/${room.slug}`}
          className="lg:col-span-7 block relative aspect-[16/10] lg:aspect-auto lg:min-h-[430px] overflow-hidden bg-[#1D1B18]"
        >
          {renderMedia('(max-width: 1024px) 100vw, 60vw', 1200)}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B]/60 via-transparent to-transparent opacity-75 group-hover:opacity-45 transition-opacity duration-500"
          />
        </Link>

        <div className="lg:col-span-5 p-7 sm:p-10 flex flex-col justify-between gap-8 border-t lg:border-t-0 lg:border-s border-white/10">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4 text-xs text-[#A8A39A]">
              {indexLabel ? (
                <span className="tracking-[0.22em] text-[#C9A24B] tabular-nums">{indexLabel}</span>
              ) : (
                <span className="w-8 h-px bg-[#C9A24B]" aria-hidden="true" />
              )}
              {room.featured ? (
                <span className="tracking-[0.14em] text-[#C9A24B]">{t('common:featured')}</span>
              ) : null}
            </div>

            <h3 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F1E6] leading-[1.18] text-balance">
              <Link
                to={`/${lang}/rooms/${room.slug}`}
                className="hover:text-[#C9A24B] transition-colors duration-200"
              >
                {name}
              </Link>
            </h3>

            {description ? (
              <p className="text-sm text-[#A8A39A] leading-relaxed line-clamp-3">{description}</p>
            ) : null}

            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#D5CFC2] tabular-nums">
              <span>
                {formatNumberLatin(room.adults)} {t('common:adults')}
                {room.children > 0
                  ? ` · ${formatNumberLatin(room.children)} ${t('common:children')}`
                  : ''}
              </span>
              <span className="text-[#C9A24B]" aria-hidden="true">
                ·
              </span>
              <span>
                {formatNumberLatin(room.areaM2)} {t('common:sqm')}
              </span>
              {beds ? (
                <>
                  <span className="text-[#C9A24B]" aria-hidden="true">
                    ·
                  </span>
                  <span className="truncate max-w-[200px]">{beds}</span>
                </>
              ) : null}
            </div>
          </div>

          <div className="pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div
              className="font-display text-2xl font-bold text-[#C9A24B] tabular-nums"
              data-testid="room-price"
            >
              {room.hidePrice ? (
                <span className="text-lg">{t('common:priceOnInquiry')}</span>
              ) : (
                <span>
                  {formatUsdPrice(room.priceUsd, lang)}{' '}
                  <span className="font-sans text-xs font-normal text-[#A8A39A]">
                    / {t('common:perNight')}
                  </span>
                </span>
              )}
            </div>

            <Link
              to={`/${lang}/rooms/${room.slug}`}
              className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[#F5F1E6] group-hover:text-[#C9A24B] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t('site:rooms.viewDetails')}</span>
              <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-300 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      data-testid={`room-card-${room.slug}`}
      className="group relative bg-[#151515] border border-white/10 hover:border-[#C9A24B]/45 hover:-translate-y-1 transition-all duration-300 flex flex-col h-full"
    >
      <CornerBrackets />

      <Link
        to={`/${lang}/rooms/${room.slug}`}
        className="block relative aspect-[4/3] overflow-hidden bg-[#1D1B18]"
      >
        {renderMedia('(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw', 800)}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B]/55 via-transparent to-transparent opacity-65 group-hover:opacity-35 transition-opacity duration-500"
        />
      </Link>

      <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
        <div className="space-y-3.5">
          {indexLabel ? (
            <div className="flex items-center justify-between text-[11px] tracking-[0.2em] text-[#A8A39A] tabular-nums">
              <span className="text-[#C9A24B]">{indexLabel}</span>
              {room.featured ? <span>{t('common:featured')}</span> : null}
            </div>
          ) : null}

          <h3 className="font-display text-2xl font-bold text-[#F5F1E6] leading-snug text-balance">
            <Link
              to={`/${lang}/rooms/${room.slug}`}
              className="hover:text-[#C9A24B] transition-colors duration-200"
            >
              {name}
            </Link>
          </h3>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A8A39A] tabular-nums">
            <span>
              {formatNumberLatin(room.adults)} {t('common:adults')}
              {room.children > 0
                ? ` · ${formatNumberLatin(room.children)} ${t('common:children')}`
                : ''}
            </span>
            <span className="text-[#C9A24B]/70" aria-hidden="true">
              ·
            </span>
            <span>
              {formatNumberLatin(room.areaM2)} {t('common:sqm')}
            </span>
            {beds ? (
              <>
                <span className="text-[#C9A24B]/70" aria-hidden="true">
                  ·
                </span>
                <span className="truncate max-w-[180px]">{beds}</span>
              </>
            ) : null}
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
          <div className="text-sm font-semibold text-[#C9A24B] tabular-nums" data-testid="room-price">
            {room.hidePrice ? (
              <span>{t('common:priceOnInquiry')}</span>
            ) : (
              <span>
                {formatUsdPrice(room.priceUsd, lang)}{' '}
                <span className="text-xs font-normal text-[#A8A39A]">
                  / {t('common:perNight')}
                </span>
              </span>
            )}
          </div>

          <Link
            to={`/${lang}/rooms/${room.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5F1E6] group-hover:text-[#C9A24B] transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t('site:rooms.viewDetails')}</span>
            <ArrowLeft className="w-3.5 h-3.5 ltr:rotate-180 transition-transform duration-300 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </article>
  );
});
