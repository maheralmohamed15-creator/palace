import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { type SupportedLang } from '@/src/domain/enums';
import { getSavedLang } from '@/src/i18n';
import { LangGuard } from './guards/LangGuard';
import { SectionGate } from './guards/SectionGate';
import { SiteLayout } from './SiteLayout';

const HomePage = lazy(() => import('@/src/pages/site/HomePage'));
const RoomsPage = lazy(() => import('@/src/pages/site/RoomsPage'));
const RoomDetailPage = lazy(() => import('@/src/pages/site/RoomDetailPage'));
const ServicesPage = lazy(() => import('@/src/pages/site/ServicesPage'));
const GalleryPage = lazy(() => import('@/src/pages/site/GalleryPage'));
const ReviewsPage = lazy(() => import('@/src/pages/site/ReviewsPage'));
const AboutPage = lazy(() => import('@/src/pages/site/AboutPage'));
const ContactPage = lazy(() => import('@/src/pages/site/ContactPage'));
const FaqPage = lazy(() => import('@/src/pages/site/FaqPage'));
const NearbyPage = lazy(() => import('@/src/pages/site/NearbyPage'));
const NotFoundPage = lazy(() => import('@/src/pages/site/NotFoundPage'));

// Separate chunk — keeps Firebase Auth & full Firestore SDK out of public bundle
const AdminRoutes = lazy(() => import('@/src/pages/admin/AdminRoutes'));

function RootRedirect() {
  const saved = getSavedLang();
  return <Navigate to={`/${saved}`} replace />;
}

function LegacyRoomRedirect() {
  const { slug } = useParams<{ slug: string }>();
  const saved = getSavedLang();
  return <Navigate to={`/${saved}/rooms/${slug ?? ''}`} replace />;
}

function PageFallback({ dark = true }: { dark?: boolean }) {
  return (
    <div
      className={
        dark
          ? 'min-h-[60vh] bg-[#0B0B0B] flex items-center justify-center'
          : 'min-h-screen bg-[#F7F6F3] flex items-center justify-center'
      }
    >
      <div className="w-7 h-7 border-2 border-[#C9A24B] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

/**
 * Mounts the public bilingual site explicitly under /ar and /en (rather than a greedy /:lang
 * dynamic param) so React Router never scores /:lang/rooms or /:lang/gallery above /admin/*.
 */
function renderPublicSiteRoutes(lang: SupportedLang) {
  return (
    <Route key={lang} path={`/${lang}`} element={<LangGuard lang={lang} />}>
      <Route element={<SiteLayout />}>
        <Route
          index
          element={
            <Suspense fallback={<PageFallback />}>
              <HomePage />
            </Suspense>
          }
        />
        <Route
          path="rooms"
          element={
            <Suspense fallback={<PageFallback />}>
              <RoomsPage />
            </Suspense>
          }
        />
        <Route
          path="rooms/:slug"
          element={
            <Suspense fallback={<PageFallback />}>
              <RoomDetailPage />
            </Suspense>
          }
        />
        <Route
          path="services"
          element={
            <Suspense fallback={<PageFallback />}>
              <ServicesPage />
            </Suspense>
          }
        />
        <Route
          path="gallery"
          element={
            <Suspense fallback={<PageFallback />}>
              <GalleryPage />
            </Suspense>
          }
        />
        <Route
          path="reviews"
          element={
            <Suspense fallback={<PageFallback />}>
              <ReviewsPage />
            </Suspense>
          }
        />
        <Route
          path="about"
          element={
            <Suspense fallback={<PageFallback />}>
              <AboutPage />
            </Suspense>
          }
        />
        <Route
          path="contact"
          element={
            <Suspense fallback={<PageFallback />}>
              <ContactPage />
            </Suspense>
          }
        />
        <Route
          path="faq"
          element={
            <SectionGate section="faq">
              <Suspense fallback={<PageFallback />}>
                <FaqPage />
              </Suspense>
            </SectionGate>
          }
        />
        <Route
          path="nearby"
          element={
            <SectionGate section="nearby">
              <Suspense fallback={<PageFallback />}>
                <NearbyPage />
              </Suspense>
            </SectionGate>
          }
        />
        <Route
          path="*"
          element={
            <Suspense fallback={<PageFallback />}>
              <NotFoundPage />
            </Suspense>
          }
        />
      </Route>
    </Route>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      {/* Legacy unprefixed shortcuts redirect cleanly into active language */}
      <Route path="/rooms" element={<Navigate to={`/${getSavedLang()}/rooms`} replace />} />
      <Route path="/rooms/:slug" element={<LegacyRoomRedirect />} />
      <Route path="/services" element={<Navigate to={`/${getSavedLang()}/services`} replace />} />
      <Route path="/gallery" element={<Navigate to={`/${getSavedLang()}/gallery`} replace />} />
      <Route path="/reviews" element={<Navigate to={`/${getSavedLang()}/reviews`} replace />} />
      <Route path="/about" element={<Navigate to={`/${getSavedLang()}/about`} replace />} />
      <Route path="/contact" element={<Navigate to={`/${getSavedLang()}/contact`} replace />} />

      {/* Isolated Admin SPA */}
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<PageFallback dark={false} />}>
            <AdminRoutes />
          </Suspense>
        }
      />

      {/* Public Bilingual Luxury Site — explicit /ar and /en prefixes */}
      {renderPublicSiteRoutes('ar')}
      {renderPublicSiteRoutes('en')}

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
