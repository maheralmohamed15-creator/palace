import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Calendar, Users, BedDouble, MessageCircle, Minus, Plus, ArrowLeft } from 'lucide-react';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import { recordBookingClick } from '@/src/features/booking/booking.public.repository';
import { type Room } from '@/src/features/rooms/rooms.schema';
import { useLang } from '@/src/shared/hooks/useLang';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { buildWhatsAppUrl } from '@/src/shared/lib/whatsapp';

function formatIsoDate(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

interface QuickStayBarProps {
  rooms?: Room[];
  initialRoomId?: string | null;
  initialRoomName?: string | null;
  layout?: 'bar' | 'modal';
  onSubmitted?: () => void;
}

/**
 * 5-Star Quick Stay Concierge reservation selector.
 * Formats arrival, departure, guest count, and optional suite directly into WhatsApp.
 */
export function QuickStayBar({
  rooms = [],
  initialRoomId = null,
  initialRoomName = null,
  layout = 'bar',
  onSubmitted,
}: QuickStayBarProps) {
  const { t } = useTranslation(['site']);
  const lang = useLang();
  const localize = useLocalized();
  const { settings } = useHotelSettings();

  const today = useMemo(() => formatIsoDate(0), []);
  const [checkIn, setCheckIn] = useState<string>(() => formatIsoDate(0));
  const [checkOut, setCheckOut] = useState<string>(() => formatIsoDate(1));
  const [guests, setGuests] = useState<number>(2);
  const [selectedRoomId, setSelectedRoomId] = useState<string>(initialRoomId ?? '');

  useEffect(() => {
    setSelectedRoomId(initialRoomId ?? '');
  }, [initialRoomId]);

  const selectedRoom = useMemo(
    () => rooms.find((r) => r.id === selectedRoomId) ?? null,
    [rooms, selectedRoomId],
  );
  const selectedRoomName = selectedRoom
    ? localize(selectedRoom.name)
    : selectedRoomId && initialRoomId === selectedRoomId
      ? initialRoomName
      : null;

  const whatsappUrl = buildWhatsAppUrl({
    number: settings?.whatsapp,
    lang,
    roomName: selectedRoomName,
    checkIn,
    checkOut,
    guests,
  });

  const handleCheckInChange = (next: string) => {
    setCheckIn(next);
    if (next && checkOut && next >= checkOut) {
      const nextDay = new Date(`${next}T00:00:00`);
      if (!Number.isNaN(nextDay.getTime())) {
        nextDay.setDate(nextDay.getDate() + 1);
        setCheckOut(nextDay.toISOString().slice(0, 10));
      }
    }
  };

  if (layout === 'modal') {
    return (
      <div data-testid="quick-stay-bar" className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Check-in Date */}
          <label className="bg-[#0B0B0B] border border-white/15 hover:border-[#C9A24B]/50 focus-within:border-[#C9A24B] px-4 py-3.5 flex flex-col gap-2 cursor-pointer transition-colors">
            <span className="inline-flex items-center gap-2 text-[11px] tracking-[0.14em] text-[#C9A24B]">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>{t('site:quickStay.checkIn')}</span>
            </span>
            <input
              type="date"
              dir="ltr"
              min={today}
              value={checkIn}
              onChange={(e) => handleCheckInChange(e.target.value)}
              className="bg-transparent text-sm font-medium text-[#F5F1E6] tabular-nums focus:outline-none cursor-pointer"
            />
          </label>

          {/* Check-out Date */}
          <label className="bg-[#0B0B0B] border border-white/15 hover:border-[#C9A24B]/50 focus-within:border-[#C9A24B] px-4 py-3.5 flex flex-col gap-2 cursor-pointer transition-colors">
            <span className="inline-flex items-center gap-2 text-[11px] tracking-[0.14em] text-[#C9A24B]">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>{t('site:quickStay.checkOut')}</span>
            </span>
            <input
              type="date"
              dir="ltr"
              min={checkIn || today}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="bg-transparent text-sm font-medium text-[#F5F1E6] tabular-nums focus:outline-none cursor-pointer"
            />
          </label>

          {/* Guests Stepper */}
          <div className="bg-[#0B0B0B] border border-white/15 px-4 py-3.5 flex flex-col justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[11px] tracking-[0.14em] text-[#C9A24B]">
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>{t('site:quickStay.guests')}</span>
            </span>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setGuests((g) => Math.max(1, g - 1))}
                aria-label="Decrease guests"
                className="w-8 h-8 inline-flex items-center justify-center border border-white/15 text-[#D5CFC2] hover:border-[#C9A24B] hover:text-[#C9A24B] transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-sm font-medium text-[#F5F1E6] tabular-nums whitespace-nowrap">
                {guests === 1
                  ? t('site:quickStay.guestSingle')
                  : t('site:quickStay.guestLabel', { count: guests })}
              </span>
              <button
                type="button"
                onClick={() => setGuests((g) => Math.min(12, g + 1))}
                aria-label="Increase guests"
                className="w-8 h-8 inline-flex items-center justify-center border border-white/15 text-[#D5CFC2] hover:border-[#C9A24B] hover:text-[#C9A24B] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Suite Selector */}
          <label className="bg-[#0B0B0B] border border-white/15 hover:border-[#C9A24B]/50 focus-within:border-[#C9A24B] px-4 py-3.5 flex flex-col gap-2 cursor-pointer transition-colors">
            <span className="inline-flex items-center gap-2 text-[11px] tracking-[0.14em] text-[#C9A24B]">
              <BedDouble className="w-3.5 h-3.5 shrink-0" />
              <span>{t('site:quickStay.suite')}</span>
            </span>
            <select
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="bg-transparent text-sm font-medium text-[#F5F1E6] focus:outline-none cursor-pointer truncate"
            >
              <option value="" className="bg-[#151515] text-[#F5F1E6]">
                {t('site:quickStay.anySuite')}
              </option>
              {initialRoomId &&
              initialRoomName &&
              !rooms.some((r) => r.id === initialRoomId) ? (
                <option value={initialRoomId} className="bg-[#151515] text-[#F5F1E6]">
                  {initialRoomName}
                </option>
              ) : null}
              {rooms.map((room) => (
                <option key={room.id} value={room.id} className="bg-[#151515] text-[#F5F1E6]">
                  {localize(room.name)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Primary Action CTA */}
        <div>
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="quick-stay-submit"
              onClick={() => {
                recordBookingClick({
                  roomId: selectedRoom?.id ?? (selectedRoomId || null),
                  roomName: selectedRoomName,
                  lang,
                });
                onSubmitted?.();
              }}
              className="group w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 text-sm font-semibold tracking-wide bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-all duration-200 active:scale-[0.99]"
            >
              <MessageCircle className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
              <span>{t('site:quickStay.checkAvailability')}</span>
            </a>
          ) : (
            <Link
              to={`/${lang}/rooms`}
              onClick={() => onSubmitted?.()}
              className="group w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 text-sm font-semibold tracking-wide bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-all duration-200"
            >
              <span>{t('site:quickStay.browseRooms')}</span>
              <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-200 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="quick-stay-bar"
      className="bg-[#0B0B0B]/85 backdrop-blur-md border border-white/15 shadow-2xl"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 divide-y sm:divide-y-0 sm:divide-x sm:rtl:divide-x-reverse divide-white/10">
        {/* Check-in Date */}
        <label className="lg:col-span-3 px-5 py-4 flex flex-col gap-1.5 cursor-pointer hover:bg-[#151515]/70 transition-colors">
          <span className="inline-flex items-center gap-2 text-[11px] tracking-[0.14em] text-[#C9A24B]">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>{t('site:quickStay.checkIn')}</span>
          </span>
          <input
            type="date"
            dir="ltr"
            min={today}
            value={checkIn}
            onChange={(e) => handleCheckInChange(e.target.value)}
            className="bg-transparent text-sm font-medium text-[#F5F1E6] tabular-nums focus:outline-none cursor-pointer"
          />
        </label>

        {/* Check-out Date */}
        <label className="lg:col-span-3 px-5 py-4 flex flex-col gap-1.5 cursor-pointer hover:bg-[#151515]/70 transition-colors">
          <span className="inline-flex items-center gap-2 text-[11px] tracking-[0.14em] text-[#C9A24B]">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>{t('site:quickStay.checkOut')}</span>
          </span>
          <input
            type="date"
            dir="ltr"
            min={checkIn || today}
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            className="bg-transparent text-sm font-medium text-[#F5F1E6] tabular-nums focus:outline-none cursor-pointer"
          />
        </label>

        {/* Guests Stepper */}
        <div className="lg:col-span-2 px-5 py-4 flex flex-col justify-between gap-1.5">
          <span className="inline-flex items-center gap-2 text-[11px] tracking-[0.14em] text-[#C9A24B]">
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>{t('site:quickStay.guests')}</span>
          </span>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setGuests((g) => Math.max(1, g - 1))}
              aria-label="Decrease guests"
              className="w-7 h-7 inline-flex items-center justify-center border border-white/15 text-[#D5CFC2] hover:border-[#C9A24B] hover:text-[#C9A24B] transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-sm font-medium text-[#F5F1E6] tabular-nums whitespace-nowrap">
              {guests === 1
                ? t('site:quickStay.guestSingle')
                : t('site:quickStay.guestLabel', { count: guests })}
            </span>
            <button
              type="button"
              onClick={() => setGuests((g) => Math.min(12, g + 1))}
              aria-label="Increase guests"
              className="w-7 h-7 inline-flex items-center justify-center border border-white/15 text-[#D5CFC2] hover:border-[#C9A24B] hover:text-[#C9A24B] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Optional Suite Selector */}
        {rooms.length > 0 ? (
          <label className="lg:col-span-2 px-5 py-4 flex flex-col gap-1.5 cursor-pointer hover:bg-[#151515]/70 transition-colors">
            <span className="inline-flex items-center gap-2 text-[11px] tracking-[0.14em] text-[#C9A24B]">
              <BedDouble className="w-3.5 h-3.5 shrink-0" />
              <span>{t('site:quickStay.suite')}</span>
            </span>
            <select
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="bg-transparent text-sm font-medium text-[#F5F1E6] focus:outline-none cursor-pointer truncate"
            >
              <option value="" className="bg-[#151515] text-[#F5F1E6]">
                {t('site:quickStay.anySuite')}
              </option>
              {rooms.map((room) => (
                <option key={room.id} value={room.id} className="bg-[#151515] text-[#F5F1E6]">
                  {localize(room.name)}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {/* Primary Action CTA */}
        <div
          className={
            rooms.length > 0
              ? 'lg:col-span-2 p-2.5 flex items-stretch'
              : 'lg:col-span-4 p-2.5 flex items-stretch'
          }
        >
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="quick-stay-submit"
              onClick={() => {
                recordBookingClick({
                  roomId: selectedRoom?.id ?? null,
                  roomName: selectedRoomName,
                  lang,
                });
                onSubmitted?.();
              }}
              className="group w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-xs sm:text-sm font-semibold tracking-wide bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-all duration-200 active:scale-[0.99] whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
              <span>{t('site:quickStay.checkAvailability')}</span>
            </a>
          ) : (
            <Link
              to={`/${lang}/rooms`}
              className="group w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-xs sm:text-sm font-semibold tracking-wide bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-all duration-200 whitespace-nowrap"
            >
              <span>{t('site:quickStay.browseRooms')}</span>
              <ArrowLeft className="w-4 h-4 ltr:rotate-180 transition-transform duration-200 group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
