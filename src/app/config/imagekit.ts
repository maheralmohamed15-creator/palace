import { imageKitEnv } from './env';

export const IMAGEKIT_FOLDERS = {
  ROOMS: 'hotel-palace/rooms',
  GALLERY: 'hotel-palace/gallery',
  FACILITIES: 'hotel-palace/facilities',
  GENERAL: 'hotel-palace/general',
} as const;

export type ImageKitFolder = (typeof IMAGEKIT_FOLDERS)[keyof typeof IMAGEKIT_FOLDERS];

export const IMAGEKIT_CONFIG = {
  publicKey: imageKitEnv.publicKey,
  urlEndpoint: imageKitEnv.urlEndpoint,
  uploadUrl: 'https://upload.imagekit.io/api/v1/files/upload',
  rootFolder: 'hotel-palace',
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] as readonly string[],
  isClientConfigured: Boolean(imageKitEnv.publicKey && imageKitEnv.urlEndpoint),
};
