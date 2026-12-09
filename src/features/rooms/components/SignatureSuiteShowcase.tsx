import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize2, Users, BedDouble } from 'lucide-react';
import { getRoomCoverImage, type Room } from '@/src/features/rooms/rooms.schema';
import { WhatsAppButton } from '@/src/features/booking/components/WhatsAppButton';
import { HotelImage } from '@/src/shared/components/HotelImage';
import {
  CornerBrackets,
  EDITORIAL_EASE,
  formatEditorialIndex,
} from '@/src/shared/components/EditorialMotion';
import { useLang } from '@/src/shared/hooks/useLang';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { formatNumberLatin, formatUsdPrice } from '@/src/shared/lib/format';
import { cn } from '@/src/shared/lib/cn';
import suiteFallbackImg from '@/src/assets/images/palace_suite_fallback_1796855802867.jpg';

interface SignatureSuiteShowcaseProps {
  rooms: Room[];
}

/**
 * Interactive 5-Star Signature Suite Showcase with animated photographic crossfade,
 * suite selector rail, specs, and direct WhatsApp reservation CTA.
 */
export function SignatureSuiteShowcase({ rooms }: SignatureSuiteShowcaseProps) {
  const { t } = useTranslation(['common', 'site']);
  const lang = useLang();
  const localize = useLocalized();
  const prefersReduced = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);

  if (rooms.length === 0) return null;

  const safeIdx = activeIdx < rooms.length ? activeIdx : 0;
  const activeRoom = rooms[safeIdx];
  const name = localize(activeRoom.name);
  const description = localize(activeRoom.description);
  const beds = localize(activeRoom.beds);
  const cover = getRoomCoverImage(activeRoom);

  const handlePrev = () => setActiveIdx((prev) => (prev - 1 + rooms.length) % rooms.length);
  const handleNext = () => setActiveIdx((prev) => (prev + 1) % rooms.length);

  return (
    <div className="space-y-6">
      <div className="group relative grid grid-cols-1 lg:grid-cols-12 items-stretch bg-[#151515] border border-white/10 hover:border-[#C9A24B]/40 transition-colors duration-300 overflow-hidden">
        <CornerBrackets />

        {/* Animated Photographic Stage */}
        <div className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:min-h-[480px] overflow-hidden bg-[#1D1B18]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeRoom.id}
              initial={prefersReduced ? false : { opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReduced ? undefined : { opacity: 0, scale: 0.99 }}
              transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
              className="absolute inset-0"
            >
              <Link to={`/${lang}/rooms/${activeRoom.slug}`} className="block w-full h-full">
                {cover ? (
                  <HotelImage
                    image={cover}
                    alt={name}
                    defaultWidth={1400}
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-104"
                  />
                ) : (
                  <img
                    src={suiteFallbackImg}
                    alt={name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-104"
                  />
                )}
              </Link>
            </motion.div>
          </AnimatePresence>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0B]/70 via-transparent to-[#0B0B0B]/20"
          />

          {/* Overlay Controls for Multiple Suites */}
          {rooms.length > 1 ? (
            <div className="absolute bottom-5 inset-x-5 z-10 flex items-center justify-between gap-4">
              <span className="text-xs tracking-[0.24em] text-[#F5F1E6] tabular-nums bg-[#0B0B0B]/75 backdrop-blur-sm border border-white/15 px-3.5 py-2">
                {formatEditorialIndex(safeIdx)} / {formatEditorialIndex(rooms.length - 1)}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label={t('site:home.prevSuite')}
                  className="p-2.5 bg-[#0B0B0B]/80 backdrop-blur-sm border border-white/15 text-[#F5F1E6] hover:bg-[#C9A24B] hover:text-[#0B0B0B] hover:border-[#C9A24B] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 ltr:rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label={t('site:home.nextSuite')}
                  className="p-2.5 bg-[#0B0B0B]/80 backdrop-blur-sm border border-white/15 text-[#F5F1E6] hover:bg-[#C9A24B] hover:text-[#0B0B0B] hover:border-[#C9A24B] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 ltr:rotate-180" />
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {/* Animated Editorial Details Panel */}
        <div className="lg:col-span-5 p-7 sm:p-10 lg:p-11 flex flex-col justify-between gap-8 border-t lg:border-t-0 lg:border-s border-white/10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeRoom.id}
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between gap-4 text-xs">
                <span className="tracking-[0.22em] text-[#C9A24B]">
                  {t('site:home.signatureCollection')}
                </span>
                <span className="tracking-[0.2em] text-[#A8A39A] tabular-nums">
                  {formatEditorialIndex(safeIdx)}
                </span>
              </div>

              <h3 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F1E6] leading-[1.15] text-balance">
                <Link
                  to={`/${lang}/rooms/${activeRoom.slug}`}
                  className="hover:text-[#C9A24B] transition-colors"
                >
                  {name}
                </Link>
              </h3>

              {description ? (
                <p className="text-sm text-[#A8A39A] leading-relaxed line-clamp-3">{description}</p>
              ) : null}

              {/* Architectural Specs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-5 border-y border-white/10 text-xs">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[#A8A39A]">
                    <Users className="w-3.5 h-3.5 text-[#C9A24B]" />
                    <span>{t('site:rooms.capacity')}</span>
                  </span>
                  <p className="font-medium text-[#F5F1E6] tabular-nums">
                    {formatNumberLatin(activeRoom.adults)} {t('common:adults')}
                    {activeRoom.children > 0
                      ? ` · ${formatNumberLatin(activeRoom.children)} ${t('common:children')}`
                      : ''}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[#A8A39A]">
                    <Maximize2 className="w-3.5 h-3.5 text-[#C9A24B]" />
                    <span>{t('site:rooms.area')}</span>
                  </span>
                  <p className="font-medium text-[#F5F1E6] tabular-nums">
                    {formatNumberLatin(activeRoom.areaM2)} {t('common:sqm')}
                  </p>
                </div>

                {beds ? (
                  <div className="space-y-1 col-span-2 sm:col-span-1">
                    <span className="inline-flex items-center gap-1.5 text-[#A8A39A]">
                      <BedDouble className="w-3.5 h-3.5 text-[#C9A24B]" />
                      <span>{t('site:rooms.beds')}</span>
                    </span>
                    <p className="font-medium text-[#F5F1E6] truncate">{beds}</p>
                  </div>
                ) : null}
              </div>

              <div className="flex items-baseline justify-between gap-4">
                <div
                  className="font-display text-3xl font-bold text-[#C9A24B] tabular-nums"
                  data-testid="room-price"
                >
                  {activeRoom.hidePrice ? (
                    <span className="text-xl">{t('common:priceOnInquiry')}</span>
                  ) : (
                    <span>
                      {formatUsdPrice(activeRoom.priceUsd, lang)}{' '}
                      <span className="font-sans text-xs font-normal text-[#A8A39A]">
                        / {t('common:perNight')}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <WhatsAppButton
              label={t('site:nav.bookNow')}
              roomId={activeRoom.id}
              roomName={name}
              className="flex-1 sm:flex-initial"
            />
            <Link
              to={`/${lang}/rooms/${activeRoom.slug}`}
              className="group/link inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold tracking-wide border border-white/20 text-[#F5F1E6] hover:border-[#C9A24B] hover:text-[#C9A24B] transition-colors whitespace-nowrap"
            >
              <span>{t('site:home.exploreSuite')}</span>
              <ArrowLeft className="w-3.5 h-3.5 ltr:rotate-180 transition-transform duration-200 group-hover/link:-translate-x-1 ltr:group-hover/link:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>

      {/* Interactive Suite Selector Rail */}
      {rooms.length > 1 ? (
        <div
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5"
          role="tablist"
          aria-label={t('site:home.featuredRoomsTitle')}
        >
          {rooms.map((room, idx) => {
            const isSelected = idx === safeIdx;
            return (
              <button
                key={room.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveIdx(idx)}
                className={cn(
                  'relative text-start px-4 py-3 border transition-colors duration-200 cursor-pointer overflow-hidden',
                  isSelected
                    ? 'bg-[#1D1B18] border-[#C9A24B]/60 text-[#F5F1E6]'
                    : 'bg-[#151515] border-white/10 text-[#A8A39A] hover:border-white/25 hover:text-[#F5F1E6]',
                )}
              >
                <span className="block text-[10px] tracking-[0.22em] text-[#C9A24B] tabular-nums mb-1">
                  {formatEditorialIndex(idx)}
                </span>
                <span className="block text-xs font-medium truncate">{localize(room.name)}</span>
                {isSelected ? (
                  <motion.span
                    layoutId="suite-active-bar"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#C9A24B]"
                    transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
