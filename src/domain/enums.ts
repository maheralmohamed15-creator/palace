export enum Role {
  ADMIN = 'admin',
  EDITOR = 'editor',
  RECEPTION = 'reception',
}

export enum ReviewStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum ReviewSource {
  GUEST = 'guest',
  ADMIN = 'admin',
}

export enum MessageStatus {
  NEW = 'new',
  READ = 'read',
  REPLIED = 'replied',
}

export enum ActivityAction {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
}

export enum EntityType {
  SETTINGS = 'settings',
  PAGES = 'pages',
  ROOMS = 'rooms',
  SERVICES = 'services',
  GALLERY = 'gallery',
  FAQ = 'faq',
  NEARBY = 'nearby',
  REVIEWS = 'reviews',
  MESSAGES = 'messages',
  USERS = 'users',
}

export type SupportedLang = 'ar' | 'en';
