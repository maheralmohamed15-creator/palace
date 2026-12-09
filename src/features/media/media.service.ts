import imageCompression from 'browser-image-compression';
import { adminAuth } from '@/src/app/config/firebase.admin';
import {
  IMAGEKIT_CONFIG,
  IMAGEKIT_FOLDERS,
  type ImageKitFolder,
} from '@/src/app/config/imagekit';
import {
  MAX_IMAGE_DIMENSION_PX,
  MAX_IMAGE_FILE_BYTES,
  MAX_PARALLEL_UPLOADS,
} from '@/src/app/config/constants';
import { type MediaImage } from '@/src/domain/localized';
import { AppError, AppErrorKind } from '@/src/shared/errors/AppError';
import { logger } from '@/src/shared/lib/logger';

export function validateImageFile(file: File): void {
  if (!IMAGEKIT_CONFIG.allowedMimeTypes.includes(file.type)) {
    throw new AppError({
      code: 'invalid-file-type',
      kind: AppErrorKind.UPLOAD,
      messageKey: 'errors:uploadInvalidType',
    });
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    throw new AppError({
      code: 'file-too-large',
      kind: AppErrorKind.UPLOAD,
      messageKey: 'errors:uploadTooLarge',
    });
  }
}

/**
 * Compresses, resizes to max 2000px, and strips EXIF metadata via browser canvas re-encoding.
 */
export async function compressImageForUpload(file: File): Promise<File> {
  validateImageFile(file);
  const compressed = await imageCompression(file, {
    maxWidthOrHeight: MAX_IMAGE_DIMENSION_PX,
    maxSizeMB: 2.5,
    useWebWorker: true,
    preserveExif: false,
  });
  return compressed;
}

export interface ImageKitStatus {
  configured: boolean;
  hasPrivateKey: boolean;
  hasPublicKey: boolean;
  hasUrlEndpoint: boolean;
}

export async function fetchImageKitStatus(): Promise<ImageKitStatus> {
  try {
    const res = await fetch('/api/media/imagekit-status', { cache: 'no-store' });
    if (!res.ok) {
      return {
        configured: false,
        hasPrivateKey: false,
        hasPublicKey: Boolean(IMAGEKIT_CONFIG.publicKey),
        hasUrlEndpoint: Boolean(IMAGEKIT_CONFIG.urlEndpoint),
      };
    }
    return (await res.json()) as ImageKitStatus;
  } catch {
    return {
      configured: false,
      hasPrivateKey: false,
      hasPublicKey: Boolean(IMAGEKIT_CONFIG.publicKey),
      hasUrlEndpoint: Boolean(IMAGEKIT_CONFIG.urlEndpoint),
    };
  }
}

interface ImageKitAuthResponse {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
  urlEndpoint: string;
}

async function getStaffBearerToken(): Promise<string> {
  const currentUser = adminAuth.currentUser;
  if (!currentUser) {
    throw new AppError({
      code: 'unauthenticated',
      kind: AppErrorKind.AUTH,
      messageKey: 'errors:permissionDenied',
    });
  }
  return currentUser.getIdToken();
}

async function requestImageKitAuth(): Promise<ImageKitAuthResponse> {
  const idToken = await getStaffBearerToken();
  const res = await fetch('/api/media/imagekit-auth', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    cache: 'no-store',
  });

  if (res.status === 401 || res.status === 403) {
    throw new AppError({
      code: `auth-${res.status}`,
      kind: AppErrorKind.PERMISSION_DENIED,
      messageKey: 'errors:permissionDenied',
    });
  }

  if (res.status === 503) {
    throw new AppError({
      code: 'imagekit-not-configured',
      kind: AppErrorKind.UPLOAD,
      messageKey: 'admin:uploader.notConfiguredTitle',
    });
  }

  if (!res.ok) {
    throw new AppError({
      code: `auth-http-${res.status}`,
      kind: AppErrorKind.UPLOAD,
      messageKey: 'errors:uploadFailed',
      retryable: res.status >= 500,
    });
  }

  return (await res.json()) as ImageKitAuthResponse;
}

export interface UploadSingleOptions {
  file: File;
  folder?: ImageKitFolder;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

function sanitizeFileName(name: string): string {
  const clean = name
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || `hotel-palace-${Date.now()}.jpg`;
}

function uploadWithXhr(
  compressedFile: File,
  folder: ImageKitFolder,
  auth: ImageKitAuthResponse,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal,
): Promise<MediaImage> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('file', compressedFile);
    formData.append('fileName', sanitizeFileName(compressedFile.name));
    formData.append('folder', `/${folder}`);
    formData.append('useUniqueFileName', 'true');
    formData.append('publicKey', auth.publicKey || IMAGEKIT_CONFIG.publicKey);
    formData.append('token', auth.token);
    formData.append('expire', String(auth.expire));
    formData.append('signature', auth.signature);

    const onAbort = () => {
      xhr.abort();
      reject(
        new AppError({
          code: 'aborted',
          kind: AppErrorKind.UPLOAD,
          messageKey: 'errors:uploadFailed',
        }),
      );
    };

    if (signal) {
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
    }

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };

    xhr.onload = () => {
      signal?.removeEventListener('abort', onAbort);
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const json = JSON.parse(xhr.responseText) as {
            url?: string;
            fileId?: string;
            width?: number;
            height?: number;
          };
          if (!json.url || !json.fileId) {
            throw new Error('Missing url or fileId in ImageKit response');
          }
          resolve({
            url: json.url,
            publicId: json.fileId,
            width: typeof json.width === 'number' ? Math.round(json.width) : undefined,
            height: typeof json.height === 'number' ? Math.round(json.height) : undefined,
          });
        } catch (err) {
          reject(
            new AppError({
              code: 'parse-error',
              kind: AppErrorKind.UPLOAD,
              messageKey: 'errors:uploadFailed',
              cause: err,
            }),
          );
        }
      } else {
        reject(
          new AppError({
            code: `http-${xhr.status}`,
            kind: AppErrorKind.UPLOAD,
            messageKey: 'errors:uploadFailed',
            retryable: xhr.status >= 500 || xhr.status === 429,
          }),
        );
      }
    };

    xhr.onerror = () => {
      signal?.removeEventListener('abort', onAbort);
      reject(
        new AppError({
          code: 'network-error',
          kind: AppErrorKind.NETWORK,
          messageKey: 'errors:networkUnavailable',
          retryable: true,
        }),
      );
    };

    xhr.open('POST', IMAGEKIT_CONFIG.uploadUrl);
    xhr.send(formData);
  });
}

export async function uploadImageToImageKit(options: UploadSingleOptions): Promise<MediaImage> {
  const folder = options.folder ?? IMAGEKIT_FOLDERS.GENERAL;
  const compressed = await compressImageForUpload(options.file);

  let lastError: unknown;
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const auth = await requestImageKitAuth();
      return await uploadWithXhr(compressed, folder, auth, options.onProgress, options.signal);
    } catch (err) {
      lastError = err;
      if (options.signal?.aborted) throw err;
      if (err instanceof AppError && !err.retryable) throw err;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }
  }
  throw lastError;
}

/**
 * Deletes an ImageKit-managed image via the authenticated server-side API route.
 * External manual URLs (prefixed with "external/") are skipped cleanly.
 */
export async function deleteImageFromImageKit(fileId: string | null | undefined): Promise<void> {
  if (!fileId || fileId.startsWith('external/')) return;
  try {
    const idToken = await getStaffBearerToken();
    const res = await fetch('/api/media/imagekit-delete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ fileId }),
    });
    if (!res.ok && res.status !== 404) {
      logger.warn('Server ImageKit deletion returned non-OK status', res.status);
    }
  } catch (err) {
    logger.warn('Failed to delete asset from ImageKit', err);
  }
}

export async function runWithConcurrencyLimit<T, R>(
  items: T[],
  worker: (item: T) => Promise<R>,
  concurrency: number = MAX_PARALLEL_UPLOADS,
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let nextIndex = 0;

  async function runNext(): Promise<void> {
    while (nextIndex < items.length) {
      const idx = nextIndex++;
      try {
        const value = await worker(items[idx]);
        results[idx] = { status: 'fulfilled', value };
      } catch (reason) {
        results[idx] = { status: 'rejected', reason };
      }
    }
  }

  const runners = Array.from({ length: Math.min(concurrency, items.length) }, () => runNext());
  await Promise.all(runners);
  return results;
}
