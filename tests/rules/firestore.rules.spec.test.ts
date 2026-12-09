import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesContent = fs.readFileSync(rulesPath, 'utf8');

/**
 * Verifies critical security invariants required by PRD §5 & Architecture §3.3.
 * For full Firestore Emulator runtime testing in CI/local environments with Java:
 *   firebase emulators:exec --only firestore "vitest run"
 */
describe('Firestore Security Rules invariants', () => {
  it('uses rules_version 2 and default deny fallback', () => {
    expect(rulesContent).toContain("rules_version = '2';");
    expect(rulesContent).toMatch(/match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  });

  it('restricts public reads on rooms/services/gallery/faq/nearby to visible == true', () => {
    expect(rulesContent).toContain('existing().visible == true');
  });

  it('enforces guest review creation with forced status=pending and source=guest', () => {
    expect(rulesContent).toContain("data.status == 'pending'");
    expect(rulesContent).toContain("data.source == 'guest'");
  });

  it('enforces guest contact message creation with forced status=new', () => {
    expect(rulesContent).toContain("data.status == 'new'");
  });

  it('prevents reception from deleting messages and enforces status-only updates', () => {
    expect(rulesContent).toMatch(/match \/messages\/\{messageId\}[\s\S]*allow delete: if .*isAdmin\(\);/);
    expect(rulesContent).toContain("hasOnly(['status', 'updatedAt'])");
  });

  it('enforces append-only activityLog (no update/delete) and immutable bookingClicks', () => {
    expect(rulesContent).toMatch(/match \/activityLog\/\{logId\}[\s\S]*allow update, delete: if false/);
    expect(rulesContent).toMatch(/match \/bookingClicks\/\{clickId\}[\s\S]*allow update, delete: if false/);
  });

  it('blocks self-role or self-active privilege escalation on users collection', () => {
    expect(rulesContent).toMatch(/match \/users\/\{userId\}[\s\S]*request\.auth\.uid != userId/);
  });
});
