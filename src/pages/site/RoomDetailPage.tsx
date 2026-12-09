import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check, Maximize2, Users, BedDouble, Expand, Clock } from 'lucide-react';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import { getPublicRoomBySlug } from '@/src/features/rooms/rooms.public.repository';
import { getRoomCoverImage } from '@/src/features/rooms/rooms.schema';
import { WhatsAppButton } from '@/src/features/booking/components/WhatsAppButton';
import { HotelImage } from '@/src/shared/components/HotelImage';
import { Lightbox } from '@/src/shared/components/Lightbox';
import { QueryState } from '@/src/shared/components/QueryState';
import { SeoHead } from '@/src/shared/components/SeoHead';
import {
  CornerBrackets,
  EDITORIAL_EASE,
  EditorialReveal,
  HairlineRule,
  MaskedHeadlineReveal,
} from '@/src/shared/components/EditorialMotion';
import { useLang } from '@/src/shared/hooks/useLang';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { formatNumberLatin, formatUsdPrice } from '@/src/shared/lib/format';
import { cn } from '@/src/shared/lib/cn';
import suiteFallbackImg from '@/src/assets/images/palace_suite_fallback_1796855802867.jpg';
import NotFoundPage from './NotFoundPage';

export default function RoomDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t } = useTranslation(['common', 'site']);
  const lang = useLang();
  const localize = useLocalized();
  const { settings } = useHotelSettings();
  const prefersReduced = useReducedMotion();
  const [stageIdx, setStageIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    setStageIdx(0);
    setLightboxIdx(null);
  }, [slug]);

  const roomQuery = useQuery({
    queryKey: ['rooms', 'detail', slug],
    queryFn: () => (slug ? getPublicRoomBySlug(slug) : Promise.resolve(null)),
    enabled: Boolean(slug),
  });

  if (!roomQuery.isLoading && !roomQuery.isError && !roomQuery.data) {
    return (
      <NotFoundPage
        title={t('site:rooms.notFoundTitle')}
        description={t('site:rooms.notFoundDescription')}
      />
    );
  }

  const hotelName = localize(settings?.name) || t('common:appNameFallback');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="mb-8 pb-5 border-b border-white/10 flex items-center justify-between gap-4">
        <Link
          to={`/${lang}/rooms`}
          className="group inline-flex items-center gap-2 text-xs sm:text-sm text-[#A8A39A] hover:text-[#C9A24B] transition-colors"
        >
          <ArrowRight className="w-4 h-4 ltr:rotate-180 transition-transform duration-200 group-hover:translate-x-1 ltr:group-hover:-translate-x-1" />
          <span>{t('site:rooms.backToRooms')}</span>
        </Link>
        {roomQuery.data?.featured ? (
          <span className="text-xs tracking-[0.18em] text-[#C9A24B]">{t('common:featured')}</span>
        ) : null}
      </div>

      <QueryState
        isLoading={roomQuery.isLoading}
        isError={roomQuery.isError}
        error={roomQuery.error}
        data={roomQuery.data ?? undefined}
        onRetry={() => void roomQuery.refetch()}
        skeleton={
          <div className="space-y-6">
            <div className="h-[460px] bg-[#151515] animate-pulse" />
            <div className="h-10 w-72 bg-[#151515] animate-pulse" />
            <div className="h-32 bg-[#151515] animate-pulse" />
          </div>
        }
      >
        {(room) => {
          const roomName = localize(room.name);
          const description = localize(room.description);
          const beds = localize(room.beds);
          const cover = getRoomCoverImage(room);
          const orderedImages = cover
            ? [cover, ...room.images.filter((img) => img.publicId !== cover.publicId)]
            : room.images;
          const activeImage = orderedImages[stageIdx] ?? orderedImages[0];
          const lightboxItems = orderedImages.map((image) => ({ image, caption: roomName }));

          return (
            <div className="space-y-12 sm:space-y-16">
              <SeoHead
                title={`${roomName} | ${hotelName}`}
                description={description.slice(0, 160) || roomName}
                lang={lang}
                pathWithoutLang={`rooms/${room.slug}`}
                ogImage={cover?.url ?? settings?.heroImage?.url}
              />

              {/* Editorial Room Title Header */}
              <header className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
                <div className="lg:col-span-8 space-y-4">
                  <div className="w-14 h-px bg-[#C9A24B]" aria-hidden="true" />
                  <MaskedHeadlineReveal immediate>
                    <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-bold text-[#F5F1E6] leading-[1.12] text-balance">
                      {roomName}
                    </h1>
                  </MaskedHeadlineReveal>
                </div>
                <div className="lg:col-span-4 lg:text-end">
                  {room.hidePrice ? (
                    <p className="font-display text-2xl font-bold text-[#C9A24B]">
                      {t('common:priceOnInquiry')}
                    </p>
                  ) : (
                    <p className="font-display text-3xl sm:text-4xl font-bold text-[#C9A24B] tabular-nums">
                      {formatUsdPrice(room.priceUsd, lang)}{' '}
                      <span className="font-sans text-xs font-normal text-[#A8A39A]">
                        / {t('common:perNight')}
                      </span>
                    </p>
                  )}
                </div>
              </header>

              {/* Interactive Cinematic Gallery Stage with Crossfade */}
              <EditorialReveal className="space-y-4">
                <div className="relative group border border-white/10 bg-[#151515] p-2 sm:p-3">
                  <CornerBrackets />
                  {activeImage ? (
                    <button
                      type="button"
                      onClick={() => setLightboxIdx(stageIdx)}
                      className="block relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[580px] overflow-hidden bg-[#1D1B18] cursor-pointer text-start"
                    >
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={`${activeImage.publicId}-${stageIdx}`}
                          initial={prefersReduced ? false : { opacity: 0, scale: 1.03 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={prefersReduced ? undefined : { opacity: 0 }}
                          transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
                          className="w-full h-full"
                        >
                          <HotelImage
                            image={activeImage}
                            alt={roomName}
                            defaultWidth={1600}
                            sizes="100vw"
                            priority
                            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-103"
                          />
                        </motion.div>
                      </AnimatePresence>
                      <span
                        aria-hidden="true"
                        className="absolute bottom-4 end-4 inline-flex items-center gap-2 px-3.5 py-2 text-xs bg-[#0B0B0B]/80 backdrop-blur-sm border border-white/15 text-[#F5F1E6] group-hover:border-[#C9A24B] group-hover:text-[#C9A24B] transition-colors"
                      >
                        <Expand className="w-3.5 h-3.5" />
                        <span className="tabular-nums">
                          {stageIdx + 1} / {orderedImages.length}
                        </span>
                      </span>
                    </button>
                  ) : (
                    <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[540px] overflow-hidden bg-[#1D1B18]">
                      <img
                        src={suiteFallbackImg}
                        alt={roomName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>

                {orderedImages.length > 1 ? (
                  <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2.5 sm:gap-3">
                    {orderedImages.map((img, idx) => (
                      <button
                        key={`${img.publicId}-${idx}`}
                        type="button"
                        onClick={() => setStageIdx(idx)}
                        aria-label={`${roomName} ${idx + 1}`}
                        className={cn(
                          'aspect-[4/3] overflow-hidden border transition-all duration-200 cursor-pointer bg-[#151515]',
                          idx === stageIdx
                            ? 'border-[#C9A24B] opacity-100'
                            : 'border-white/10 opacity-55 hover:opacity-100 hover:border-white/30',
                        )}
                      >
                        <HotelImage
                          image={img}
                          alt={`${roomName} ${idx + 1}`}
                          defaultWidth={400}
                          sizes="15vw"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                ) : null}
              </EditorialReveal>

              {/* Details & Sticky Booking Architecture */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
                <div className="lg:col-span-8 space-y-12">
                  {/* Architectural Specs Strip */}
                  <EditorialReveal>
                    <div className="grid grid-cols-1 sm:grid-cols-3 border-y border-white/10 divide-y sm:divide-y-0 sm:divide-x sm:rtl:divide-x-reverse divide-white/10">
                      <div className="py-5 sm:px-6 first:sm:ps-0 space-y-1.5">
                        <div className="flex items-center gap-2 text-xs text-[#A8A39A]">
                          <Users className="w-4 h-4 text-[#C9A24B]" />
                          <span>{t('site:rooms.capacity')}</span>
                        </div>
                        <p className="text-base font-medium text-[#F5F1E6] tabular-nums">
                          {formatNumberLatin(room.adults)} {t('common:adults')}
                          {room.children > 0
                            ? ` · ${formatNumberLatin(room.children)} ${t('common:children')}`
                            : ''}
                        </p>
                      </div>

                      <div className="py-5 sm:px-6 space-y-1.5">
                        <div className="flex items-center gap-2 text-xs text-[#A8A39A]">
                          <Maximize2 className="w-4 h-4 text-[#C9A24B]" />
                          <span>{t('site:rooms.area')}</span>
                        </div>
                        <p className="text-base font-medium text-[#F5F1E6] tabular-nums">
                          {formatNumberLatin(room.areaM2)} {t('common:sqm')}
                        </p>
                      </div>

                      {beds ? (
                        <div className="py-5 sm:px-6 space-y-1.5">
                          <div className="flex items-center gap-2 text-xs text-[#A8A39A]">
                            <BedDouble className="w-4 h-4 text-[#C9A24B]" />
                            <span>{t('site:rooms.beds')}</span>
                          </div>
                          <p className="text-base font-medium text-[#F5F1E6]">{beds}</p>
                        </div>
                      ) : null}
                    </div>
                  </EditorialReveal>

                  {/* Narrative Description */}
                  {description ? (
                    <EditorialReveal className="space-y-4">
                      <h2 className="text-xs font-semibold tracking-[0.18em] text-[#C9A24B]">
                        {t('site:rooms.description')}
                      </h2>
                      <p className="text-base sm:text-lg text-[#D5CFC2] leading-[1.9] whitespace-pre-line max-w-prose">
                        {description}
                      </p>
                    </EditorialReveal>
                  ) : null}

                  {/* Amenities Directory */}
                  {room.amenities.length > 0 ? (
                    <EditorialReveal className="space-y-6">
                      <div className="space-y-3">
                        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F1E6]">
                          {t('site:rooms.amenities')}
                        </h2>
                        <HairlineRule className="max-w-[90px]" gold />
                      </div>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 border-t border-white/10">
                        {room.amenities.map((amenity, idx) => {
                          const label = localize(amenity);
                          if (!label) return null;
                          return (
                            <li
                              key={idx}
                              className="flex items-center gap-3 text-sm text-[#D5CFC2] py-3.5 border-b border-white/10 sm:odd:pe-6"
                            >
                              <Check className="w-4 h-4 text-[#C9A24B] shrink-0" />
                              <span>{label}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </EditorialReveal>
                  ) : null}
                </div>

                {/* Sticky Architectural Booking Panel */}
                <aside className="lg:col-span-4 lg:sticky lg:top-28">
                  <div className="group relative bg-[#151515] border border-white/10 hover:border-[#C9A24B]/35 transition-colors p-7 sm:p-8 space-y-6">
                    <CornerBrackets />
                    <div className="space-y-2 pb-5 border-b border-white/10">
                      <p className="text-xs tracking-[0.18em] text-[#A8A39A]">{roomName}</p>
                      {room.hidePrice ? (
                        <p className="font-display text-2xl font-bold text-[#C9A24B]">
                          {t('common:priceOnInquiry')}
                        </p>
                      ) : (
                        <p className="font-display text-3xl font-bold text-[#C9A24B] tabular-nums">
                          {formatUsdPrice(room.priceUsd, lang)}{' '}
                          <span className="font-sans text-xs font-normal text-[#A8A39A]">
                            / {t('common:perNight')}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-3 text-xs text-[#D5CFC2]">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-[#A8A39A]">{t('site:rooms.capacity')}</span>
                        <span className="tabular-nums">
                          {formatNumberLatin(room.adults)} {t('common:adults')}
                          {room.children > 0
                            ? ` · ${formatNumberLatin(room.children)} ${t('common:children')}`
                            : ''}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-[#A8A39A]">{t('site:rooms.area')}</span>
                        <span className="tabular-nums">
                          {formatNumberLatin(room.areaM2)} {t('common:sqm')}
                        </span>
                      </div>
                      {settings?.checkIn || settings?.checkOut ? (
                        <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/10">
                          <span className="inline-flex items-center gap-1.5 text-[#A8A39A]">
                            <Clock className="w-3.5 h-3.5 text-[#C9A24B]" />
                            <span>{t('site:contact.checkInOut')}</span>
                          </span>
                          <span className="tabular-nums">
                            {settings.checkIn || '—'} / {settings.checkOut || '—'}
                          </span>
                        </div>
                      ) : null}
                    </div>

                    <WhatsAppButton
                      label={t('site:rooms.bookThisRoom')}
                      roomId={room.id}
                      roomName={roomName}
                      className="w-full"
                    />
                  </div>
                </aside>
              </div>

              <Lightbox
                items={lightboxItems}
                activeIndex={lightboxIdx}
                onClose={() => setLightboxIdx(null)}
                onChangeIndex={setLightboxIdx}
              />
            </div>
          );
        }}
      </QueryState>
    </div>
  );
}
