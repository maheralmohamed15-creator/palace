import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import { listApprovedPublicReviews } from '@/src/features/reviews/reviews.public.repository';
import { ReviewForm } from '@/src/features/reviews/components/ReviewForm';
import { QueryState } from '@/src/shared/components/QueryState';
import { SeoHead } from '@/src/shared/components/SeoHead';
import {
  EditorialReveal,
  PageHeroBanner,
  formatEditorialIndex,
} from '@/src/shared/components/EditorialMotion';
import { useLang } from '@/src/shared/hooks/useLang';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { formatDateShort, formatNumberLatin } from '@/src/shared/lib/format';

export default function ReviewsPage() {
  const { t } = useTranslation(['common', 'site']);
  const lang = useLang();
  const localize = useLocalized();
  const { settings } = useHotelSettings();
  const hotelName = localize(settings?.name) || t('common:appNameFallback');

  const reviewsQuery = useQuery({
    queryKey: ['reviews', 'approved', 'public'],
    queryFn: listApprovedPublicReviews,
  });

  const stats = useMemo(() => {
    const list = reviewsQuery.data ?? [];
    if (list.length === 0) return null;
    const avg = list.reduce((sum, item) => sum + item.rating, 0) / list.length;
    return {
      count: list.length,
      average: avg.toFixed(1),
    };
  }, [reviewsQuery.data]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <SeoHead
        title={`${t('site:reviews.title')} | ${hotelName}`}
        description={t('site:reviews.subtitle')}
        lang={lang}
        pathWithoutLang="reviews"
        ogImage={settings?.heroImage?.url}
      />

      <PageHeroBanner
        indexLabel="04"
        title={t('site:reviews.title')}
        subtitle={t('site:reviews.subtitle')}
        aside={
          stats ? (
            <div className="inline-flex items-baseline gap-4">
              <span className="font-display text-4xl sm:text-5xl font-bold text-[#C9A24B] tabular-nums">
                {stats.average}
              </span>
              <div className="text-start text-xs text-[#A8A39A] space-y-0.5">
                <div className="flex items-center gap-0.5 text-[#C9A24B]" aria-hidden="true">
                  {'★★★★★'}
                </div>
                <p className="tabular-nums">
                  {formatNumberLatin(stats.count)} {t('site:nav.reviews')}
                </p>
              </div>
            </div>
          ) : null
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-7">
          <QueryState
            isLoading={reviewsQuery.isLoading}
            isError={reviewsQuery.isError}
            error={reviewsQuery.error}
            data={reviewsQuery.data}
            isEmpty={(list) => list.length === 0}
            onRetry={() => void reviewsQuery.refetch()}
            emptyTitle={t('site:reviews.emptyTitle')}
            emptyDescription={t('site:reviews.emptyDescription')}
          >
            {(reviews) => (
              <div className="divide-y divide-white/10 border-y border-white/10">
                {reviews.map((review, idx) => (
                  <EditorialReveal key={review.id} delay={Math.min(idx * 0.06, 0.24)}>
                    <article className="py-8 sm:py-9 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <span className="text-xs tracking-[0.2em] text-[#A8A39A] tabular-nums">
                            {formatEditorialIndex(idx)}
                          </span>
                          <div
                            className="flex items-center gap-1"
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
                        </div>

                        <div className="flex items-center gap-2 text-xs text-[#A8A39A]">
                          <span>
                            {review.lang === 'ar'
                              ? t('site:reviews.langBadgeAr')
                              : t('site:reviews.langBadgeEn')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatDateShort(review.createdAt, lang)}
                          </span>
                        </div>
                      </div>

                      <p
                        dir={review.lang === 'ar' ? 'rtl' : 'ltr'}
                        className={
                          idx === 0
                            ? 'font-display text-xl sm:text-2xl text-[#F5F1E6] leading-relaxed whitespace-pre-line'
                            : 'text-sm sm:text-base text-[#D5CFC2] leading-relaxed whitespace-pre-line'
                        }
                      >
                        {review.text}
                      </p>

                      <p className="text-xs font-semibold tracking-wide text-[#C9A24B]">
                        {review.name}
                      </p>
                    </article>
                  </EditorialReveal>
                ))}
              </div>
            )}
          </QueryState>
        </div>

        <EditorialReveal delay={0.1} className="lg:col-span-5 lg:sticky lg:top-28">
          <ReviewForm />
        </EditorialReveal>
      </div>
    </div>
  );
}
