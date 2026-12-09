import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  ALLOWED_IMAGEKIT_FOLDERS,
  generateImageKitAuthParams,
  isAllowedImageKitFolder,
  isValidImageKitFileId,
  verifyMediaAuthorizedStaff,
} from '@/server/imagekit';

describe('ImageKit server authentication & validation', () => {
  it('generates valid HMAC-SHA1 auth signature within 1-hour expiry window', () => {
    const testSecret = 'test_server_only_key_12345';
    const fixedNow = 1_700_000_000;
    const params = generateImageKitAuthParams(testSecret, fixedNow);

    expect(params.token).toMatch(/^[0-9a-f-]{36}$/i);
    expect(params.expire).toBe(fixedNow + 1800);
    expect(params.expire - fixedNow).toBeLessThan(3600);

    const expectedSig = crypto
      .createHmac('sha1', testSecret)
      .update(`${params.token}${params.expire}`)
      .digest('hex');
    expect(params.signature).toBe(expectedSig);
  });

  it('validates ImageKit fileIds and blocks path traversal or injection', () => {
    expect(isValidImageKitFileId('66f2a9c4b1e742001c88abcd')).toBe(true);
    expect(isValidImageKitFileId('file_1234-ABCD')).toBe(true);
    expect(isValidImageKitFileId('../etc/passwd')).toBe(false);
    expect(isValidImageKitFileId('abc/def')).toBe(false);
    expect(isValidImageKitFileId('short')).toBe(false);
    expect(isValidImageKitFileId('')).toBe(false);
    expect(isValidImageKitFileId(null)).toBe(false);
  });

  it('allows only configured hotel-palace ImageKit subfolders', () => {
    for (const folder of ALLOWED_IMAGEKIT_FOLDERS) {
      expect(isAllowedImageKitFolder(folder)).toBe(true);
    }
    expect(isAllowedImageKitFolder('hotel-palace/rooms')).toBe(true);
    expect(isAllowedImageKitFolder('hotel-palace/gallery')).toBe(true);
    expect(isAllowedImageKitFolder('hotel-palace/facilities')).toBe(true);
    expect(isAllowedImageKitFolder('hotel-palace/general')).toBe(true);
    expect(isAllowedImageKitFolder('hotel-palace/../evil')).toBe(false);
    expect(isAllowedImageKitFolder('other-folder')).toBe(false);
  });

  it('rejects unauthenticated requests without Bearer token with 401', async () => {
    const missing = await verifyMediaAuthorizedStaff(undefined);
    expect(missing.ok).toBe(false);
    if (!missing.ok) {
      expect(missing.status).toBe(401);
    }

    const malformed = await verifyMediaAuthorizedStaff('Basic abc123');
    expect(malformed.ok).toBe(false);
    if (!malformed.ok) {
      expect(malformed.status).toBe(401);
    }

    const emptyToken = await verifyMediaAuthorizedStaff('Bearer   ');
    expect(emptyToken.ok).toBe(false);
    if (!emptyToken.ok) {
      expect(emptyToken.status).toBe(401);
    }
  });
});
