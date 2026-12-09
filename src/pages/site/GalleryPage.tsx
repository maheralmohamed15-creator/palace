import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Expand } from 'lucide-react';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import { listPublicGallery } from '@/src/features/gallery/gallery.public.repository';
import { HotelImage } from '@/src/shared/components/HotelImage';
import { Lightbox } from '@/src/shared/components/Lightbox';
import { QueryState } from '@/src/shared/components/QueryState';
import { SeoHead } from '@/src/shared/components/SeoHead';
import {
  EditorialReveal,
  PageHeroBanner,
  formatEditorialIndex,
} from '@/src/shared/components/EditorialMotion';
import { useLang } from '@/src/shared/hooks/useLang';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { formatNumberLatin } from '@/src/shared/lib/format';
import { cn } from '@/src/shared/lib/cn';

export default function GalleryPage() {
  const { t } = useTranslation(['common', 'site']);
  const lang = useLang();
  const localize = useLocalized();
  const { settings } = useHotelSettings();
  const hotelName = localize(settings?.name) || t('common:appNameFallback');

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const galleryQuery = useQuery({
    queryKey: ['gallery', 'public'],
    queryFn: listPublicGallery,
  });

  const categories = useMemo(() => {
    const items = galleryQuery.data ?? [];
    const set = new Set<string>();
    for (const item of items) {
      const cat = localize(item.category);
      if (cat) set.add(cat);
    }
    return Array.from(set);
  }, [galleryQuery.data, localize]);

  const filteredItems = useMemo(() => {
    const items = galleryQuery.data ?? [];
    if (selectedCategory === 'all') return items;
    return items.filter((item) => localize(item.category) === selectedCategory);
  }, [galleryQuery.data, selectedCategory, localize]);

  const lightboxItems = useMemo(
    () =>
      filteredItems.map((item) => ({
        image: item.image,
        caption: localize(item.caption) || hotelName,
      })),
    [filteredItems, localize, hotelName],
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <SeoHead
        title={`${t('site:gallery.title')} | ${hotelName}`}
        description={t('site:gallery.subtitle')}
        lang={lang}
        pathWithoutLang="gallery"
        ogImage={settings?.heroImage?.url}
      />

      <PageHeroBanner
        indexLabel="03"
        title={t('site:gallery.title')}
        subtitle={t('site:gallery.subtitle')}
        aside={
          filteredItems.length > 0 ? (
            <div className="inline-flex items-baseline gap-3">
              <span className="font-display text-4xl font-bold text-[#C9A24B] tabular-nums">
                {formatNumberLatin(filteredItems.length)}
              </span>
              <span className="text-xs text-[#A8A39A]">{t('site:nav.gallery')}</span>
            </div>
          ) : null
        }
      />

      {categories.length > 0 ? (
        <div
          className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-12 border-b border-white/10"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            className={cn(
              'pb-3.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap',
              selectedCategory === 'all'
                ? 'border-[#C9A24B] text-[#F5F1E6]'
                : 'border-transparent text-[#A8A39A] hover:text-[#F5F1E6]',
            )}
          >
            {t('site:gallery.allCategories')}
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                'pb-3.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap',
                selectedCategory === cat
                  ? 'border-[#C9A24B] text-[#F5F1E6]'
                  : 'border-transparent text-[#A8A39A] hover:text-[#F5F1E6]',
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      ) : null}

      <QueryState
        isLoading={galleryQuery.isLoading}
        isError={galleryQuery.isError}
        error={galleryQuery.error}
        data={galleryQuery.data}
        isEmpty={(list) => list.length === 0}
        onRetry={() => void galleryQuery.refetch()}
        emptyTitle={t('site:gallery.emptyTitle')}
        emptyDescription={t('site:gallery.emptyDescription')}
      >
        {() => (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-6">
            {filteredItems.map((item, idx) => {
              const caption = localize(item.caption);
              const category = localize(item.category);
              const isWide = filteredItems.length >= 3 && (idx % 5 === 0 || idx % 5 === 3);

              return (
                <EditorialReveal
                  key={item.id}
                  delay={Math.min((idx % 4) * 0.06, 0.2)}
                  className={cn(isWide ? 'sm:col-span-2 lg:col-span-7' : 'lg:col-span-5')}
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className="group relative block w-full h-full text-start bg-[#151515] border border-white/10 hover:border-[#C9A24B]/45 transition-colors overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C9A24B]"
                  >
                    <div
                      className={cn(
                        'overflow-hidden bg-[#1D1B18]',
                        isWide ? 'aspect-[16/10]' : 'aspect-[4/3] lg:h-full lg:min-h-[320px]',
                      )}
                    >
                      <HotelImage
                        image={item.image}
                        alt={caption || hotelName}
                        defaultWidth={isWide ? 1200 : 800}
                        sizes={
                          isWide
                            ? '(max-width: 1024px) 100vw, 58vw'
                            : '(max-width: 1024px) 100vw, 42vw'
                        }
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                    </div>

                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B]/85 via-[#0B0B0B]/15 to-transparent opacity-80 group-hover:opacity-95 transition-opacity duration-300"
                    />

                    <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex items-end justify-between gap-4">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 text-[11px] tracking-[0.18em] text-[#C9A24B] tabular-nums">
                          <span>{formatEditorialIndex(idx)}</span>
                          {category ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{category}</span>
                            </>
                          ) : null}
                        </div>
                        {caption ? (
                          <p className="text-sm text-[#F5F1E6] truncate">{caption}</p>
                        ) : null}
                      </div>
                      <span
                        aria-hidden="true"
                        className="p-2 border border-white/20 bg-[#0B0B0B]/60 text-[#F5F1E6] group-hover:border-[#C9A24B] group-hover:text-[#C9A24B] transition-colors shrink-0"
                      >
                        <Expand className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                </EditorialReveal>
              );
            })}
          </div>
        )}
      </QueryState>

      <Lightbox
        items={lightboxItems}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={setLightboxIdx}
      />
    </div>
  );
}
