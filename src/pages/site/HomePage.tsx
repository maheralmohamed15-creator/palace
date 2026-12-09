import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowDown, Star, Phone, Mail, Clock, MapPin } from 'lucide-react';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import { siteOrigin } from '@/src/app/config/env';
import { getPublicHomeContent } from '@/src/features/pages-content/pages-content.public.repository';
import { listFeaturedPublicRooms } from '@/src/features/rooms/rooms.public.repository';
import { listPublicServices } from '@/src/features/services/services.public.repository';
import { listApprovedPublicReviews } from '@/src/features/reviews/reviews.public.repository';
import { RoomCard } from '@/src/features/rooms/components/RoomCard';
import { WhatsAppButton } from '@/src/features/booking/components/WhatsAppButton';
import { HotelImage } from '@/src/shared/components/HotelImage';
import { MapEmbed } from '@/src/shared/components/MapEmbed';
import { QueryState } from '@/src/shared/components/QueryState';
import { SeoHead } from '@/src/shared/components/SeoHead';
import {
  EditorialReveal,
  HairlineRule,
  formatEditorialIndex,
} from '@/src/shared/components/EditorialMotion';
import { useLang } from '@/src/shared/hooks/useLang';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { buildHotelJsonLd } from '@/src/shared/lib/jsonld';
import { getServiceIcon } from '@/src/shared/lib/serviceIcons';
import { formatDateShort } from '@/src/shared/lib/format';
import { sanitizePhoneHref } from '@/src/shared/lib/sanitizeUrl';

const HERO_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export default function HomePage() {
  const { t } = useTranslation(['common', 'site']);
  const lang = useLang();
  const localize = useLocalized();
  const { settings } = useHotelSettings();
  const prefersReduced = useReducedMotion();

  const homeQuery = useQuery({
    queryKey: ['pages', 'home', 'public'],
    queryFn: getPublicHomeContent,
  });

  const featuredRoomsQuery = useQuery({
    queryKey: ['rooms', 'featured', 'public'],
    queryFn: listFeaturedPublicRooms,
  });

  const servicesQuery = useQuery({
    queryKey: ['services', 'public'],
    queryFn: listPublicServices,
  });

  const reviewsQuery = useQuery({
    queryKey: ['reviews', 'approved', 'public'],
    queryFn: listApprovedPublicReviews,
  });

  const hotelName = localize(settings?.name) || t('common:appNameFallback');
  const heroTitle = localize(homeQuery.data?.heroTitle) || hotelName;
  const heroSubtitle =
    localize(homeQuery.data?.heroSubtitle) || (settings ? '' : t('site:hero.emptySubtitle'));
  const aboutTitle = localize(homeQuery.data?.aboutTitle) || t('site:home.aboutTitle');
  const aboutText = localize(homeQuery.data?.aboutText);
  const address = localize(settings?.address);
  const phoneHref = sanitizePhoneHref(settings?.phone);

  const jsonLd = buildHotelJsonLd({
    name: settings?.name,
    stars: settings?.stars,
    phone: settings?.phone,
    email: settings?.email,
    address: settings?.address,
    lat: settings?.lat,
    lng: settings?.lng,
    checkIn: settings?.checkIn,
    checkOut: settings?.checkOut,
    heroImage: settings?.heroImage,
    social: settings?.social,
    url: `${siteOrigin}/${lang}`,
    lang,
  });

  const hasOperationalStrip = Boolean(settings?.checkIn || settings?.checkOut || address);

  return (
    <div>
      <SeoHead
        title={hotelName}
        description={heroSubtitle || hotelName}
        lang={lang}
        pathWithoutLang=""
        ogImage={settings?.heroImage?.url}
        jsonLd={jsonLd}
      />

      {/* Full-Bleed Cinematic Editorial Hero */}
      <section className="relative min-h-[90vh] flex flex-col justify-end overflow-hidden border-b border-white/10 pt-24">
        {settings?.heroImage ? (
          <div className="absolute inset-0 overflow-hidden">
            <HotelImage
              image={settings.heroImage}
              alt={hotelName}
              defaultWidth={1600}
              sizes="100vw"
              priority
              className="w-full h-full object-cover animate-hero-ken-burns"
            />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#1D1B18_0%,#0B0B0B_72%)]"
          />
        )}

        {/* Measured multi-stop editorial scrims for high contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/60 to-[#0B0B0B]/30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B0B0B]/55 via-transparent to-[#0B0B0B]/55"
        />

        {/* Main Hero Content */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-12 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-8 space-y-6">
              {settings?.stars ? (
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, ease: HERO_EASE }}
                  className="flex items-center gap-4 text-xs text-[#C9A24B]"
                >
                  <span className="w-10 h-px bg-[#C9A24B]" aria-hidden="true" />
                  <span aria-hidden="true" className="tracking-[0.22em]">
                    {'★'.repeat(settings.stars)}
                  </span>
                  <span className="text-[#D5CFC2] tracking-normal">
                    {t('common:starsLabel', { count: settings.stars })}
                  </span>
                </motion.div>
              ) : (
                <motion.div
                  initial={prefersReduced ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.7, ease: HERO_EASE }}
                  className="w-14 h-px bg-[#C9A24B] origin-right ltr:origin-left"
                  aria-hidden="true"
                />
              )}

              <motion.h1
                initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.08, ease: HERO_EASE }}
                className="font-display text-[clamp(2.5rem,5.2vw,4.6rem)] font-bold text-[#F5F1E6] leading-[1.1] text-balance"
              >
                {heroTitle}
              </motion.h1>

              {heroSubtitle ? (
                <motion.p
                  initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.75, delay: 0.16, ease: HERO_EASE }}
                  className="text-base sm:text-lg text-[#D5CFC2] leading-relaxed max-w-2xl"
                >
                  {heroSubtitle}
                </motion.p>
              ) : null}

              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.24, ease: HERO_EASE }}
                className="flex flex-wrap items-center gap-4 pt-3"
              >
                <WhatsAppButton label={t('site:hero.bookViaWhatsApp')} />
                <Link
                  to={`/${lang}/rooms`}
                  className="group inline-flex items-center gap-2.5 px-6 py-3 text-sm font-medium border border-white/25 bg-[#0B0B0B]/35 backdrop-blur-xs text-[#F5F1E6] hover:border-[#C9A24B] hover:text-[#C9A24B] transition-colors whitespace-nowrap"
                >
                  <span>{t('site:hero.exploreRooms')}</span>
                  <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-300 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
                </Link>
              </motion.div>
            </div>

            {/* Subtle Scroll Anchor on Desktop */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.45 }}
              className="hidden lg:flex lg:col-span-4 justify-end"
            >
              <a
                href="#home-rooms"
                aria-label={t('site:hero.exploreRooms')}
                className="group inline-flex flex-col items-center gap-3 text-xs text-[#A8A39A] hover:text-[#C9A24B] transition-colors"
              >
                <span className="h-12 w-px bg-white/20 group-hover:bg-[#C9A24B] transition-colors" />
                <ArrowDown className="w-4 h-4 transition-transform duration-300 group-hover:translate-y-1" />
              </a>
            </motion.div>
          </div>
        </div>

        {/* Operational Hospitality Ribbon at Hero Base */}
        {hasOperationalStrip ? (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.35 }}
            className="relative z-10 border-t border-white/10 bg-[#0B0B0B]/70 backdrop-blur-sm"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-xs text-[#A8A39A]">
              {address ? (
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-[#C9A24B] shrink-0" />
                  <span className="truncate text-[#D5CFC2]">{address}</span>
                </div>
              ) : null}
              {settings?.checkIn || settings?.checkOut ? (
                <div className="flex items-center gap-2 tabular-nums shrink-0">
                  <Clock className="w-3.5 h-3.5 text-[#C9A24B] shrink-0" />
                  <span className="text-[#D5CFC2]">
                    {settings.checkIn ? `${t('site:contact.checkIn')} ${settings.checkIn}` : ''}
                    {settings.checkIn && settings.checkOut ? ' · ' : ''}
                    {settings.checkOut ? `${t('site:contact.checkOut')} ${settings.checkOut}` : ''}
                  </span>
                </div>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </section>

      {/* 01. Featured Rooms — Asymmetric Editorial Showcase */}
      <section id="home-rooms" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
        <EditorialReveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end mb-12 sm:mb-14">
            <div className="lg:col-span-8 space-y-3">
              <div className="flex items-center gap-3 text-xs tracking-[0.22em] text-[#C9A24B] tabular-nums">
                <span>01</span>
                <span className="w-10 h-px bg-[#C9A24B]" aria-hidden="true" />
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#F5F1E6] leading-[1.15] text-balance">
                {t('site:home.featuredRoomsTitle')}
              </h2>
              <p className="text-sm sm:text-base text-[#A8A39A] max-w-xl leading-relaxed">
                {t('site:home.featuredRoomsSubtitle')}
              </p>
            </div>
            <div className="lg:col-span-4 lg:text-end">
              <Link
                to={`/${lang}/rooms`}
                className="group inline-flex items-center gap-2 text-sm font-medium text-[#C9A24B] hover:text-[#DDB864] transition-colors whitespace-nowrap"
              >
                <span>{t('site:home.viewAllRooms')}</span>
                <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-300 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </EditorialReveal>

        <QueryState
          isLoading={featuredRoomsQuery.isLoading}
          isError={featuredRoomsQuery.isError}
          error={featuredRoomsQuery.error}
          data={featuredRoomsQuery.data}
          isEmpty={(rooms) => rooms.length === 0}
          onRetry={() => void featuredRoomsQuery.refetch()}
          emptyTitle={t('site:rooms.emptyTitle')}
          emptyDescription={t('site:rooms.emptyDescription')}
        >
          {(rooms) => {
            const visibleSlice = rooms.slice(0, 6);
            const [leadRoom, ...restRooms] = visibleSlice;

            return (
              <div className="space-y-8">
                {leadRoom ? (
                  <EditorialReveal>
                    <RoomCard room={leadRoom} variant="featured" index={0} />
                  </EditorialReveal>
                ) : null}

                {restRooms.length > 0 ? (
                  <div
                    className={
                      restRooms.length === 1
                        ? 'grid grid-cols-1 max-w-2xl gap-6'
                        : restRooms.length === 2
                          ? 'grid grid-cols-1 md:grid-cols-2 gap-6'
                          : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                    }
                  >
                    {restRooms.map((room, idx) => (
                      <EditorialReveal key={room.id} delay={Math.min(idx * 0.08, 0.24)}>
                        <RoomCard room={room} index={idx + 1} />
                      </EditorialReveal>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          }}
        </QueryState>
      </section>

      {/* 02. Signature Services — Asymmetric Editorial Index */}
      {servicesQuery.isLoading || (servicesQuery.data && servicesQuery.data.length > 0) ? (
        <section className="border-y border-white/10 bg-[#11100E] py-20 sm:py-28">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
              {/* Sticky Editorial Intro Column */}
              <EditorialReveal className="lg:col-span-4 lg:sticky lg:top-28 space-y-5">
                <div className="flex items-center gap-3 text-xs tracking-[0.22em] text-[#C9A24B] tabular-nums">
                  <span>02</span>
                  <span className="w-10 h-px bg-[#C9A24B]" aria-hidden="true" />
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F1E6] leading-[1.16] text-balance">
                  {t('site:home.servicesTitle')}
                </h2>
                <p className="text-sm text-[#A8A39A] leading-relaxed">
                  {t('site:home.servicesSubtitle')}
                </p>
                <div className="pt-2">
                  <Link
                    to={`/${lang}/services`}
                    className="group inline-flex items-center gap-2 text-sm font-medium text-[#C9A24B] hover:text-[#DDB864] transition-colors whitespace-nowrap"
                  >
                    <span>{t('site:home.viewAllServices')}</span>
                    <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-300 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
                  </Link>
                </div>
              </EditorialReveal>

              {/* Hairline-Divided Numbered Services Directory */}
              <div className="lg:col-span-8">
                <QueryState
                  isLoading={servicesQuery.isLoading}
                  isError={servicesQuery.isError}
                  error={servicesQuery.error}
                  data={servicesQuery.data}
                  onRetry={() => void servicesQuery.refetch()}
                >
                  {(services) => (
                    <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-white/10">
                      {services.slice(0, 6).map((service, idx) => {
                        const Icon = getServiceIcon(service.icon);
                        return (
                          <EditorialReveal
                            key={service.id}
                            delay={Math.min(idx * 0.06, 0.24)}
                            className="group p-6 sm:p-8 border-b border-white/10 sm:odd:border-e sm:odd:border-white/10 hover:bg-[#151515]/70 transition-colors duration-300"
                          >
                            <div className="flex items-center justify-between gap-4 mb-5">
                              <Icon
                                className="w-6 h-6 text-[#C9A24B] transition-transform duration-300 group-hover:scale-110"
                                strokeWidth={1.5}
                              />
                              <span className="text-xs tracking-[0.2em] text-[#A8A39A] tabular-nums">
                                {formatEditorialIndex(idx)}
                              </span>
                            </div>
                            <h3 className="font-display text-2xl font-bold text-[#F5F1E6] mb-2.5">
                              {localize(service.name)}
                            </h3>
                            {localize(service.description) ? (
                              <p className="text-sm text-[#A8A39A] leading-relaxed">
                                {localize(service.description)}
                              </p>
                            ) : null}
                          </EditorialReveal>
                        );
                      })}
                    </div>
                  )}
                </QueryState>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* 03. Editorial About Spread */}
      {aboutText || homeQuery.data?.aboutImage ? (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
            <EditorialReveal className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-3 text-xs tracking-[0.22em] text-[#C9A24B] tabular-nums">
                <span>03</span>
                <span className="w-10 h-px bg-[#C9A24B]" aria-hidden="true" />
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#F5F1E6] leading-[1.15] text-balance">
                {aboutTitle}
              </h2>
              <HairlineRule className="max-w-[120px]" gold />
              {aboutText ? (
                <p className="text-base text-[#D5CFC2] leading-[1.9] whitespace-pre-line max-w-prose">
                  {aboutText}
                </p>
              ) : null}
              <div className="pt-3">
                <Link
                  to={`/${lang}/about`}
                  className="group inline-flex items-center gap-2.5 text-sm font-medium text-[#C9A24B] hover:text-[#DDB864] transition-colors"
                >
                  <span>{t('site:home.readMoreAbout')}</span>
                  <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-300 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
                </Link>
              </div>
            </EditorialReveal>

            {homeQuery.data?.aboutImage ? (
              <EditorialReveal delay={0.1} className="lg:col-span-6">
                <div className="group relative h-full min-h-[340px] sm:min-h-[440px] p-3 border border-white/10 bg-[#151515]">
                  <div className="w-full h-full overflow-hidden">
                    <HotelImage
                      image={homeQuery.data.aboutImage}
                      alt={aboutTitle}
                      defaultWidth={1200}
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-104"
                    />
                  </div>
                </div>
              </EditorialReveal>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* 04. Guest Impressions — Editorial Pull-Quote & Curated Stream */}
      {reviewsQuery.data && reviewsQuery.data.length > 0 ? (
        <section className="border-t border-white/10 bg-[#11100E] py-20 sm:py-28">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <EditorialReveal>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-xs tracking-[0.22em] text-[#C9A24B] tabular-nums">
                    <span>04</span>
                    <span className="w-10 h-px bg-[#C9A24B]" aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#F5F1E6] leading-[1.15]">
                    {t('site:home.reviewsTitle')}
                  </h2>
                  <p className="text-sm text-[#A8A39A]">{t('site:home.reviewsSubtitle')}</p>
                </div>
                <Link
                  to={`/${lang}/reviews`}
                  className="group inline-flex items-center gap-2 text-sm font-medium text-[#C9A24B] hover:text-[#DDB864] transition-colors whitespace-nowrap"
                >
                  <span>{t('site:home.viewAllReviews')}</span>
                  <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-300 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
                </Link>
              </div>
            </EditorialReveal>

            {/* Lead Editorial Pull-Quote */}
            {(() => {
              const [leadReview, ...otherReviews] = reviewsQuery.data.slice(0, 3);
              return (
                <div className="space-y-8">
                  {leadReview ? (
                    <EditorialReveal>
                      <article className="border-y border-white/10 py-10 sm:py-12 px-2 sm:px-6">
                        <div className="max-w-4xl space-y-6">
                          <div
                            className="flex items-center gap-1 text-[#C9A24B]"
                            aria-label={`${leadReview.rating} / 5`}
                          >
                            {Array.from({ length: 5 }).map((_, idx) => (
                              <Star
                                key={idx}
                                className={
                                  idx < leadReview.rating
                                    ? 'w-4 h-4 fill-[#C9A24B] text-[#C9A24B]'
                                    : 'w-4 h-4 text-white/20'
                                }
                              />
                            ))}
                          </div>
                          <blockquote
                            dir={leadReview.lang === 'ar' ? 'rtl' : 'ltr'}
                            className="font-display text-2xl sm:text-3xl text-[#F5F1E6] leading-[1.55]"
                          >
                            “{leadReview.text}”
                          </blockquote>
                          <div className="flex items-center gap-3 text-xs text-[#A8A39A]">
                            <span className="font-semibold text-[#C9A24B]">{leadReview.name}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {formatDateShort(leadReview.createdAt, lang)}
                            </span>
                          </div>
                        </div>
                      </article>
                    </EditorialReveal>
                  ) : null}

                  {otherReviews.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {otherReviews.map((review, idx) => (
                        <EditorialReveal key={review.id} delay={idx * 0.08}>
                          <article className="h-full p-7 bg-[#151515] border border-white/10 hover:border-[#C9A24B]/35 transition-colors flex flex-col justify-between gap-6">
                            <div className="space-y-4">
                              <div
                                className="flex items-center gap-1 text-[#C9A24B]"
                                aria-label={`${review.rating} / 5`}
                              >
                                {Array.from({ length: 5 }).map((_, starIdx) => (
                                  <Star
                                    key={starIdx}
                                    className={
                                      starIdx < review.rating
                                        ? 'w-3.5 h-3.5 fill-[#C9A24B] text-[#C9A24B]'
                                        : 'w-3.5 h-3.5 text-white/20'
                                    }
                                  />
                                ))}
                              </div>
                              <p
                                dir={review.lang === 'ar' ? 'rtl' : 'ltr'}
                                className="text-sm sm:text-base text-[#D5CFC2] leading-relaxed"
                              >
                                {review.text}
                              </p>
                            </div>
                            <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-[#A8A39A]">
                              <span className="font-semibold text-[#F5F1E6]">{review.name}</span>
                              <span className="tabular-nums">
                                {formatDateShort(review.createdAt, lang)}
                              </span>
                            </div>
                          </article>
                        </EditorialReveal>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })()}
          </div>
        </section>
      ) : null}

      {/* 05. Arrival & Location — Architectural Map & Concierge Block */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-28">
        <EditorialReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-xs tracking-[0.22em] text-[#C9A24B] tabular-nums">
                <span>05</span>
                <span className="w-10 h-px bg-[#C9A24B]" aria-hidden="true" />
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#F5F1E6]">
                {t('site:home.locationTitle')}
              </h2>
              <p className="text-sm text-[#A8A39A]">
                {address || t('site:home.locationSubtitle')}
              </p>
            </div>
            <Link
              to={`/${lang}/contact`}
              className="group inline-flex items-center gap-2 text-sm font-medium text-[#C9A24B] hover:text-[#DDB864] transition-colors whitespace-nowrap"
            >
              <span>{t('site:home.contactUs')}</span>
              <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-300 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
            </Link>
          </div>
        </EditorialReveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <EditorialReveal className="lg:col-span-8">
            <MapEmbed
              lat={settings?.lat}
              lng={settings?.lng}
              mapsUrl={settings?.mapsUrl}
              title={hotelName}
            />
          </EditorialReveal>

          <EditorialReveal delay={0.1} className="lg:col-span-4">
            <div className="h-full bg-[#151515] border border-white/10 p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <h3 className="font-display text-2xl font-bold text-[#F5F1E6]">
                  {t('site:contact.infoTitle')}
                </h3>
                <div className="divide-y divide-white/10 border-y border-white/10 text-sm">
                  {phoneHref && settings?.phone ? (
                    <div className="py-3.5 flex items-center gap-3">
                      <Phone className="w-4 h-4 text-[#C9A24B] shrink-0" />
                      <a
                        href={phoneHref}
                        dir="ltr"
                        className="text-[#F5F1E6] hover:text-[#C9A24B] transition-colors tabular-nums"
                      >
                        {settings.phone}
                      </a>
                    </div>
                  ) : null}
                  {settings?.email ? (
                    <div className="py-3.5 flex items-center gap-3">
                      <Mail className="w-4 h-4 text-[#C9A24B] shrink-0" />
                      <a
                        href={`mailto:${settings.email}`}
                        dir="ltr"
                        className="text-[#F5F1E6] hover:text-[#C9A24B] transition-colors truncate"
                      >
                        {settings.email}
                      </a>
                    </div>
                  ) : null}
                  {settings?.checkIn || settings?.checkOut ? (
                    <div className="py-3.5 flex items-center gap-3 text-xs text-[#D5CFC2] tabular-nums">
                      <Clock className="w-4 h-4 text-[#C9A24B] shrink-0" />
                      <span>
                        {settings.checkIn ? `${t('site:contact.checkIn')}: ${settings.checkIn}` : ''}
                        {settings.checkIn && settings.checkOut ? ' · ' : ''}
                        {settings.checkOut
                          ? `${t('site:contact.checkOut')}: ${settings.checkOut}`
                          : ''}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="space-y-3">
                <WhatsAppButton label={t('site:hero.bookViaWhatsApp')} className="w-full" />
                <Link
                  to={`/${lang}/contact`}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium border border-white/15 text-[#D5CFC2] hover:border-[#C9A24B] hover:text-[#C9A24B] transition-colors"
                >
                  <span>{t('site:home.contactUs')}</span>
                </Link>
              </div>
            </div>
          </EditorialReveal>
        </div>
      </section>
    </div>
  );
}
