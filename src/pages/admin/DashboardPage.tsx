import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Mail, MessageSquareQuote, MousePointerClick, ArrowLeft } from 'lucide-react';
import { useAuth, useCan } from '@/src/features/auth/AuthProvider';
import { countNewMessages } from '@/src/features/messages/messages.admin.repository';
import { countPendingReviews } from '@/src/features/reviews/reviews.admin.repository';
import { countBookingClicksLast7Days } from '@/src/features/booking/booking.admin.repository';
import { formatNumberLatin } from '@/src/shared/lib/format';

export default function DashboardPage() {
  const { t } = useTranslation(['admin', 'common']);
  const { profile } = useAuth();

  const canReadMessages = useCan('messages.read');
  const canModerateReviews = useCan('reviews.moderate');
  const canReadBookings = useCan('bookingClicks.read');
  const canWriteRooms = useCan('rooms.write');
  const canWriteSettings = useCan('settings.write');

  // Query each KPI ONLY when the active role has permission (Architecture C6)
  const newMessagesQuery = useQuery({
    queryKey: ['admin', 'messages', 'newCount'],
    queryFn: countNewMessages,
    enabled: canReadMessages,
    staleTime: 0,
  });

  const pendingReviewsQuery = useQuery({
    queryKey: ['admin', 'reviews', 'pendingCount'],
    queryFn: countPendingReviews,
    enabled: canModerateReviews,
    staleTime: 0,
  });

  const bookingClicksQuery = useQuery({
    queryKey: ['admin', 'bookingClicks', 'last7dCount'],
    queryFn: countBookingClicksLast7Days,
    enabled: canReadBookings,
    staleTime: 0,
  });

  const cards = [
    canReadMessages && {
      key: 'messages',
      label: t('admin:dashboard.newMessages'),
      value: newMessagesQuery.data,
      loading: newMessagesQuery.isLoading,
      icon: Mail,
      to: '/admin/messages',
    },
    canModerateReviews && {
      key: 'reviews',
      label: t('admin:dashboard.pendingReviews'),
      value: pendingReviewsQuery.data,
      loading: pendingReviewsQuery.isLoading,
      icon: MessageSquareQuote,
      to: '/admin/reviews',
    },
    canReadBookings && {
      key: 'bookings',
      label: t('admin:dashboard.bookingClicks7d'),
      value: bookingClicksQuery.data,
      loading: bookingClicksQuery.isLoading,
      icon: MousePointerClick,
      to: '/admin/booking-log',
    },
  ].filter(Boolean) as {
    key: string;
    label: string;
    value: number | undefined;
    loading: boolean;
    icon: typeof Mail;
    to: string;
  }[];

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-display text-3xl font-bold text-[#1A1A1A]">
          {t('admin:dashboard.title')}
        </h1>
        <p className="text-sm text-[#656058]">
          {t('admin:dashboard.welcome', { name: profile?.name || profile?.email || '' })}
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.key}
              className="bg-white border border-[#E5E1D8] p-6 flex flex-col justify-between gap-5"
            >
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-medium text-[#656058]">{card.label}</span>
                <Icon className="w-5 h-5 text-[#9B7727]" />
              </div>
              <div className="flex items-end justify-between gap-4">
                {card.loading ? (
                  <div className="h-9 w-16 bg-[#ECEAE4] animate-pulse" />
                ) : (
                  <span className="text-3xl font-bold text-[#1A1A1A] tabular-nums">
                    {formatNumberLatin(card.value ?? 0)}
                  </span>
                )}
                <Link
                  to={card.to}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#9B7727] hover:text-[#1A1A1A] transition-colors"
                >
                  <span>{t('admin:dashboard.openSection')}</span>
                  <ArrowLeft className="w-3.5 h-3.5 ltr:rotate-180" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      <section className="bg-white border border-[#E5E1D8] p-6 space-y-4">
        <h2 className="text-base font-bold text-[#1A1A1A]">{t('admin:dashboard.quickActions')}</h2>
        <div className="flex flex-wrap gap-3">
          {canWriteRooms ? (
            <Link
              to="/admin/rooms/new"
              className="px-4 py-2 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-colors"
            >
              {t('admin:rooms.addRoom')}
            </Link>
          ) : null}
          {canReadMessages ? (
            <Link
              to="/admin/messages"
              className="px-4 py-2 text-sm font-medium border border-[#E5E1D8] text-[#1A1A1A] hover:bg-[#F7F6F3] transition-colors"
            >
              {t('admin:nav.messages')}
            </Link>
          ) : null}
          {canModerateReviews ? (
            <Link
              to="/admin/reviews"
              className="px-4 py-2 text-sm font-medium border border-[#E5E1D8] text-[#1A1A1A] hover:bg-[#F7F6F3] transition-colors"
            >
              {t('admin:nav.reviews')}
            </Link>
          ) : null}
          {canWriteSettings ? (
            <Link
              to="/admin/settings"
              className="px-4 py-2 text-sm font-medium border border-[#E5E1D8] text-[#1A1A1A] hover:bg-[#F7F6F3] transition-colors"
            >
              {t('admin:nav.settings')}
            </Link>
          ) : null}
        </div>
      </section>
    </div>
  );
}
