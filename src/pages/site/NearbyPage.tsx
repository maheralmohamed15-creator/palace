import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ExternalLink, MapPin } from 'lucide-react';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import { listPublicNearby } from '@/src/features/nearby/nearby.public.repository';
import { QueryState } from '@/src/shared/components/QueryState';
import { SeoHead } from '@/src/shared/components/SeoHead';
import {
  EditorialReveal,
  PageHeroBanner,
  formatEditorialIndex,
} from '@/src/shared/components/EditorialMotion';
import { useLang } from '@/src/shared/hooks/useLang';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { sanitizeUrl } from '@/src/shared/lib/sanitizeUrl';

export default function NearbyPage() {
  const { t } = useTranslation(['common', 'site']);
  const lang = useLang();
  const localize = useLocalized();
  const { settings } = useHotelSettings();
  const hotelName = localize(settings?.name) || t('common:appNameFallback');

  const nearbyQuery = useQuery({
    queryKey: ['nearby', 'public'],
    queryFn: listPublicNearby,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <SeoHead
        title={`${t('site:nearby.title')} | ${hotelName}`}
        description={t('site:nearby.subtitle')}
        lang={lang}
        pathWithoutLang="nearby"
      />

      <PageHeroBanner
        indexLabel="08"
        title={t('site:nearby.title')}
        subtitle={t('site:nearby.subtitle')}
      />

      <QueryState
        isLoading={nearbyQuery.isLoading}
        isError={nearbyQuery.isError}
        error={nearbyQuery.error}
        data={nearbyQuery.data}
        isEmpty={(list) => list.length === 0}
        onRetry={() => void nearbyQuery.refetch()}
        emptyTitle={t('site:nearby.emptyTitle')}
        emptyDescription={t('site:nearby.emptyDescription')}
      >
        {(places) => (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {places.map((place, idx) => {
              const distance = localize(place.distance);
              const safeMap = sanitizeUrl(place.mapUrl);
              return (
                <EditorialReveal key={place.id} delay={Math.min((idx % 3) * 0.08, 0.24)}>
                  <article className="group h-full p-7 bg-[#151515] border border-white/10 hover:border-[#C9A24B]/45 transition-colors flex flex-col justify-between gap-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-4 text-xs">
                        <span className="tracking-[0.22em] text-[#A8A39A] tabular-nums">
                          {formatEditorialIndex(idx)}
                        </span>
                        {distance ? (
                          <span className="text-[#C9A24B] whitespace-nowrap shrink-0 tabular-nums">
                            {distance}
                          </span>
                        ) : null}
                      </div>

                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F1E6] leading-snug">
                        {localize(place.name)}
                      </h2>

                      {localize(place.description) ? (
                        <p className="text-sm text-[#A8A39A] leading-relaxed">
                          {localize(place.description)}
                        </p>
                      ) : null}
                    </div>

                    {safeMap ? (
                      <a
                        href={safeMap}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-xs font-medium text-[#C9A24B] hover:text-[#DDB864] transition-colors pt-4 border-t border-white/10"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{t('site:nearby.viewOnMap')}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : null}
                  </article>
                </EditorialReveal>
              );
            })}
          </div>
        )}
      </QueryState>
    </div>
  );
}
