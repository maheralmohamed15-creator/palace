/**
 * Build-time sitemap generator for Hotel Palace (Architecture §6.2 / SEO).
 * Run: npx tsx scripts/generate-sitemap.ts
 * Reads SITE_URL (or VITE_SITE_URL) and fetches visible rooms from Firestore REST API.
 */
import fs from 'node:fs';
import path from 'node:path';

interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

function readFirebaseConfig(): FirebaseAppletConfig {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (!fs.existsSync(cfgPath)) return {};
  return JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as FirebaseAppletConfig;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function fetchVisibleRoomSlugs(config: FirebaseAppletConfig): Promise<string[]> {
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID || config.projectId;
  const databaseId = process.env.VITE_FIREBASE_DATABASE_ID || config.firestoreDatabaseId || '(default)';
  if (!projectId) return [];

  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents:runQuery`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'rooms' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'visible' },
              op: 'EQUAL',
              value: { booleanValue: true },
            },
          },
          limit: 100,
        },
      }),
    });

    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{
      document?: { fields?: { slug?: { stringValue?: string } } };
    }>;

    return rows
      .map((r) => r.document?.fields?.slug?.stringValue)
      .filter((s): s is string => typeof s === 'string' && s.length > 0);
  } catch {
    return [];
  }
}

function buildUrlEntry(siteUrl: string, pathSuffix: string, lastmod: string): string {
  const arUrl = `${siteUrl}/ar${pathSuffix}`;
  const enUrl = `${siteUrl}/en${pathSuffix}`;

  const renderNode = (loc: string) => `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${lastmod}</lastmod>
    <xhtml:link rel="alternate" hreflang="ar" href="${escapeXml(arUrl)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(enUrl)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(arUrl)}" />
  </url>`;

  return `${renderNode(arUrl)}\n${renderNode(enUrl)}`;
}

async function main() {
  const siteUrl = (process.env.VITE_SITE_URL || process.env.APP_URL || 'https://hotelpalace.example.com').replace(/\/+$/, '');
  const config = readFirebaseConfig();
  const roomSlugs = await fetchVisibleRoomSlugs(config);
  const lastmod = new Date().toISOString().slice(0, 10);

  const staticPaths = ['', '/rooms', '/services', '/gallery', '/reviews', '/about', '/contact'];
  const allPaths = [...staticPaths, ...roomSlugs.map((slug) => `/rooms/${slug}`)];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${allPaths.map((p) => buildUrlEntry(siteUrl, p, lastmod)).join('\n')}
</urlset>
`;

  const outDir = path.resolve(process.cwd(), 'public');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'sitemap.xml'), xml, 'utf8');
  console.log(`Generated sitemap.xml with ${allPaths.length * 2} localized URLs.`);
}

void main();
