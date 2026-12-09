import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Menu, X, WifiOff, ArrowUpLeft } from 'lucide-react';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import { WhatsAppButton } from '@/src/features/booking/components/WhatsAppButton';
import { BookingModalProvider } from '@/src/features/booking/BookingModalContext';
import { HotelImage } from '@/src/shared/components/HotelImage';
import {
  PageTransition,
  ScrollProgressBar,
  formatEditorialIndex,
} from '@/src/shared/components/EditorialMotion';
import { ErrorBoundary } from '@/src/shared/errors/ErrorBoundary';
import { useLang } from '@/src/shared/hooks/useLang';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { useOnlineStatus } from '@/src/shared/hooks/useOnlineStatus';
import { sanitizePhoneHref, sanitizeUrl } from '@/src/shared/lib/sanitizeUrl';
import { cn } from '@/src/shared/lib/cn';

export function SiteLayout() {
  const { t } = useTranslation(['common', 'site']);
  const lang = useLang();
  const localize = useLocalized();
  const { settings } = useHotelSettings();
  const isOnline = useOnlineStatus();
  const location = useLocation();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const isHome = location.pathname === `/${lang}` || location.pathname === `/${lang}/`;

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen]);

  const hotelName = localize(settings?.name) || t('common:appNameFallback');
  const faqEnabled = settings?.sections?.faq === true;
  const nearbyEnabled = settings?.sections?.nearby === true;

  const primaryNav = [
    { to: `/${lang}`, label: t('site:nav.home'), end: true },
    { to: `/${lang}/rooms`, label: t('site:nav.rooms') },
    { to: `/${lang}/services`, label: t('site:nav.services') },
    { to: `/${lang}/gallery`, label: t('site:nav.gallery') },
    { to: `/${lang}/reviews`, label: t('site:nav.reviews') },
    { to: `/${lang}/about`, label: t('site:nav.about') },
    { to: `/${lang}/contact`, label: t('site:nav.contact') },
    ...(faqEnabled ? [{ to: `/${lang}/faq`, label: t('site:nav.faq') }] : []),
    ...(nearbyEnabled ? [{ to: `/${lang}/nearby`, label: t('site:nav.nearby') }] : []),
  ];

  const handleToggleLanguage = () => {
    const targetLang = lang === 'ar' ? 'en' : 'ar';
    const nextPath = location.pathname.replace(/^\/(ar|en)(?=\/|$)/, `/${targetLang}`);
    setMobileMenuOpen(false);
    navigate(`${nextPath}${location.search}${location.hash}`);
  };

  const socialEntries = settings?.social
    ? (Object.entries(settings.social)
        .map(([key, val]) => [key, sanitizeUrl(val)] as const)
        .filter(([, url]) => Boolean(url)) as [string, string][])
    : [];

  const phoneHref = sanitizePhoneHref(settings?.phone);
  const address = localize(settings?.address);

  return (
    <BookingModalProvider>
      <div className="theme-site min-h-screen flex flex-col bg-[#0B0B0B] text-[#F5F1E6]">
      {!isOnline ? (
        <div
          role="status"
          className="bg-[#1D1B18] border-b border-[#C9A24B]/30 px-4 py-2 text-xs text-[#F5F1E6] flex items-center justify-center gap-2 z-40"
        >
          <WifiOff className="w-3.5 h-3.5 text-[#C9A24B]" />
          <span>{t('common:offlineBanner')}</span>
        </div>
      ) : null}

      <header
        className={cn(
          'z-30 transition-colors duration-300',
          isHome ? 'fixed top-0 inset-x-0' : 'sticky top-0',
          isScrolled || !isHome || mobileMenuOpen
            ? 'bg-[#0B0B0B]/92 backdrop-blur-md border-b border-white/10'
            : 'bg-gradient-to-b from-[#0B0B0B]/85 via-[#0B0B0B]/40 to-transparent border-b border-transparent',
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand Wordmark / Logo */}
          <Link
            to={`/${lang}`}
            className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C9A24B]"
          >
            {settings?.logo ? (
              <HotelImage
                image={settings.logo}
                alt={hotelName}
                defaultWidth={200}
                sizes="120px"
                priority
                className="h-9 w-auto object-contain"
              />
            ) : (
              <span className="font-display text-xl sm:text-2xl font-bold tracking-wide text-[#F5F1E6]">
                {hotelName}
              </span>
            )}
          </Link>

          {/* Zone 2: Clean Single-Line Typography Navigation */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-7 text-sm text-[#D5CFC2]"
          >
            {primaryNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'group relative py-1.5 transition-colors whitespace-nowrap shrink-0',
                    isActive ? 'text-[#F5F1E6]' : 'text-[#A8A39A] hover:text-[#F5F1E6]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    {isActive ? (
                      <motion.span
                        layoutId={prefersReduced ? undefined : 'nav-active-bar'}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-px bg-[#C9A24B]"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-px bg-[#C9A24B]/60 scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-right ltr:origin-left"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Language Switcher + Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <button
              type="button"
              onClick={handleToggleLanguage}
              data-testid="lang-switcher"
              className="px-2.5 py-1.5 text-xs font-medium tracking-wide text-[#A8A39A] hover:text-[#C9A24B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('common:switchLanguage')}
            </button>

            <div className="hidden sm:block">
              <WhatsAppButton
                label={t('site:nav.bookNow')}
                className="px-5 py-2.5 text-xs"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? t('site:nav.closeMenu') : t('site:nav.openMenu')}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2.5 border border-white/15 text-[#F5F1E6] hover:border-[#C9A24B] hover:text-[#C9A24B] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <ScrollProgressBar />
      </header>

      {/* Full-Screen Editorial Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen ? (
          <motion.div
            key="mobile-drawer"
            initial={prefersReduced ? false : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden fixed inset-0 top-16 z-20 bg-[#0B0B0B]/98 backdrop-blur-xl overflow-y-auto px-6 py-8 flex flex-col justify-between"
          >
            <nav aria-label="Mobile" className="divide-y divide-white/10 border-y border-white/10">
              {primaryNav.map((item, idx) => (
                <motion.div
                  key={item.to}
                  initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: prefersReduced ? 0 : idx * 0.04,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-baseline justify-between py-4 transition-colors',
                        isActive ? 'text-[#C9A24B]' : 'text-[#F5F1E6] hover:text-[#C9A24B]',
                      )
                    }
                  >
                    <span className="font-display text-2xl font-bold">{item.label}</span>
                    <span className="text-xs text-[#A8A39A] tabular-nums tracking-widest">
                      {formatEditorialIndex(idx)}
                    </span>
                  </NavLink>
                </motion.div>
              ))}
            </nav>

            <div className="pt-8 space-y-5">
              <WhatsAppButton label={t('site:nav.bookNow')} className="w-full" />
              {phoneHref && settings?.phone ? (
                <div className="flex items-center justify-between text-xs text-[#A8A39A] pt-2 border-t border-white/10">
                  <span>{t('site:contact.phone')}</span>
                  <a href={phoneHref} dir="ltr" className="text-[#F5F1E6] tabular-nums">
                    {settings.phone}
                  </a>
                </div>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <main className="flex-1">
        <ErrorBoundary key={location.pathname} variant="site">
          <PageTransition routeKey={location.pathname}>
            <Outlet />
          </PageTransition>
        </ErrorBoundary>
      </main>

      {/* Editorial Luxury Footer */}
      <footer className="border-t border-white/10 bg-[#0F0F0F] mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-14 border-b border-white/10">
            {/* Brand & Architectural Identity */}
            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-3">
                <div className="w-10 h-px bg-[#C9A24B]" aria-hidden="true" />
                <p className="font-display text-3xl sm:text-4xl font-bold text-[#F5F1E6] leading-tight">
                  {hotelName}
                </p>
                {settings?.stars ? (
                  <p className="text-xs text-[#C9A24B] tracking-[0.25em]">
                    {'★'.repeat(settings.stars)}
                  </p>
                ) : null}
              </div>

              {address ? (
                <p className="text-sm text-[#A8A39A] leading-relaxed max-w-sm">{address}</p>
              ) : null}
              {settings?.plusCode ? (
                <p className="text-xs text-[#A8A39A] tabular-nums" dir="ltr">
                  {settings.plusCode}
                </p>
              ) : null}

              {settings?.whatsapp ? (
                <div className="pt-2">
                  <WhatsAppButton
                    label={t('site:nav.bookNow')}
                    variant="outline"
                    className="px-5 py-2.5 text-xs"
                  />
                </div>
              ) : null}
            </div>

            {/* Navigation Columns */}
            <div className="lg:col-span-3 space-y-4">
              <h4 className="text-xs font-semibold tracking-[0.18em] text-[#C9A24B]">
                {t('site:footer.quickLinks')}
              </h4>
              <ul className="space-y-2.5 text-sm text-[#A8A39A]">
                {primaryNav.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="inline-flex items-center gap-1.5 hover:text-[#F5F1E6] transition-colors"
                    >
                      <span>{item.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Concierge & Contact Details */}
            <div className="lg:col-span-4 space-y-4">
              <h4 className="text-xs font-semibold tracking-[0.18em] text-[#C9A24B]">
                {t('site:footer.contactInfo')}
              </h4>
              <div className="divide-y divide-white/10 border-y border-white/10 text-sm">
                {phoneHref && settings?.phone ? (
                  <div className="py-3 flex items-center justify-between gap-4">
                    <span className="text-xs text-[#A8A39A]">{t('site:contact.phone')}</span>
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
                  <div className="py-3 flex items-center justify-between gap-4">
                    <span className="text-xs text-[#A8A39A]">{t('site:contact.email')}</span>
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
                  <div className="py-3 flex items-center justify-between gap-4">
                    <span className="text-xs text-[#A8A39A]">{t('site:contact.checkInOut')}</span>
                    <span className="text-xs text-[#F5F1E6] tabular-nums">
                      {settings.checkIn ? `${t('site:contact.checkIn')}: ${settings.checkIn}` : ''}
                      {settings.checkIn && settings.checkOut ? ' · ' : ''}
                      {settings.checkOut ? `${t('site:contact.checkOut')}: ${settings.checkOut}` : ''}
                    </span>
                  </div>
                ) : null}
              </div>

              {socialEntries.length > 0 ? (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-[#A8A39A]">
                  {socialEntries.map(([network, url]) => (
                    <a
                      key={network}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 capitalize hover:text-[#C9A24B] transition-colors"
                    >
                      <span>{network}</span>
                      <ArrowUpLeft className="w-3 h-3 ltr:rotate-90" />
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#A8A39A]">
            <p>
              © {new Date().getFullYear()} {hotelName}. {t('site:footer.rights')}
            </p>
            <Link to="/admin" className="hover:text-[#C9A24B] transition-colors">
              {t('site:footer.adminLink')}
            </Link>
          </div>
        </div>
      </footer>

        <WhatsAppButton label={t('site:floatingWhatsApp')} variant="floating" />
      </div>
    </BookingModalProvider>
  );
}
