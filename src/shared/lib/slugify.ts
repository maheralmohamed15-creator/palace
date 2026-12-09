export function slugify(input: string): string {
  const ascii = input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return ascii.slice(0, 60);
}

export const SLUG_REGEX = /^[a-z0-9-]{3,60}$/;

export function isValidSlug(slug: string): boolean {
  return SLUG_REGEX.test(slug);
}
