import { Role } from './enums';

export type Capability =
  | 'rooms.write'
  | 'gallery.write'
  | 'services.write'
  | 'faq.write'
  | 'nearby.write'
  | 'pages.write'
  | 'reviews.moderate'
  | 'reviews.createManual'
  | 'messages.read'
  | 'messages.update'
  | 'messages.delete'
  | 'bookingClicks.read'
  | 'settings.write'
  | 'users.manage'
  | 'activity.read';

export const PERMISSIONS_MATRIX: Record<Capability, readonly Role[]> = {
  'rooms.write': [Role.ADMIN, Role.EDITOR],
  'gallery.write': [Role.ADMIN, Role.EDITOR],
  'services.write': [Role.ADMIN, Role.EDITOR],
  'faq.write': [Role.ADMIN, Role.EDITOR],
  'nearby.write': [Role.ADMIN, Role.EDITOR],
  'pages.write': [Role.ADMIN, Role.EDITOR],
  'reviews.moderate': [Role.ADMIN, Role.EDITOR],
  'reviews.createManual': [Role.ADMIN, Role.EDITOR],
  'messages.read': [Role.ADMIN, Role.RECEPTION],
  'messages.update': [Role.ADMIN, Role.RECEPTION],
  'messages.delete': [Role.ADMIN],
  'bookingClicks.read': [Role.ADMIN, Role.RECEPTION],
  'settings.write': [Role.ADMIN],
  'users.manage': [Role.ADMIN],
  'activity.read': [Role.ADMIN],
};

export function hasCapability(role: Role | null | undefined, capability: Capability): boolean {
  if (!role) return false;
  return PERMISSIONS_MATRIX[capability].includes(role);
}

export function getCapabilitiesForRole(role: Role): Capability[] {
  return (Object.keys(PERMISSIONS_MATRIX) as Capability[]).filter((cap) =>
    PERMISSIONS_MATRIX[cap].includes(role),
  );
}
