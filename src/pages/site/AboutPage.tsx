import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Expand } from 'lucide-react';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import { getPublicAboutContent } from '@/src/features/pages-content/pages-content.public.repository';
import { WhatsAppButton } from '@/src/features/booking/components/WhatsAppButton';
import { HotelImage } from '@/src/shared/components/HotelImage';
import { Lightbox } from '@/src/shared/components/Lightbox';
import { QueryState } from '@/src/shared/components/QueryState';
import { SeoHead } from '@/src/shared/components/SeoHead';
import {
  CornerBrackets,
  CurtainImageReveal,
  EditorialReveal,
  HairlineRule,
  PageHeroBanner,
  ParallaxFrame,
} from '@/src/shared/components/EditorialMotion';
import { useLang } from '@/src/shared/hooks/useLang';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { cn } from '@/src/shared/lib/cn';
import atriumFallbackImg from '@/src/assets/images/palace_about_atrium_1796855803728.jpg';

export default function AboutPage() {
  const { t } = useTranslation(['common', 'site']);
  const lang = useLang();
  const localize = useLocalized();
  const { settings } = useHotelSettings();
  const hotelName = localize(settings?.name) || t('common:appNameFallback');
  const address = localize(settings?.address);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const aboutQuery = useQuery({
    queryKey: ['pages', 'about', 'public'],
    queryFn: getPublicAboutContent,
  });

  const pageTitle = localize(aboutQuery.data?.title) || t('site:about.title');
  const hasFacts = Boolean(settings?.stars || settings?.checkIn || settings?.checkOut || address);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <SeoHead
        title={`${pageTitle} | ${hotelName}`}
        description={localize(aboutQuery.data?.body).slice(0, 160) || pageTitle}
        lang={lang}
        pathWithoutLang="about"
        ogImage={aboutQuery.data?.images[0]?.url ?? settings?.heroImage?.url}
      />

      <PageHeroBanner
        indexLabel="05"
        title={pageTitle}
        aside={
          settings?.stars ? (
            <div className="inline-flex items-center gap-3 text-xs text-[#C9A24B]">
              <span aria-hidden="true" className="tracking-[0.22em]">
                {'★'.repeat(settings.stars)}
              </span>
              <span className="text-[#A8A39A]">
                {t('common:starsLabel', { count: settings.stars })}
              </span>
            </div>
          ) : null
        }
      />

      <QueryState
        isLoading={aboutQuery.isLoading}
        isError={aboutQuery.isError}
        error={aboutQuery.error}
        data={aboutQuery.data}
        isEmpty={(content) =>
          !content || (!localize(content.body) && content.images.length === 0)
        }
        onRetry={() => void aboutQuery.refetch()}
        emptyTitle={t('site:about.emptyTitle')}
        emptyDescription={t('site:about.emptyDescription')}
      >
        {(content) => {
          const body = localize(content?.body);
          const images = content?.images ?? [];

          return (
            <div className="space-y-16 sm:space-y-20">
              {body ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                  <EditorialReveal className={cn(hasFacts ? 'lg:col-span-8' : 'lg:col-span-10')}>
                    <div className="max-w-prose space-y-6">
                      <HairlineRule className="max-w-[100px]" gold />
                      <div className="text-base sm:text-lg text-[#D5CFC2] leading-[1.95] whitespace-pre-line">
                        {body}
                      </div>
                    </div>
                  </EditorialReveal>

                  {hasFacts ? (
                    <EditorialReveal delay={0.1} className="lg:col-span-4 lg:sticky lg:top-28">
                      <aside className="group relative bg-[#151515] border border-white/10 p-7 space-y-5">
                        <CornerBrackets />
                        <h2 className="font-display text-2xl font-bold text-[#F5F1E6]">
                          {hotelName}
                        </h2>
                        <dl className="divide-y divide-white/10 border-y border-white/10 text-sm">
                          {settings?.stars ? (
                            <div className="py-3 flex items-center justify-between gap-4">
                              <dt className="text-xs text-[#A8A39A]">
                                {t('common:starsLabel', { count: settings.stars })}
                              </dt>
                              <dd className="text-xs text-[#C9A24B] tracking-[0.2em]">
                                {'★'.repeat(settings.stars)}
                              </dd>
                            </div>
                          ) : null}
                          {settings?.checkIn || settings?.checkOut ? (
                            <div className="py-3 flex items-center justify-between gap-4">
                              <dt className="text-xs text-[#A8A39A]">
                                {t('site:contact.checkInOut')}
                              </dt>
                              <dd className="text-xs text-[#F5F1E6] tabular-nums">
                                {settings.checkIn || '—'} · {settings.checkOut || '—'}
                              </dd>
                            </div>
                          ) : null}
                          {address ? (
                            <div className="py-3 space-y-1">
                              <dt className="text-xs text-[#A8A39A]">
                                {t('site:contact.address')}
                              </dt>
                              <dd className="text-xs text-[#D5CFC2] leading-relaxed">{address}</dd>
                            </div>
                          ) : null}
                        </dl>
                        {settings?.whatsapp ? (
                          <WhatsAppButton label={t('site:hero.bookViaWhatsApp')} className="w-full" />
                        ) : null}
                      </aside>
                    </EditorialReveal>
                  ) : null}
                </div>
              ) : null}

              {images.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-6">
                  {images.map((image, idx) => {
                    const isLead = images.length >= 3 && idx === 0;
                    return (
                      <CurtainImageReveal
                        key={`${image.publicId}-${idx}`}
                        delay={Math.min(idx * 0.08, 0.24)}
                        className={cn(isLead ? 'sm:col-span-2 lg:col-span-12' : 'lg:col-span-6')}
                      >
                        <button
                          type="button"
                          onClick={() => setLightboxIdx(idx)}
                          className="group relative block w-full p-2.5 border border-white/10 hover:border-[#C9A24B]/45 bg-[#151515] transition-colors cursor-pointer"
                        >
                          <CornerBrackets />
                          <ParallaxFrame
                            offsetPercent={5}
                            className={cn(
                              'bg-[#1D1B18]',
                              isLead ? 'aspect-[21/9]' : 'aspect-[4/3]',
                            )}
                          >
                            <HotelImage
                              image={image}
                              alt={`${pageTitle} ${idx + 1}`}
                              defaultWidth={isLead ? 1600 : 1000}
                              sizes={isLead ? '100vw' : '(max-width: 640px) 100vw, 50vw'}
                              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                            />
                          </ParallaxFrame>
                          <span
                            aria-hidden="true"
                            className="absolute bottom-5 end-5 p-2 bg-[#0B0B0B]/75 border border-white/15 text-[#F5F1E6] group-hover:border-[#C9A24B] group-hover:text-[#C9A24B] transition-colors"
                          >
                            <Expand className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      </CurtainImageReveal>
                    );
                  })}
                </div>
              ) : (
                <CurtainImageReveal>
                  <div className="p-3 border border-white/10 bg-[#151515]">
                    <ParallaxFrame offsetPercent={5} className="aspect-[21/9] bg-[#1D1B18]">
                      <img
                        src={atriumFallbackImg}
                        alt={pageTitle}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </ParallaxFrame>
                  </div>
                </CurtainImageReveal>
              )}

              <Lightbox
                items={images.map((image) => ({ image, caption: pageTitle }))}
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
