import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { SeoHead } from '@/src/shared/components/SeoHead';
import { useLang } from '@/src/shared/hooks/useLang';

interface NotFoundPageProps {
  title?: string;
  description?: string;
}

export default function NotFoundPage({ title, description }: NotFoundPageProps) {
  const { t } = useTranslation('site');
  const lang = useLang();
  const prefersReduced = useReducedMotion();

  const resolvedTitle = title ?? t('notFound.title');
  const resolvedDescription = description ?? t('notFound.description');

  return (
    <div className="max-w-2xl mx-auto px-4 py-24 sm:py-32">
      <SeoHead title={`${t('notFound.code')} | ${resolvedTitle}`} lang={lang} noIndex />
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="border border-white/10 bg-[#151515] p-10 sm:p-14 text-center space-y-6"
      >
        <div className="w-12 h-px bg-[#C9A24B] mx-auto" aria-hidden="true" />
        <p className="font-display text-6xl sm:text-7xl font-bold text-[#C9A24B] tabular-nums">
          {t('notFound.code')}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F1E6] text-balance">
          {resolvedTitle}
        </h1>
        <p className="text-sm sm:text-base text-[#A8A39A] leading-relaxed max-w-md mx-auto">
          {resolvedDescription}
        </p>
        <div className="pt-3">
          <Link
            to={`/${lang}`}
            className="group inline-flex items-center justify-center gap-2.5 px-7 py-3 text-sm font-semibold bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-colors"
          >
            <span>{t('notFound.goHome')}</span>
            <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-200 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
