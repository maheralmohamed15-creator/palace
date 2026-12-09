export const PAGINATION_PAGE_SIZE = 20;
export const PUBLIC_STALE_TIME_MS = 2 * 60 * 1000;
export const MESSAGES_BADGE_REFETCH_MS = 60 * 1000;
export const MAX_ROOM_IMAGES = 30;
export const MAX_ROOM_AMENITIES = 40;
export const MAX_ABOUT_IMAGES = 20;
export const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_DIMENSION_PX = 2000;
export const MAX_PARALLEL_UPLOADS = 3;

/**
 * Initial placeholder values used ONLY in the Admin Settings form when settings/hotel
 * has not been created yet (per Architecture C2). Never rendered directly on public pages.
 */
export const INITIAL_SETTINGS_FORM_DEFAULTS = {
  mapsUrl: 'https://maps.app.goo.gl/E7kPw5mo1cbcFn1q9',
  plusCode: '26WG+7VX',
  stars: 5,
  checkIn: '14:00',
  checkOut: '12:00',
} as const;
