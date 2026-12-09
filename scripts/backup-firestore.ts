/**
 * Local operator Firestore backup script (Architecture §10 / R10).
 * NEVER imported by the frontend bundle. Requires GOOGLE_APPLICATION_CREDENTIALS
 * or Firebase Admin credentials in your local shell environment.
 *
 * Usage:
 *   npm install -D firebase-admin
 *   GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json npx tsx scripts/backup-firestore.ts
 */
import fs from 'node:fs';
import path from 'node:path';

const COLLECTIONS = [
  'settings',
  'pages',
  'rooms',
  'services',
  'gallery',
  'faq',
  'nearby',
  'reviews',
  'messages',
  'bookingClicks',
  'users',
  'activityLog',
] as const;

async function main() {
  let admin: typeof import('firebase-admin');
  try {
    admin = await import('firebase-admin');
  } catch {
    console.error('Install firebase-admin locally to run offline backups: npm i -D firebase-admin');
    process.exit(1);
  }

  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const cfg = fs.existsSync(cfgPath)
    ? (JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string; firestoreDatabaseId?: string })
    : {};

  if (!admin.apps.length) {
    admin.initializeApp({
      projectId: process.env.VITE_FIREBASE_PROJECT_ID || cfg.projectId,
    });
  }

  const { getFirestore } = await import('firebase-admin/firestore');
  const db = cfg.firestoreDatabaseId
    ? getFirestore(admin.app(), cfg.firestoreDatabaseId)
    : getFirestore(admin.app());

  const snapshotPayload: Record<string, Record<string, unknown>> = {};

  for (const col of COLLECTIONS) {
    const snap = await db.collection(col).get();
    snapshotPayload[col] = {};
    snap.forEach((docSnap) => {
      snapshotPayload[col][docSnap.id] = docSnap.data();
    });
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outDir = path.resolve(process.cwd(), 'backups');
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `firestore-backup-${stamp}.json`);
  fs.writeFileSync(outFile, JSON.stringify(snapshotPayload, null, 2), 'utf8');
  console.log(`Backup written to ${outFile}`);
}

void main();
