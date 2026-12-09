import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const ALLOWED_IMAGEKIT_FOLDERS = [
  'hotel-palace/rooms',
  'hotel-palace/gallery',
  'hotel-palace/facilities',
  'hotel-palace/general',
] as const;

export type ImageKitFolder = (typeof ALLOWED_IMAGEKIT_FOLDERS)[number];

const IMAGEKIT_FILE_ID_REGEX = /^[a-zA-Z0-9_-]{6,128}$/;
const BOOTSTRAPPED_ADMIN_EMAIL = 'maheralmohamed15@gmail.com';
const AUTH_TTL_SECONDS = 30 * 60; // 30 minutes (< ImageKit's 1-hour limit)

interface FirebaseConfigFile {
  apiKey?: string;
  projectId?: string;
  firestoreDatabaseId?: string;
}

let cachedFirebaseConfig: FirebaseConfigFile | null = null;

function getFirebaseServerConfig(): Required<FirebaseConfigFile> {
  if (!cachedFirebaseConfig) {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      cachedFirebaseConfig = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as FirebaseConfigFile;
    } else {
      cachedFirebaseConfig = {};
    }
  }

  return {
    apiKey: process.env.VITE_FIREBASE_API_KEY || cachedFirebaseConfig.apiKey || '',
    projectId: process.env.VITE_FIREBASE_PROJECT_ID || cachedFirebaseConfig.projectId || '',
    firestoreDatabaseId:
      process.env.VITE_FIREBASE_DATABASE_ID ||
      cachedFirebaseConfig.firestoreDatabaseId ||
      '(default)',
  };
}

export interface ImageKitServerEnv {
  privateKey: string;
  publicKey: string;
  urlEndpoint: string;
  isConfigured: boolean;
}

export function getImageKitServerEnv(): ImageKitServerEnv {
  const privateKey = (process.env.IMAGEKIT_PRIVATE_KEY ?? '').trim();
  const publicKey = (process.env.VITE_IMAGEKIT_PUBLIC_KEY ?? '').trim();
  const urlEndpoint = (process.env.VITE_IMAGEKIT_URL_ENDPOINT ?? '').trim().replace(/\/+$/, '');
  return {
    privateKey,
    publicKey,
    urlEndpoint,
    isConfigured: Boolean(privateKey && publicKey && urlEndpoint),
  };
}

export interface ImageKitAuthParams {
  token: string;
  expire: number;
  signature: string;
}

/**
 * Generates ImageKit Upload API v1 HMAC-SHA1 authentication parameters using the
 * server-only IMAGEKIT_PRIVATE_KEY.
 */
export function generateImageKitAuthParams(
  privateKey: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): ImageKitAuthParams {
  const token = crypto.randomUUID();
  const expire = nowSeconds + AUTH_TTL_SECONDS;
  const signature = crypto
    .createHmac('sha1', privateKey)
    .update(`${token}${expire}`)
    .digest('hex');

  return { token, expire, signature };
}

export function isValidImageKitFileId(fileId: unknown): fileId is string {
  return typeof fileId === 'string' && IMAGEKIT_FILE_ID_REGEX.test(fileId);
}

export function isAllowedImageKitFolder(folder: unknown): folder is ImageKitFolder {
  return (
    typeof folder === 'string' &&
    (ALLOWED_IMAGEKIT_FOLDERS as readonly string[]).includes(folder)
  );
}

export interface VerifiedStaffResult {
  ok: true;
  uid: string;
  email: string;
  role: 'admin' | 'editor';
}

export interface DeniedStaffResult {
  ok: false;
  status: 401 | 403 | 500;
  error: string;
}

/**
 * Verifies a Firebase Auth ID token via Identity Toolkit and checks that the caller
 * is an active admin or editor in Firestore (never trusting client claims alone).
 */
export async function verifyMediaAuthorizedStaff(
  authorizationHeader: string | undefined,
): Promise<VerifiedStaffResult | DeniedStaffResult> {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Missing authorization token.' };
  }

  const idToken = authorizationHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096) {
    return { ok: false, status: 401, error: 'Invalid authorization token.' };
  }

  const fb = getFirebaseServerConfig();
  if (!fb.apiKey || !fb.projectId) {
    return { ok: false, status: 500, error: 'Firebase configuration missing on server.' };
  }

  // Step 1: Verify ID token cryptographically with Firebase Identity Toolkit
  const lookupUrl = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fb.apiKey)}`;
  const lookupRes = await fetch(lookupUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });

  if (!lookupRes.ok) {
    return { ok: false, status: 401, error: 'Invalid or expired authentication token.' };
  }

  const lookupJson = (await lookupRes.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      emailVerified?: boolean;
      disabled?: boolean;
    }>;
  };

  const user = lookupJson.users?.[0];
  if (!user?.localId || user.disabled) {
    return { ok: false, status: 401, error: 'User account is unavailable.' };
  }

  const uid = user.localId;
  const email = (user.email ?? '').toLowerCase();
  const isBootstrappedAdmin =
    email === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified === true;

  // Step 2: Check Firestore staff profile (users/{uid}) using the caller's verified token
  const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(fb.projectId)}/databases/${encodeURIComponent(fb.firestoreDatabaseId)}/documents/users/${encodeURIComponent(uid)}`;
  const profileRes = await fetch(docUrl, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });

  if (profileRes.status === 404) {
    if (isBootstrappedAdmin) {
      return { ok: true, uid, email, role: 'admin' };
    }
    return { ok: false, status: 403, error: 'Staff profile not found.' };
  }

  if (!profileRes.ok) {
    if (isBootstrappedAdmin) {
      return { ok: true, uid, email, role: 'admin' };
    }
    return { ok: false, status: 403, error: 'Access denied.' };
  }

  const docJson = (await profileRes.json()) as {
    fields?: {
      active?: { booleanValue?: boolean };
      role?: { stringValue?: string };
    };
  };

  const isActive = docJson.fields?.active?.booleanValue === true;
  const role = docJson.fields?.role?.stringValue;

  if (isBootstrappedAdmin && (!isActive || role !== 'admin')) {
    return { ok: true, uid, email, role: 'admin' };
  }

  if (!isActive || (role !== 'admin' && role !== 'editor')) {
    return {
      ok: false,
      status: 403,
      error: 'Only active admins and editors may manage hotel media.',
    };
  }

  return { ok: true, uid, email, role };
}

/**
 * Deletes an asset from ImageKit using the server-side private key over HTTP Basic Auth.
 */
export async function deleteImageKitAsset(
  fileId: string,
  privateKey: string,
): Promise<{ deleted: boolean; notFound?: boolean }> {
  if (!isValidImageKitFileId(fileId)) {
    throw new Error('Invalid ImageKit fileId');
  }

  const basicToken = Buffer.from(`${privateKey}:`).toString('base64');
  const endpoint = `https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}`;

  const res = await fetch(endpoint, {
    method: 'DELETE',
    headers: {
      Authorization: `Basic ${basicToken}`,
    },
  });

  if (res.status === 204 || res.status === 200) {
    return { deleted: true };
  }

  if (res.status === 404) {
    return { deleted: true, notFound: true };
  }

  throw new Error(`ImageKit delete failed with status ${res.status}`);
}
