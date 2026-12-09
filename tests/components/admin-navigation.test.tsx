import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/src/i18n';
import { Role } from '@/src/domain/enums';

// Mock AuthProvider to simulate an authenticated admin staff member
vi.mock('@/src/features/auth/AuthProvider', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({
    firebaseUser: { uid: 'admin-1', email: 'maheralmohamed15@gmail.com' },
    profile: {
      uid: 'admin-1',
      name: 'Hotel Admin',
      email: 'maheralmohamed15@gmail.com',
      role: Role.ADMIN,
      active: true,
      createdAt: null,
      updatedAt: null,
    },
    role: Role.ADMIN,
    actor: { uid: 'admin-1', userName: 'Hotel Admin' },
    isLoading: false,
    noAccessError: false,
    clearNoAccessError: vi.fn(),
    logout: vi.fn(),
  }),
  useCan: () => true,
}));

vi.mock('@/src/app/providers/SettingsProvider', () => ({
  SETTINGS_PUBLIC_QUERY_KEY: ['settings', 'public'],
  useHotelSettings: () => ({
    settings: {
      name: { ar: 'فندق القصر', en: 'Hotel Palace' },
      stars: 5,
      whatsapp: '963930000000',
      phone: '',
      email: '',
      address: { ar: '', en: '' },
      mapsUrl: '',
      plusCode: '',
      lat: null,
      lng: null,
      checkIn: '14:00',
      checkOut: '12:00',
      social: { facebook: '', instagram: '', x: '', youtube: '', tiktok: '' },
      logo: null,
      heroImage: null,
      sections: { faq: true, nearby: true },
    },
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

// Stub admin repositories so navigation tests run offline deterministically
vi.mock('@/src/features/rooms/rooms.admin.repository', () => ({
  listAdminRooms: vi.fn().mockResolvedValue([]),
  getAdminRoomById: vi.fn().mockResolvedValue(null),
  createRoom: vi.fn(),
  updateRoom: vi.fn(),
  deleteRoom: vi.fn(),
  reorderRooms: vi.fn(),
}));

vi.mock('@/src/features/gallery/gallery.admin.repository', () => ({
  listAdminGallery: vi.fn().mockResolvedValue([]),
  createGalleryItem: vi.fn(),
  updateGalleryItem: vi.fn(),
  deleteGalleryItem: vi.fn(),
  reorderGallery: vi.fn(),
}));

vi.mock('@/src/features/services/services.admin.repository', () => ({
  listAdminServices: vi.fn().mockResolvedValue([]),
  createService: vi.fn(),
  updateService: vi.fn(),
  deleteService: vi.fn(),
  reorderServices: vi.fn(),
}));

vi.mock('@/src/features/reviews/reviews.admin.repository', () => ({
  listAdminReviewsByStatus: vi.fn().mockResolvedValue([]),
  countPendingReviews: vi.fn().mockResolvedValue(0),
  createManualReview: vi.fn(),
  updateReviewStatus: vi.fn(),
  deleteReview: vi.fn(),
}));

vi.mock('@/src/features/messages/messages.admin.repository', () => ({
  listAdminMessages: vi.fn().mockResolvedValue([]),
  countNewMessages: vi.fn().mockResolvedValue(0),
  updateMessageStatus: vi.fn(),
  deleteMessage: vi.fn(),
}));

vi.mock('@/src/features/booking/booking.admin.repository', () => ({
  listBookingClicks: vi.fn().mockResolvedValue([]),
  countBookingClicksLast7Days: vi.fn().mockResolvedValue(0),
}));

vi.mock('@/src/features/pages-content/pages-content.admin.repository', () => ({
  getAdminHomeContent: vi.fn().mockResolvedValue(null),
  getAdminAboutContent: vi.fn().mockResolvedValue(null),
  saveHomeContent: vi.fn(),
  saveAboutContent: vi.fn(),
}));

vi.mock('@/src/features/faq/faq.admin.repository', () => ({
  listAdminFaq: vi.fn().mockResolvedValue([]),
  createFaq: vi.fn(),
  updateFaq: vi.fn(),
  deleteFaq: vi.fn(),
  reorderFaq: vi.fn(),
}));

vi.mock('@/src/features/nearby/nearby.admin.repository', () => ({
  listAdminNearby: vi.fn().mockResolvedValue([]),
  createNearbyPlace: vi.fn(),
  updateNearbyPlace: vi.fn(),
  deleteNearbyPlace: vi.fn(),
  reorderNearby: vi.fn(),
}));

vi.mock('@/src/features/settings/settings.admin.repository', () => ({
  getAdminHotelSettings: vi.fn().mockResolvedValue(null),
  saveHotelSettings: vi.fn(),
}));

vi.mock('@/src/features/users/users.admin.repository', () => ({
  listStaffUsers: vi.fn().mockResolvedValue([]),
  createStaffUser: vi.fn(),
  saveStaffProfileDoc: vi.fn(),
  updateStaffUser: vi.fn(),
  sendStaffPasswordReset: vi.fn(),
}));

vi.mock('@/src/features/activity/activity.repository', () => ({
  listActivityLog: vi.fn().mockResolvedValue({ items: [], lastDoc: null, hasMore: false }),
}));

vi.mock('@/src/features/media/media.service', () => ({
  fetchImageKitStatus: vi.fn().mockResolvedValue({
    configured: false,
    hasPrivateKey: false,
    hasPublicKey: false,
    hasUrlEndpoint: false,
  }),
  deleteImageFromImageKit: vi.fn().mockResolvedValue(undefined),
  uploadImageToImageKit: vi.fn(),
  validateImageFile: vi.fn(),
  runWithConcurrencyLimit: vi.fn(),
}));

import { AppRoutes } from '@/src/app/router/AppRouter';

function renderFullAppAt(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[initialPath]}>
          <AppRoutes />
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  );
}

describe('Full AppRoutes Admin Panel navigation (alongside /ar and /en public routes)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('ar');
  });

  it('navigates across all 13 admin sections without colliding with public /ar or /en routes', async () => {
    renderFullAppAt('/admin');

    // Dashboard renders initially
    expect(await screen.findByRole('heading', { name: 'ملخص النشاط' })).toBeInTheDocument();

    const sections: Array<{ navLabel: string; expectedHeading: string }> = [
      { navLabel: 'الغرف', expectedHeading: 'إدارة الغرف والأجنحة' },
      { navLabel: 'المعرض', expectedHeading: 'إدارة معرض الصور' },
      { navLabel: 'الخدمات', expectedHeading: 'إدارة الخدمات' },
      { navLabel: 'الآراء', expectedHeading: 'إدارة آراء النزلاء' },
      { navLabel: 'الرسائل', expectedHeading: 'رسائل الزوار' },
      { navLabel: 'سجل الحجز', expectedHeading: 'سجل ضغطات الحجز (واتساب)' },
      { navLabel: 'نصوص الصفحات', expectedHeading: 'إدارة نصوص الصفحات' },
      { navLabel: 'الأسئلة الشائعة', expectedHeading: 'إدارة الأسئلة الشائعة' },
      { navLabel: 'أماكن قريبة', expectedHeading: 'إدارة الأماكن القريبة' },
      { navLabel: 'الإعدادات', expectedHeading: 'إعدادات الفندق' },
      { navLabel: 'المستخدمون', expectedHeading: 'إدارة المستخدمين والصلاحيات' },
      { navLabel: 'سجل النشاط', expectedHeading: 'سجل النشاط' },
      { navLabel: 'الملخص', expectedHeading: 'ملخص النشاط' },
    ];

    for (const section of sections) {
      const link = screen.getByRole('link', { name: section.navLabel });
      fireEvent.click(link);
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: section.expectedHeading })).toBeInTheDocument();
      });
      expect(screen.queryByText('الصفحة غير موجودة')).not.toBeInTheDocument();
    }
  });

  it('opens /admin/rooms, /admin/gallery, and /admin/services directly without 404 redirect', async () => {
    const cases: Array<{ path: string; heading: string }> = [
      { path: '/admin/rooms', heading: 'إدارة الغرف والأجنحة' },
      { path: '/admin/rooms/new', heading: 'غرفة جديدة' },
      { path: '/admin/gallery', heading: 'إدارة معرض الصور' },
      { path: '/admin/services', heading: 'إدارة الخدمات' },
    ];

    for (const testCase of cases) {
      const { unmount } = renderFullAppAt(testCase.path);
      expect(await screen.findByRole('heading', { name: testCase.heading })).toBeInTheDocument();
      expect(screen.queryByText('الصفحة غير موجودة')).not.toBeInTheDocument();
      unmount();
    }
  });
});
