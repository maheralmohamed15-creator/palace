import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import { listPublicServices } from '@/src/features/services/services.public.repository';
import { WhatsAppButton } from '@/src/features/booking/components/WhatsAppButton';
import { QueryState } from '@/src/shared/components/QueryState';
import { SeoHead } from '@/src/shared/components/SeoHead';
import {
  EditorialReveal,
  PageHeroBanner,
  formatEditorialIndex,
} from '@/src/shared/components/EditorialMotion';
import { useLang } from '@/src/shared/hooks/useLang';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { getServiceIcon } from '@/src/shared/lib/serviceIcons';
import { formatNumberLatin } from '@/src/shared/lib/format';

export default function ServicesPage() {
  const { t } = useTranslation(['common', 'site']);
  const lang = useLang();
  const localize = useLocalized();
  const { settings } = useHotelSettings();
  const hotelName = localize(settings?.name) || t('common:appNameFallback');

  const servicesQuery = useQuery({
    queryKey: ['services', 'public'],
    queryFn: listPublicServices,
  });

  const totalCount = servicesQuery.data?.length ?? 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-16">
      <SeoHead
        title={`${t('site:services.title')} | ${hotelName}`}
        description={t('site:services.subtitle')}
        lang={lang}
        pathWithoutLang="services"
        ogImage={settings?.heroImage?.url}
      />

      <PageHeroBanner
        indexLabel="02"
        title={t('site:services.title')}
        subtitle={t('site:services.subtitle')}
        aside={
          totalCount > 0 ? (
            <div className="inline-flex items-baseline gap-3">
              <span className="font-display text-4xl font-bold text-[#C9A24B] tabular-nums">
                {formatNumberLatin(totalCount)}
              </span>
              <span className="text-xs text-[#A8A39A]">{t('site:nav.services')}</span>
            </div>
          ) : null
        }
      />

      <QueryState
        isLoading={servicesQuery.isLoading}
        isError={servicesQuery.isError}
        error={servicesQuery.error}
        data={servicesQuery.data}
        isEmpty={(list) => list.length === 0}
        onRetry={() => void servicesQuery.refetch()}
        emptyTitle={t('site:services.emptyTitle')}
        emptyDescription={t('site:services.emptyDescription')}
      >
        {(services) => (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-white/10">
            {services.map((service, idx) => {
              const Icon = getServiceIcon(service.icon);
              return (
                <EditorialReveal
                  key={service.id}
                  delay={Math.min((idx % 3) * 0.08, 0.24)}
                  className="group p-7 sm:p-9 border-b border-white/10 md:odd:border-e lg:odd:border-e-0 lg:border-e lg:[&:nth-child(3n)]:border-e-0 border-white/10 hover:bg-[#151515]/80 transition-colors duration-300"
                >
                  <article className="space-y-5">
                    <div className="flex items-center justify-between gap-4">
                      <Icon
                        className="w-7 h-7 text-[#C9A24B] transition-transform duration-300 group-hover:scale-110"
                        strokeWidth={1.45}
                      />
                      <span className="text-xs tracking-[0.22em] text-[#A8A39A] tabular-nums">
                        {formatEditorialIndex(idx)}
                      </span>
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F1E6] leading-snug">
                      {localize(service.name)}
                    </h2>
                    {localize(service.description) ? (
                      <p className="text-sm text-[#A8A39A] leading-relaxed">
                        {localize(service.description)}
                      </p>
                    ) : null}
                  </article>
                </EditorialReveal>
              );
            })}
          </div>
        )}
      </QueryState>

      {settings?.whatsapp ? (
        <EditorialReveal>
          <div className="p-8 sm:p-10 bg-[#151515] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F1E6]">
                {hotelName}
              </h2>
              <p className="text-sm text-[#A8A39A]">{t('site:services.subtitle')}</p>
            </div>
            <WhatsAppButton label={t('site:hero.bookViaWhatsApp')} />
          </div>
        </EditorialReveal>
      ) : null}
    </div>
  );
}
