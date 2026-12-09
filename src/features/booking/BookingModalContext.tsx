import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import { listPublicRooms } from '@/src/features/rooms/rooms.public.repository';
import { QuickStayBar } from '@/src/features/booking/components/QuickStayBar';
import { CornerBrackets, EDITORIAL_EASE } from '@/src/shared/components/EditorialMotion';
import { useLocalized } from '@/src/shared/hooks/useLocalized';

export interface BookingModalOptions {
  roomId?: string | null;
  roomName?: string | null;
}

interface BookingModalContextValue {
  openBookingModal: (options?: BookingModalOptions) => void;
  closeBookingModal: () => void;
}

const BookingModalContext = createContext<BookingModalContextValue | null>(null);

export function useBookingModal(): BookingModalContextValue | null {
  return useContext(BookingModalContext);
}

export function BookingModalProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation(['common', 'site']);
  const localize = useLocalized();
  const { settings } = useHotelSettings();
  const prefersReduced = useReducedMotion();

  const [isOpen, setIsOpen] = useState(false);
  const [preset, setPreset] = useState<BookingModalOptions>({});

  const openBookingModal = useCallback((options?: BookingModalOptions) => {
    setPreset({
      roomId: options?.roomId ?? null,
      roomName: options?.roomName ?? null,
    });
    setIsOpen(true);
  }, []);

  const closeBookingModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  const roomsQuery = useQuery({
    queryKey: ['rooms', 'public'],
    queryFn: listPublicRooms,
    enabled: isOpen,
  });

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeBookingModal();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, closeBookingModal]);

  const hotelName = localize(settings?.name) || t('common:appNameFallback');

  return (
    <BookingModalContext.Provider value={{ openBookingModal, closeBookingModal }}>
      {children}

      <AnimatePresence>
        {isOpen ? (
          <motion.div
            key="booking-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={t('site:quickStay.modalTitle')}
            data-testid="booking-modal"
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={closeBookingModal}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0B0B0B]/85 backdrop-blur-md"
          >
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl bg-[#151515] border border-white/15 p-6 sm:p-9 shadow-2xl max-h-[92vh] overflow-y-auto"
            >
              <CornerBrackets />

              <div className="flex items-start justify-between gap-4 pb-6 mb-6 border-b border-white/10">
                <div className="space-y-2">
                  <div className="flex items-center gap-3 text-[11px] tracking-[0.22em] text-[#C9A24B]">
                    <span className="w-8 h-px bg-[#C9A24B]" aria-hidden="true" />
                    <span>{hotelName}</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F1E6]">
                    {t('site:quickStay.modalTitle')}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#A8A39A] leading-relaxed">
                    {t('site:quickStay.modalSubtitle')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeBookingModal}
                  aria-label={t('common:close')}
                  data-testid="booking-modal-close"
                  className="p-2.5 border border-white/15 text-[#D5CFC2] hover:border-[#C9A24B] hover:text-[#C9A24B] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <QuickStayBar
                layout="modal"
                rooms={roomsQuery.data}
                initialRoomId={preset.roomId}
                initialRoomName={preset.roomName}
                onSubmitted={closeBookingModal}
              />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </BookingModalContext.Provider>
  );
}
