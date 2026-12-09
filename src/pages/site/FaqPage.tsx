import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Plus, Minus } from 'lucide-react';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import { listPublicFaq } from '@/src/features/faq/faq.public.repository';
import { QueryState } from '@/src/shared/components/QueryState';
import { SeoHead } from '@/src/shared/components/SeoHead';
import {
  EditorialReveal,
  PageHeroBanner,
  formatEditorialIndex,
} from '@/src/shared/components/EditorialMotion';
import { useLang } from '@/src/shared/hooks/useLang';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { cn } from '@/src/shared/lib/cn';

export default function FaqPage() {
  const { t } = useTranslation(['common', 'site']);
  const lang = useLang();
  const localize = useLocalized();
  const { settings } = useHotelSettings();
  const prefersReduced = useReducedMotion();
  const hotelName = localize(settings?.name) || t('common:appNameFallback');
  const [openId, setOpenId] = useState<string | null>(null);

  const faqQuery = useQuery({
    queryKey: ['faq', 'public'],
    queryFn: listPublicFaq,
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <SeoHead
        title={`${t('site:faq.title')} | ${hotelName}`}
        description={t('site:faq.subtitle')}
        lang={lang}
        pathWithoutLang="faq"
      />

      <PageHeroBanner
        indexLabel="07"
        title={t('site:faq.title')}
        subtitle={t('site:faq.subtitle')}
      />

      <QueryState
        isLoading={faqQuery.isLoading}
        isError={faqQuery.isError}
        error={faqQuery.error}
        data={faqQuery.data}
        isEmpty={(list) => list.length === 0}
        onRetry={() => void faqQuery.refetch()}
        emptyTitle={t('site:faq.emptyTitle')}
        emptyDescription={t('site:faq.emptyDescription')}
      >
        {(items) => (
          <div className="divide-y divide-white/10 border-y border-white/10">
            {items.map((item, idx) => {
              const isOpen = openId === item.id;
              return (
                <EditorialReveal key={item.id} delay={Math.min(idx * 0.04, 0.2)}>
                  <div className="py-6 sm:py-7">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenId(isOpen ? null : item.id)}
                      className="group w-full flex items-start justify-between gap-6 text-start cursor-pointer"
                    >
                      <div className="flex items-baseline gap-4 sm:gap-6 min-w-0">
                        <span className="text-xs tracking-[0.2em] text-[#C9A24B] tabular-nums shrink-0">
                          {formatEditorialIndex(idx)}
                        </span>
                        <span
                          className={cn(
                            'font-display text-xl sm:text-2xl font-bold transition-colors leading-snug',
                            isOpen
                              ? 'text-[#C9A24B]'
                              : 'text-[#F5F1E6] group-hover:text-[#C9A24B]',
                          )}
                        >
                          {localize(item.q)}
                        </span>
                      </div>
                      <span
                        aria-hidden="true"
                        className="mt-1 p-1.5 border border-white/15 text-[#C9A24B] group-hover:border-[#C9A24B] transition-colors shrink-0"
                      >
                        {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen ? (
                        <motion.div
                          key="answer"
                          initial={prefersReduced ? false : { opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
                          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                          className="pt-4 ps-10 sm:ps-12 text-sm sm:text-base text-[#D5CFC2] leading-relaxed whitespace-pre-line max-w-prose"
                        >
                          {localize(item.a)}
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                </EditorialReveal>
              );
            })}
          </div>
        )}
      </QueryState>
    </div>
  );
}
