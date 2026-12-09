import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  BedDouble,
  Images,
  ConciergeBell,
  MessageSquareQuote,
  Mail,
  MousePointerClick,
  FileText,
  HelpCircle,
  MapPin,
  Settings,
  Users,
  History,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Globe,
} from 'lucide-react';
import { useAuth } from '@/src/features/auth/AuthProvider';
import { hasCapability, type Capability } from '@/src/domain/permissions';
import { countNewMessages } from '@/src/features/messages/messages.admin.repository';
import { MESSAGES_BADGE_REFETCH_MS } from '@/src/app/config/constants';
import { ErrorBoundary } from '@/src/shared/errors/ErrorBoundary';
import { SeoHead } from '@/src/shared/components/SeoHead';
import { useLang } from '@/src/shared/hooks/useLang';
import { saveLang } from '@/src/i18n';
import { cn } from '@/src/shared/lib/cn';

interface NavItem {
  to: string;
  labelKey: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  capability?: Capability;
  badgeCount?: number;
}

export function AdminLayout() {
  const { t, i18n } = useTranslation(['admin', 'common']);
  const lang = useLang();
  const { profile, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const canReadMessages = hasCapability(role, 'messages.read');

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  // Close mobile drawer cleanly after route transitions and reset viewport scroll
  useEffect(() => {
    setSidebarOpen(false);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  const newMessagesQuery = useQuery({
    queryKey: ['admin', 'messages', 'newCount'],
    queryFn: countNewMessages,
    enabled: canReadMessages,
    refetchInterval: MESSAGES_BADGE_REFETCH_MS,
    staleTime: 0,
  });

  const rawNavItems: NavItem[] = [
    { to: '/admin', labelKey: 'admin:nav.dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/rooms', labelKey: 'admin:nav.rooms', icon: BedDouble, capability: 'rooms.write' },
    { to: '/admin/gallery', labelKey: 'admin:nav.gallery', icon: Images, capability: 'gallery.write' },
    { to: '/admin/services', labelKey: 'admin:nav.services', icon: ConciergeBell, capability: 'services.write' },
    { to: '/admin/reviews', labelKey: 'admin:nav.reviews', icon: MessageSquareQuote, capability: 'reviews.moderate' },
    {
      to: '/admin/messages',
      labelKey: 'admin:nav.messages',
      icon: Mail,
      capability: 'messages.read',
      badgeCount: newMessagesQuery.data ?? 0,
    },
    { to: '/admin/booking-log', labelKey: 'admin:nav.bookingLog', icon: MousePointerClick, capability: 'bookingClicks.read' },
    { to: '/admin/pages', labelKey: 'admin:nav.pages', icon: FileText, capability: 'pages.write' },
    { to: '/admin/faq', labelKey: 'admin:nav.faq', icon: HelpCircle, capability: 'faq.write' },
    { to: '/admin/nearby', labelKey: 'admin:nav.nearby', icon: MapPin, capability: 'nearby.write' },
    { to: '/admin/settings', labelKey: 'admin:nav.settings', icon: Settings, capability: 'settings.write' },
    { to: '/admin/users', labelKey: 'admin:nav.users', icon: Users, capability: 'users.manage' },
    { to: '/admin/activity', labelKey: 'admin:nav.activity', icon: History, capability: 'activity.read' },
  ];

  const navItems = rawNavItems.filter(
    (item) => !item.capability || hasCapability(role, item.capability),
  );

  const toggleLanguage = () => {
    const next = lang === 'ar' ? 'en' : 'ar';
    void i18n.changeLanguage(next);
    document.documentElement.lang = next;
    document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
    saveLang(next);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-e border-[#E5E1D8]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#E5E1D8]">
        <Link to="/admin" className="font-display text-lg font-bold text-[#1A1A1A] truncate">
          {t('admin:brand')}
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label={t('common:close')}
          className="lg:hidden p-1.5 text-[#656058] hover:text-[#1A1A1A] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5" aria-label="Admin Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => {
                if (location.pathname === item.to) {
                  setSidebarOpen(false);
                }
              }}
              className={({ isActive }) =>
                cn(
                  'flex items-center justify-between gap-2.5 px-3 py-2.5 text-sm transition-colors',
                  isActive
                    ? 'bg-[#F7F6F3] text-[#1A1A1A] font-semibold border border-[#E5E1D8]'
                    : 'text-[#656058] hover:bg-[#F7F6F3]/70 hover:text-[#1A1A1A] border border-transparent',
                )
              }
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0 text-[#9B7727]" />
                <span className="truncate">{t(item.labelKey)}</span>
              </span>
              {item.badgeCount && item.badgeCount > 0 ? (
                <span className="text-xs font-semibold tabular-nums text-[#9B7727] shrink-0">
                  ({item.badgeCount})
                </span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#E5E1D8] space-y-1">
        <Link
          to={`/${lang}`}
          className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#656058] hover:text-[#1A1A1A] transition-colors"
        >
          <ExternalLink className="w-4 h-4 shrink-0" />
          <span>{t('admin:nav.viewSite')}</span>
        </Link>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-red-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>{t('admin:nav.logout')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="theme-admin min-h-screen bg-[#F7F6F3] text-[#1A1A1A] flex">
      <SeoHead title={t('admin:brand')} lang={lang} noIndex />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[82vw] h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label={t('common:close')}
            onClick={() => setSidebarOpen(false)}
            className="flex-1 bg-black/40"
          />
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-[#E5E1D8] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Menu"
              className="lg:hidden p-2 text-[#1A1A1A] hover:bg-[#F7F6F3] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1A1A1A] truncate">
                {profile?.name || profile?.email}
              </p>
              <p className="text-xs text-[#656058]">
                {role ? t(`common:roles.${role}`) : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E1D8] bg-[#F7F6F3] hover:bg-[#ECEAE4] text-[#1A1A1A] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 text-[#9B7727]" />
            <span>{t('common:switchLanguage')}</span>
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <ErrorBoundary key={location.pathname} variant="admin">
            <Suspense
              fallback={
                <div className="min-h-[40vh] flex items-center justify-center p-8">
                  <div className="w-7 h-7 border-2 border-[#C9A24B] border-t-transparent rounded-full animate-spin" />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
