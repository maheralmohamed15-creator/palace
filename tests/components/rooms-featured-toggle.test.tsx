import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/src/i18n';
import RoomsListPage from '@/src/pages/admin/RoomsListPage';
import type { Room } from '@/src/features/rooms/rooms.schema';

const mockListAdminRooms = vi.fn();
const mockToggleRoomFeatured = vi.fn();

vi.mock('@/src/features/rooms/rooms.admin.repository', () => ({
  listAdminRooms: (...args: unknown[]) => mockListAdminRooms(...args),
  toggleRoomFeatured: (...args: unknown[]) => mockToggleRoomFeatured(...args),
  deleteRoom: vi.fn(),
  reorderRooms: vi.fn(),
}));

vi.mock('@/src/features/auth/AuthProvider', () => ({
  useAuth: () => ({
    actor: {
      uid: 'admin-1',
      userName: 'Admin User',
    },
  }),
}));

vi.mock('@/src/features/media/media.service', () => ({
  deleteImageFromImageKit: vi.fn(),
}));

const sampleRoom: Room = {
  id: 'room-1',
  slug: 'deluxe-suite',
  name: { ar: 'جناح ديلوكس', en: 'Deluxe Suite' },
  description: { ar: 'وصف', en: 'Description' },
  priceUsd: 200,
  hidePrice: false,
  adults: 2,
  children: 1,
  areaM2: 45,
  beds: { ar: 'سرير كينغ', en: 'King Bed' },
  amenities: [],
  images: [],
  cover: '',
  featured: false,
  visible: true,
  order: 0,
  createdAt: null,
  updatedAt: null,
};

describe('RoomsListPage quick featured star toggle', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('ar');
  });

  it('toggles a room featured state with one click and calls toggleRoomFeatured', async () => {
    let currentFeatured = false;
    mockListAdminRooms.mockImplementation(async () => [
      { ...sampleRoom, featured: currentFeatured },
    ]);
    mockToggleRoomFeatured.mockImplementation(async (_id: string, nextFeatured: boolean) => {
      currentFeatured = nextFeatured;
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <I18nextProvider i18n={i18n}>
          <MemoryRouter initialEntries={['/admin/rooms']}>
            <RoomsListPage />
          </MemoryRouter>
        </I18nextProvider>
      </QueryClientProvider>,
    );

    const starBtn = await screen.findByRole('button', { name: 'تمييز في الرئيسية' });
    expect(starBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(starBtn);

    await waitFor(() => {
      expect(mockToggleRoomFeatured).toHaveBeenCalledWith(
        'room-1',
        true,
        'deluxe-suite',
        expect.objectContaining({ uid: 'admin-1' }),
      );
    });

    const unfeatureBtn = await screen.findByRole('button', { name: 'إلغاء التمييز في الرئيسية' });
    expect(unfeatureBtn).toHaveAttribute('aria-pressed', 'true');
  });
});
