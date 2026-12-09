import type { MouseEvent } from 'react';
import { MessageCircle } from 'lucide-react';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import { recordBookingClick } from '@/src/features/booking/booking.public.repository';
import { useBookingModal } from '@/src/features/booking/BookingModalContext';
import { useLang } from '@/src/shared/hooks/useLang';
import { buildWhatsAppUrl } from '@/src/shared/lib/whatsapp';
import { cn } from '@/src/shared/lib/cn';

interface WhatsAppButtonProps {
  label: string;
  roomId?: string | null;
  roomName?: string | null;
  variant?: 'primary' | 'outline' | 'floating';
  className?: string;
}

export function WhatsAppButton({
  label,
  roomId = null,
  roomName = null,
  variant = 'primary',
  className,
}: WhatsAppButtonProps) {
  const { settings } = useHotelSettings();
  const lang = useLang();
  const bookingModal = useBookingModal();

  const url = buildWhatsAppUrl({
    number: settings?.whatsapp,
    lang,
    roomName,
  });

  if (!url) return null;

  const handleFloatingClick = () => {
    recordBookingClick({ roomId, roomName, lang });
  };

  const handleBookClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (bookingModal) {
      e.preventDefault();
      bookingModal.openBookingModal({ roomId, roomName });
      return;
    }
    recordBookingClick({ roomId, roomName, lang });
  };

  if (variant === 'floating') {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleFloatingClick}
        aria-label={label}
        data-testid="whatsapp-floating-btn"
        className={cn(
          'fixed bottom-5 end-5 z-40 inline-flex items-center justify-center w-13 h-13 rounded-full bg-[#C9A24B] text-[#0B0B0B] border border-[#DDB864]/40 shadow-lg hover:bg-[#DDB864] transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24B]',
          className,
        )}
      >
        <MessageCircle className="w-6 h-6" />
      </a>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleBookClick}
      data-testid="whatsapp-book-btn"
      className={cn(
        'group inline-flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-semibold tracking-wide transition-all duration-200 active:scale-[0.99] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24B]',
        variant === 'primary'
          ? 'bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864]'
          : 'border border-[#C9A24B]/70 text-[#C9A24B] hover:bg-[#C9A24B] hover:text-[#0B0B0B] hover:border-[#C9A24B]',
        className,
      )}
    >
      <MessageCircle className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
      <span>{label}</span>
    </a>
  );
}
