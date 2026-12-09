import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { type MediaImage } from '@/src/domain/localized';
import { cn } from '@/src/shared/lib/cn';
import { HotelImage } from './HotelImage';

export interface LightboxImageItem {
  image: MediaImage;
  caption?: string;
}

interface LightboxProps {
  items: LightboxImageItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

export function Lightbox({ items, activeIndex, onClose, onChangeIndex }: LightboxProps) {
  const { t } = useTranslation(['common', 'site']);
  const prefersReduced = useReducedMotion();

  const isOpen = activeIndex !== null && items[activeIndex] !== undefined;
  const total = items.length;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && total > 1) {
        onChangeIndex((activeIndex + 1) % total);
      }
      if (e.key === 'ArrowLeft' && total > 1) {
        onChangeIndex((activeIndex - 1 + total) % total);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, activeIndex, total, onClose, onChangeIndex]);

  const current = isOpen && activeIndex !== null ? items[activeIndex] : null;

  return (
    <AnimatePresence>
      {isOpen && activeIndex !== null && current ? (
        <motion.div
          key="lightbox-backdrop"
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReduced ? undefined : { opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#0B0B0B]/96 backdrop-blur-md p-4 md:p-8"
          role="dialog"
          aria-modal="true"
          onClick={onClose}
        >
          {/* Top Bar */}
          <div
            className="w-full max-w-6xl flex items-center justify-between text-[#F5F1E6] pb-4 border-b border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <span className="w-8 h-px bg-[#C9A24B]" aria-hidden="true" />
              <span className="text-xs tracking-[0.18em] text-[#A8A39A] tabular-nums">
                {t('site:gallery.imageCounter', { current: activeIndex + 1, total })}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('common:close')}
              className="p-2.5 border border-white/15 text-[#F5F1E6] hover:border-[#C9A24B] hover:text-[#C9A24B] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Center Image Stage */}
          <div
            className="relative w-full max-w-6xl flex-1 flex items-center justify-center py-4 min-h-0"
            onClick={(e) => e.stopPropagation()}
          >
            {total > 1 ? (
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex - 1 + total) % total)}
                aria-label={t('common:back')}
                className="absolute start-0 sm:start-2 z-10 p-3 bg-[#0B0B0B]/80 border border-white/15 text-[#F5F1E6] hover:bg-[#C9A24B] hover:text-[#0B0B0B] hover:border-[#C9A24B] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5 ltr:rotate-180" />
              </button>
            ) : null}

            <AnimatePresence mode="wait">
              <motion.div
                key={activeIndex}
                initial={prefersReduced ? false : { opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReduced ? undefined : { opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="max-h-full w-full flex flex-col items-center px-10 sm:px-16"
              >
                <HotelImage
                  image={current.image}
                  alt={current.caption || 'Hotel Palace'}
                  defaultWidth={1600}
                  sizes="100vw"
                  priority
                  className="max-h-[60vh] w-auto max-w-full object-contain border border-white/15 bg-[#151515]"
                />
                {current.caption ? (
                  <p className="mt-4 text-sm text-[#D5CFC2] text-center max-w-2xl leading-relaxed">
                    {current.caption}
                  </p>
                ) : null}
              </motion.div>
            </AnimatePresence>

            {total > 1 ? (
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex + 1) % total)}
                aria-label="Next"
                className="absolute end-0 sm:end-2 z-10 p-3 bg-[#0B0B0B]/80 border border-white/15 text-[#F5F1E6] hover:bg-[#C9A24B] hover:text-[#0B0B0B] hover:border-[#C9A24B] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5 ltr:rotate-180" />
              </button>
            ) : null}
          </div>

          {/* Interactive Bottom Filmstrip Rail */}
          {total > 1 ? (
            <div
              className="w-full max-w-4xl pt-3 border-t border-white/10 overflow-x-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-center gap-2 min-w-max mx-auto">
                {items.map((item, idx) => (
                  <button
                    key={`${item.image.publicId}-${idx}`}
                    type="button"
                    onClick={() => onChangeIndex(idx)}
                    aria-label={`${idx + 1} / ${total}`}
                    className={cn(
                      'w-16 h-11 overflow-hidden border transition-all duration-200 cursor-pointer shrink-0',
                      idx === activeIndex
                        ? 'border-[#C9A24B] opacity-100 scale-105'
                        : 'border-white/15 opacity-50 hover:opacity-90',
                    )}
                  >
                    <HotelImage
                      image={item.image}
                      alt={item.caption || `${idx + 1}`}
                      defaultWidth={200}
                      sizes="64px"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div />
          )}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
