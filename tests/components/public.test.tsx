import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RoomCard } from '@/src/features/rooms/components/RoomCard';
import { type Room } from '@/src/features/rooms/rooms.schema';
import { QueryState } from '@/src/shared/components/QueryState';
import { WhatsAppButton } from '@/src/features/booking/components/WhatsAppButton';
import { ReviewForm } from '@/src/features/reviews/components/ReviewForm';
import * as SettingsCtx from '@/src/app/providers/SettingsProvider';
import * as BookingRepo from '@/src/features/booking/booking.public.repository';
import * as ReviewsRepo from '@/src/features/reviews/reviews.public.repository';

function renderWithLangRoute(ui: React.ReactNode, route = '/ar') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/:lang/*" element={ui} />
      </Routes>
    </MemoryRouter>,
  );
}

const SAMPLE_ROOM: Room = {
  id: 'r1',
  slug: 'royal-suite',
  name: { ar: 'الجناح الملكي', en: 'Royal Suite' },
  description: { ar: 'وصف', en: 'Desc' },
  priceUsd: 250,
  hidePrice: false,
  adults: 2,
  children: 1,
  areaM2: 65,
  beds: { ar: 'سرير كينغ', en: 'King Bed' },
  amenities: [],
  images: [],
  cover: '',
  featured: true,
  visible: true,
  order: 0,
  createdAt: null,
  updatedAt: null,
};

describe('RoomCard component', () => {
  it('renders USD price when hidePrice is false', () => {
    renderWithLangRoute(<RoomCard room={SAMPLE_ROOM} />, '/ar');
    expect(screen.getByTestId('room-price')).toHaveTextContent('$250');
  });

  it('renders price-on-inquiry label when hidePrice is true', () => {
    renderWithLangRoute(<RoomCard room={{ ...SAMPLE_ROOM, hidePrice: true }} />, '/ar');
    expect(screen.getByTestId('room-price')).toHaveTextContent('السعر عند الاستفسار');
    expect(screen.getByTestId('room-price')).not.toHaveTextContent('$250');
  });
});

describe('WhatsAppButton component', () => {
  it('hides completely when settings.whatsapp is empty', () => {
    vi.spyOn(SettingsCtx, 'useHotelSettings').mockReturnValue({
      settings: null,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    const { container } = renderWithLangRoute(<WhatsAppButton label="احجز الآن" />, '/ar');
    expect(container.firstChild).toBeNull();
  });

  it('renders encoded wa.me link and logs booking click when clicked', () => {
    const spyRecord = vi.spyOn(BookingRepo, 'recordBookingClick').mockImplementation(() => {});
    vi.spyOn(SettingsCtx, 'useHotelSettings').mockReturnValue({
      settings: {
        name: { ar: 'فندق القصر', en: 'Hotel Palace' },
        stars: 5,
        whatsapp: '963930000111',
        phone: '',
        email: '',
        address: { ar: '', en: '' },
        mapsUrl: '',
        plusCode: '',
        lat: null,
        lng: null,
        checkIn: '',
        checkOut: '',
        social: { facebook: '', instagram: '', x: '', youtube: '', tiktok: '' },
        logo: null,
        heroImage: null,
        sections: { faq: false, nearby: false },
        createdAt: null,
        updatedAt: null,
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    renderWithLangRoute(
      <WhatsAppButton label="احجز عبر واتساب" roomId="r1" roomName="الجناح الملكي" />,
      '/ar',
    );
    const link = screen.getByTestId('whatsapp-book-btn');
    expect(link).toHaveAttribute('href', expect.stringContaining('https://wa.me/963930000111?text='));
    fireEvent.click(link);
    expect(spyRecord).toHaveBeenCalledWith({
      roomId: 'r1',
      roomName: 'الجناح الملكي',
      lang: 'ar',
    });
  });

  it('opens the booking modal with QuickStayBar when rendered inside BookingModalProvider', async () => {
    const { QueryClient, QueryClientProvider } = await import('@tanstack/react-query');
    const { BookingModalProvider } = await import('@/src/features/booking/BookingModalContext');
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    renderWithLangRoute(
      <QueryClientProvider client={qc}>
        <BookingModalProvider>
          <WhatsAppButton label="احجز الآن" roomId="r1" roomName="الجناح الملكي" />
        </BookingModalProvider>
      </QueryClientProvider>,
      '/ar',
    );

    expect(screen.queryByTestId('booking-modal')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('whatsapp-book-btn'));
    expect(await screen.findByTestId('booking-modal')).toBeInTheDocument();
    expect(screen.getByTestId('quick-stay-bar')).toBeInTheDocument();
  });
});

describe('QueryState component', () => {
  it('renders error alert and invokes retry', () => {
    const onRetry = vi.fn();
    render(
      <QueryState isLoading={false} isError={true} data={undefined} onRetry={onRetry}>
        {() => <div>ok</div>}
      </QueryState>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('ReviewForm honeypot protection', () => {
  it('silently drops bot submissions when honeypot field is filled', async () => {
    const spySubmit = vi.spyOn(ReviewsRepo, 'submitGuestReview').mockResolvedValue();
    renderWithLangRoute(<ReviewForm />, '/ar');

    fireEvent.change(screen.getByLabelText(/Website/i), { target: { value: 'https://spam.bot' } });
    fireEvent.change(screen.getByLabelText(/الاسم/i), { target: { value: 'Bot' } });
    fireEvent.change(screen.getByLabelText(/رأيك في الإقامة/i), {
      target: { value: 'Automated spam message content here.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /إرسال الرأي/i }));

    expect(await screen.findByTestId('review-success')).toBeInTheDocument();
    expect(spySubmit).not.toHaveBeenCalled();
  });
});
