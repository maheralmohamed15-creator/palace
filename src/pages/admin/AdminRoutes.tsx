import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/src/features/auth/AuthProvider';
import { AuthGate } from '@/src/app/router/guards/AuthGate';
import { RoleGate } from '@/src/app/router/guards/RoleGate';
import { AdminLayout } from './AdminLayout';
import LoginPage from './LoginPage';
import DashboardPage from './DashboardPage';
import RoomsListPage from './RoomsListPage';
import RoomEditPage from './RoomEditPage';
import GalleryAdminPage from './GalleryAdminPage';
import ServicesAdminPage from './ServicesAdminPage';
import ReviewsAdminPage from './ReviewsAdminPage';
import MessagesAdminPage from './MessagesAdminPage';
import BookingLogPage from './BookingLogPage';
import PagesContentPage from './PagesContentPage';
import FaqAdminPage from './FaqAdminPage';
import NearbyAdminPage from './NearbyAdminPage';
import SettingsAdminPage from './SettingsAdminPage';
import UsersAdminPage from './UsersAdminPage';
import ActivityLogPage from './ActivityLogPage';

/**
 * Isolated lazy-loaded Admin route tree (code-split at the /admin/* boundary in AppRouter).
 * Keeps Firebase Auth and full Firestore SDK strictly outside the public guest website bundle
 * while ensuring instant, zero-flicker navigation between all admin sections without unmounting AdminLayout.
 */
export default function AdminRoutes() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route
          element={
            <AuthGate>
              <AdminLayout />
            </AuthGate>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route
            path="rooms"
            element={
              <RoleGate capability="rooms.write">
                <RoomsListPage />
              </RoleGate>
            }
          />
          <Route
            path="rooms/new"
            element={
              <RoleGate capability="rooms.write">
                <RoomEditPage />
              </RoleGate>
            }
          />
          <Route
            path="rooms/:id"
            element={
              <RoleGate capability="rooms.write">
                <RoomEditPage />
              </RoleGate>
            }
          />
          <Route
            path="gallery"
            element={
              <RoleGate capability="gallery.write">
                <GalleryAdminPage />
              </RoleGate>
            }
          />
          <Route
            path="services"
            element={
              <RoleGate capability="services.write">
                <ServicesAdminPage />
              </RoleGate>
            }
          />
          <Route
            path="reviews"
            element={
              <RoleGate capability="reviews.moderate">
                <ReviewsAdminPage />
              </RoleGate>
            }
          />
          <Route
            path="messages"
            element={
              <RoleGate capability="messages.read">
                <MessagesAdminPage />
              </RoleGate>
            }
          />
          <Route
            path="booking-log"
            element={
              <RoleGate capability="bookingClicks.read">
                <BookingLogPage />
              </RoleGate>
            }
          />
          <Route
            path="pages"
            element={
              <RoleGate capability="pages.write">
                <PagesContentPage />
              </RoleGate>
            }
          />
          <Route
            path="faq"
            element={
              <RoleGate capability="faq.write">
                <FaqAdminPage />
              </RoleGate>
            }
          />
          <Route
            path="nearby"
            element={
              <RoleGate capability="nearby.write">
                <NearbyAdminPage />
              </RoleGate>
            }
          />
          <Route
            path="settings"
            element={
              <RoleGate capability="settings.write">
                <SettingsAdminPage />
              </RoleGate>
            }
          />
          <Route
            path="users"
            element={
              <RoleGate capability="users.manage">
                <UsersAdminPage />
              </RoleGate>
            }
          />
          <Route
            path="activity"
            element={
              <RoleGate capability="activity.read">
                <ActivityLogPage />
              </RoleGate>
            }
          />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
