import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import {
  ArrowLeft,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Star,
  Phone,
  Mail,
  Clock,
  MapPin,
} from 'lucide-react';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import { siteOrigin } from '@/src/app/config/env';
import { getPublicHomeContent } from '@/src/features/pages-content/pages-content.public.repository';
import { listFeaturedPublicRooms } from '@/src/features/rooms/rooms.public.repository';
import { listPublicServices } from '@/src/features/services/services.public.repository';
import { listApprovedPublicReviews } from '@/src/features/reviews/reviews.public.repository';
import { RoomCard } from '@/src/features/rooms/components/RoomCard';
import { SignatureSuiteShowcase } from '@/src/features/rooms/components/SignatureSuiteShowcase';
import { QuickStayBar } from '@/src/features/booking/components/QuickStayBar';
import { WhatsAppButton } from '@/src/features/booking/components/WhatsAppButton';
import { HotelImage } from '@/src/shared/components/HotelImage';
import { MapEmbed } from '@/src/shared/components/MapEmbed';
import { QueryState } from '@/src/shared/components/QueryState';
import { SeoHead } from '@/src/shared/components/SeoHead';
import {
  CornerBrackets,
  CurtainImageReveal,
  EDITORIAL_EASE,
  EditorialReveal,
  HairlineRule,
  LuxuryMarquee,
  MaskedHeadlineReveal,
  ParallaxFrame,
  formatEditorialIndex,
} from '@/src/shared/components/EditorialMotion';
import { useLang } from '@/src/shared/hooks/useLang';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { buildHotelJsonLd } from '@/src/shared/lib/jsonld';
import { getServiceIcon } from '@/src/shared/lib/serviceIcons';
import { formatDateShort } from '@/src/shared/lib/format';
import { sanitizePhoneHref } from '@/src/shared/lib/sanitizeUrl';
import heroFallbackImg from '@/src/assets/images/palace_hero_lobby_1796855802593.jpg';
import atriumFallbackImg from '@/src/assets/images/palace_about_atrium_1796855803728.jpg';

export default function HomePage() {
  const { t } = useTranslation(['common', 'site']);
  const lang = useLang();
  const localize = useLocalized();
  const { settings } = useHotelSettings();
  const prefersReduced = useReducedMotion();
  const heroRef = useRef<HTMLElement | null>(null);
  const [activeReviewIdx, setActiveReviewIdx] = useState(0);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(heroScroll, [0, 1], ['0%', '16%']);
  const heroContentOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.35]);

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

  const marqueeRaw = t('site:home.marquee', { returnObjects: true });
  const marqueeItems = Array.isArray(marqueeRaw)
    ? marqueeRaw.filter((item): item is string => typeof item === 'string')
    : [];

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

  const approvedReviews = reviewsQuery.data ?? [];
  const safeReviewIdx = activeReviewIdx < approvedReviews.length ? activeReviewIdx : 0;
  const leadReview = approvedReviews[safeReviewIdx];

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

      {/* Full-Viewport 5-Star Parallax Hero */}
      <section
        ref={heroRef}
        className="relative min-h-[96vh] flex flex-col justify-between overflow-hidden border-b border-white/10 pt-24 sm:pt-28"
      >
        {/* Scroll-Linked Parallax Backdrop (Admin Hero Image -> Bespoke Palace Lobby Fallback) */}
        <motion.div
          style={prefersReduced ? undefined : { y: heroImageY }}
          className="absolute inset-0 -bottom-24 overflow-hidden will-change-transform"
        >
          {settings?.heroImage ? (
            <HotelImage
              image={settings.heroImage}
              alt={hotelName}
              defaultWidth={1600}
              sizes="100vw"
              priority
              className="w-full h-full object-cover animate-hero-ken-burns"
            />
          ) : (
            <img
              src={heroFallbackImg}
              alt={hotelName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover animate-hero-ken-burns"
            />
          )}
        </motion.div>

        {/* Multi-Stop Cinematic Contrast Scrims */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/60 to-[#0B0B0B]/40"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B0B0B]/65 via-transparent to-[#0B0B0B]/65"
        />

        {/* Delicate Architectural Perimeter Frame (Desktop) */}
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute inset-x-8 top-24 bottom-8 border border-white/[0.06]"
        />

        {/* Hero Upper Architectural Info Strip */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          {address || settings?.checkIn || settings?.checkOut ? (
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
              className="flex flex-wrap items-center justify-between gap-4 text-[11px] sm:text-xs text-[#D5CFC2]/90"
            >
              {address ? (
                <span className="inline-flex items-center gap-2 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-[#C9A24B] shrink-0" />
                  <span className="truncate">{address}</span>
                </span>
              ) : (
                <span />
              )}
              {settings?.checkIn || settings?.checkOut ? (
                <span className="inline-flex items-center gap-2 tabular-nums shrink-0">
                  <Clock className="w-3.5 h-3.5 text-[#C9A24B] shrink-0" />
                  <span>
                    {settings.checkIn ? `${t('site:contact.checkIn')} ${settings.checkIn}` : ''}
                    {settings.checkIn && settings.checkOut ? ' · ' : ''}
                    {settings.checkOut ? `${t('site:contact.checkOut')} ${settings.checkOut}` : ''}
                  </span>
                </span>
              ) : null}
            </motion.div>
          ) : null}
        </div>

        {/* Hero Center-Lower Editorial Typography & CTAs */}
        <motion.div
          style={prefersReduced ? undefined : { opacity: heroContentOpacity }}
          className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-9 space-y-6">
              {settings?.stars ? (
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
                  className="flex items-center gap-4 text-xs text-[#C9A24B]"
                >
                  <span className="w-12 h-px bg-[#C9A24B]" aria-hidden="true" />
                  <span aria-hidden="true" className="tracking-[0.28em]">
                    {'★'.repeat(settings.stars)}
                  </span>
                  <span className="text-[#F5F1E6]/90 tracking-normal">
                    {t('common:starsLabel', { count: settings.stars })}
                  </span>
                </motion.div>
              ) : (
                <motion.div
                  initial={prefersReduced ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.8, ease: EDITORIAL_EASE }}
                  className="w-16 h-px bg-[#C9A24B] origin-right ltr:origin-left"
                  aria-hidden="true"
                />
              )}

              <MaskedHeadlineReveal immediate delay={0.08}>
                <h1 className="font-display text-[clamp(2.6rem,5.8vw,5rem)] font-bold text-[#F5F1E6] leading-[1.08] text-balance">
                  {heroTitle}
                </h1>
              </MaskedHeadlineReveal>

              {heroSubtitle ? (
                <motion.p
                  initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.2, ease: EDITORIAL_EASE }}
                  className="text-base sm:text-lg text-[#D5CFC2] leading-relaxed max-w-2xl"
                >
                  {heroSubtitle}
                </motion.p>
              ) : null}

              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.3, ease: EDITORIAL_EASE }}
                className="flex flex-wrap items-center gap-4 pt-2"
              >
                <WhatsAppButton label={t('site:hero.bookViaWhatsApp')} />
                <Link
                  to={`/${lang}/rooms`}
                  className="group inline-flex items-center gap-2.5 px-6 py-3 text-sm font-medium border border-white/25 bg-[#0B0B0B]/40 backdrop-blur-sm text-[#F5F1E6] hover:border-[#C9A24B] hover:text-[#C9A24B] transition-colors whitespace-nowrap"
                >
                  <span>{t('site:hero.exploreRooms')}</span>
                  <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-300 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
                </Link>
              </motion.div>
            </div>

            {/* Breathing Scroll Indicator */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.9, delay: 0.55 }}
              className="hidden lg:flex lg:col-span-3 justify-end"
            >
              <a
                href="#home-rooms"
                aria-label={t('site:hero.exploreRooms')}
                className="group inline-flex flex-col items-center gap-3 text-xs text-[#D5CFC2]/80 hover:text-[#C9A24B] transition-colors"
              >
                <span className="h-14 w-px bg-gradient-to-b from-transparent via-[#C9A24B]/70 to-[#C9A24B]" />
                <ArrowDown className="w-4 h-4 animate-float-cue" />
              </a>
            </motion.div>
          </div>
        </motion.div>

        {/* Anchored 5-Star Quick Stay Concierge Bar */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.38, ease: EDITORIAL_EASE }}
          className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 sm:pb-10"
        >
          <QuickStayBar rooms={featuredRoomsQuery.data} />
        </motion.div>
      </section>

      {/* Luxury Hospitality Marquee Ribbon */}
      <LuxuryMarquee items={marqueeItems} />

      {/* 01. Interactive Signature Suites & Rooms */}
      <section id="home-rooms" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end mb-12 sm:mb-14">
          <div className="lg:col-span-8 space-y-3">
            <EditorialReveal>
              <div className="flex items-center gap-3 text-xs tracking-[0.24em] text-[#C9A24B] tabular-nums">
                <span>01</span>
                <span className="w-12 h-px bg-[#C9A24B]" aria-hidden="true" />
              </div>
            </EditorialReveal>
            <MaskedHeadlineReveal delay={0.05}>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#F5F1E6] leading-[1.14] text-balance">
                {t('site:home.featuredRoomsTitle')}
              </h2>
            </MaskedHeadlineReveal>
            <EditorialReveal delay={0.12}>
              <p className="text-sm sm:text-base text-[#A8A39A] max-w-xl leading-relaxed">
                {t('site:home.featuredRoomsSubtitle')}
              </p>
            </EditorialReveal>
          </div>

          <EditorialReveal delay={0.14} className="lg:col-span-4 lg:text-end">
            <Link
              to={`/${lang}/rooms`}
              className="group inline-flex items-center gap-2 text-sm font-medium text-[#C9A24B] hover:text-[#DDB864] transition-colors whitespace-nowrap"
            >
              <span>{t('site:home.viewAllRooms')}</span>
              <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-300 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
            </Link>
          </EditorialReveal>
        </div>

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
            return (
              <div className="space-y-12">
                {/* Interactive Signature Suite Stage */}
                <EditorialReveal>
                  <SignatureSuiteShowcase rooms={visibleSlice} />
                </EditorialReveal>

                {/* Full Published Rooms Gallery Grid */}
                {visibleSlice.length > 1 ? (
                  <div className="space-y-6 pt-4">
                    <HairlineRule />
                    <div
                      className={
                        visibleSlice.length === 2
                          ? 'grid grid-cols-1 md:grid-cols-2 gap-6'
                          : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                      }
                    >
                      {visibleSlice.map((room, idx) => (
                        <EditorialReveal key={room.id} delay={Math.min((idx % 3) * 0.08, 0.24)}>
                          <RoomCard room={room} index={idx} />
                        </EditorialReveal>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          }}
        </QueryState>
      </section>

      {/* 02. Signature Services — Sticky Asymmetric Luxury Directory */}
      {servicesQuery.isLoading || (servicesQuery.data && servicesQuery.data.length > 0) ? (
        <section className="border-y border-white/10 bg-[#11100E] py-20 sm:py-28">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
              <div className="lg:col-span-4 lg:sticky lg:top-28 space-y-5">
                <EditorialReveal>
                  <div className="flex items-center gap-3 text-xs tracking-[0.24em] text-[#C9A24B] tabular-nums">
                    <span>02</span>
                    <span className="w-12 h-px bg-[#C9A24B]" aria-hidden="true" />
                  </div>
                </EditorialReveal>
                <MaskedHeadlineReveal delay={0.06}>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F1E6] leading-[1.16] text-balance">
                    {t('site:home.servicesTitle')}
                  </h2>
                </MaskedHeadlineReveal>
                <EditorialReveal delay={0.12}>
                  <p className="text-sm text-[#A8A39A] leading-relaxed">
                    {t('site:home.servicesSubtitle')}
                  </p>
                </EditorialReveal>
                <EditorialReveal delay={0.18} className="pt-2">
                  <Link
                    to={`/${lang}/services`}
                    className="group inline-flex items-center gap-2 text-sm font-medium text-[#C9A24B] hover:text-[#DDB864] transition-colors whitespace-nowrap"
                  >
                    <span>{t('site:home.viewAllServices')}</span>
                    <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-300 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
                  </Link>
                </EditorialReveal>
              </div>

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
                            delay={Math.min(idx * 0.07, 0.28)}
                            className="group relative p-7 sm:p-8 border-b border-white/10 sm:odd:border-e sm:odd:border-white/10 hover:bg-[#151515]/80 transition-colors duration-300 overflow-hidden"
                          >
                            <span
                              aria-hidden="true"
                              className="absolute inset-x-0 top-0 h-[1.5px] bg-[#C9A24B] scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-right ltr:origin-left"
                            />
                            <div className="flex items-center justify-between gap-4 mb-5">
                              <Icon
                                className="w-6 h-6 text-[#C9A24B] transition-transform duration-300 group-hover:scale-110"
                                strokeWidth={1.5}
                              />
                              <span className="text-xs tracking-[0.22em] text-[#A8A39A] tabular-nums">
                                {formatEditorialIndex(idx)}
                              </span>
                            </div>
                            <h3 className="font-display text-2xl font-bold text-[#F5F1E6] mb-2.5 group-hover:text-[#C9A24B] transition-colors">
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

      {/* 03. The Hotel Story — Parallax Magazine Editorial Spread */}
      {aboutText || homeQuery.data?.aboutImage ? (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <EditorialReveal>
                <div className="flex items-center gap-3 text-xs tracking-[0.24em] text-[#C9A24B] tabular-nums">
                  <span>03</span>
                  <span className="w-12 h-px bg-[#C9A24B]" aria-hidden="true" />
                </div>
              </EditorialReveal>
              <MaskedHeadlineReveal delay={0.06}>
                <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#F5F1E6] leading-[1.15] text-balance">
                  {aboutTitle}
                </h2>
              </MaskedHeadlineReveal>
              <HairlineRule className="max-w-[120px]" gold delay={0.12} />
              {aboutText ? (
                <EditorialReveal delay={0.16}>
                  <p className="text-base text-[#D5CFC2] leading-[1.95] whitespace-pre-line max-w-prose">
                    {aboutText}
                  </p>
                </EditorialReveal>
              ) : null}
              <EditorialReveal delay={0.22} className="pt-3">
                <Link
                  to={`/${lang}/about`}
                  className="group inline-flex items-center gap-2.5 text-sm font-medium text-[#C9A24B] hover:text-[#DDB864] transition-colors"
                >
                  <span>{t('site:home.readMoreAbout')}</span>
                  <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-300 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
                </Link>
              </EditorialReveal>
            </div>

            <div className="lg:col-span-6">
              <CurtainImageReveal delay={0.1} className="h-full">
                <div className="group relative h-full min-h-[360px] sm:min-h-[480px] p-3 border border-white/10 bg-[#151515]">
                  <CornerBrackets />
                  <ParallaxFrame className="w-full h-full min-h-[336px] sm:min-h-[456px]">
                    {homeQuery.data?.aboutImage ? (
                      <HotelImage
                        image={homeQuery.data.aboutImage}
                        alt={aboutTitle}
                        defaultWidth={1200}
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={atriumFallbackImg}
                        alt={aboutTitle}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </ParallaxFrame>
                </div>
              </CurtainImageReveal>
            </div>
          </div>
        </section>
      ) : null}

      {/* 04. Guest Impressions — Interactive Animated Pull-Quote Stage */}
      {approvedReviews.length > 0 && leadReview ? (
        <section className="border-t border-white/10 bg-[#11100E] py-20 sm:py-28">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-3">
                <EditorialReveal>
                  <div className="flex items-center gap-3 text-xs tracking-[0.24em] text-[#C9A24B] tabular-nums">
                    <span>04</span>
                    <span className="w-12 h-px bg-[#C9A24B]" aria-hidden="true" />
                  </div>
                </EditorialReveal>
                <MaskedHeadlineReveal delay={0.05}>
                  <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#F5F1E6] leading-[1.15]">
                    {t('site:home.reviewsTitle')}
                  </h2>
                </MaskedHeadlineReveal>
                <EditorialReveal delay={0.1}>
                  <p className="text-sm text-[#A8A39A]">{t('site:home.reviewsSubtitle')}</p>
                </EditorialReveal>
              </div>
              <EditorialReveal delay={0.12}>
                <Link
                  to={`/${lang}/reviews`}
                  className="group inline-flex items-center gap-2 text-sm font-medium text-[#C9A24B] hover:text-[#DDB864] transition-colors whitespace-nowrap"
                >
                  <span>{t('site:home.viewAllReviews')}</span>
                  <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-300 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
                </Link>
              </EditorialReveal>
            </div>

            <EditorialReveal>
              <div className="border-y border-white/10 py-10 sm:py-14 px-2 sm:px-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
                  <div className="lg:col-span-10">
                    <AnimatePresence mode="wait">
                      <motion.article
                        key={leadReview.id}
                        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReduced ? undefined : { opacity: 0, y: -10 }}
                        transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
                        className="space-y-6"
                      >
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
                          className="font-display text-2xl sm:text-3xl lg:text-4xl text-[#F5F1E6] leading-[1.5]"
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
                      </motion.article>
                    </AnimatePresence>
                  </div>

                  {approvedReviews.length > 1 ? (
                    <div className="lg:col-span-2 flex items-center lg:justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveReviewIdx(
                            (prev) => (prev - 1 + approvedReviews.length) % approvedReviews.length,
                          )
                        }
                        aria-label={t('common:back')}
                        className="p-2.5 border border-white/15 text-[#F5F1E6] hover:border-[#C9A24B] hover:text-[#C9A24B] transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4 ltr:rotate-180" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveReviewIdx((prev) => (prev + 1) % approvedReviews.length)
                        }
                        aria-label="Next"
                        className="p-2.5 border border-white/15 text-[#F5F1E6] hover:border-[#C9A24B] hover:text-[#C9A24B] transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4 ltr:rotate-180" />
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </EditorialReveal>
          </div>
        </section>
      ) : null}

      {/* 05. Arrival & Location — Architectural Map & Concierge Desk */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-28">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-3">
            <EditorialReveal>
              <div className="flex items-center gap-3 text-xs tracking-[0.24em] text-[#C9A24B] tabular-nums">
                <span>05</span>
                <span className="w-12 h-px bg-[#C9A24B]" aria-hidden="true" />
              </div>
            </EditorialReveal>
            <MaskedHeadlineReveal delay={0.05}>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#F5F1E6]">
                {t('site:home.locationTitle')}
              </h2>
            </MaskedHeadlineReveal>
            <EditorialReveal delay={0.1}>
              <p className="text-sm text-[#A8A39A]">
                {address || t('site:home.locationSubtitle')}
              </p>
            </EditorialReveal>
          </div>
          <EditorialReveal delay={0.12}>
            <Link
              to={`/${lang}/contact`}
              className="group inline-flex items-center gap-2 text-sm font-medium text-[#C9A24B] hover:text-[#DDB864] transition-colors whitespace-nowrap"
            >
              <span>{t('site:home.contactUs')}</span>
              <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-300 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
            </Link>
          </EditorialReveal>
        </div>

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
            <div className="group relative h-full bg-[#151515] border border-white/10 hover:border-[#C9A24B]/35 transition-colors p-7 sm:p-8 flex flex-col justify-between gap-6">
              <CornerBrackets />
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
