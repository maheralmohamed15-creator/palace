const DEFAULT_WIDTHS = [400, 800, 1200, 1600] as const;

export function isImageKitUrl(url: string | null | undefined, configuredEndpoint?: string): boolean {
  if (!url) return false;
  if (configuredEndpoint && url.startsWith(configuredEndpoint)) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname === 'ik.imagekit.io';
  } catch {
    return false;
  }
}

/**
 * Builds an optimized ImageKit CDN URL using query transformations (`tr=w-{width},f-auto,q-auto`)
 * while preserving the original HTTPS URL for non-ImageKit external assets.
 */
export function buildImageKitUrl(
  url: string,
  width: number,
  configuredEndpoint?: string,
): string {
  if (!url) return '';
  if (!isImageKitUrl(url, configuredEndpoint)) {
    return url;
  }
  try {
    const parsed = new URL(url);
    parsed.searchParams.set('tr', `w-${Math.round(width)},f-auto,q-auto`);
    return parsed.toString();
  } catch {
    return url;
  }
}

export function buildImageKitSrcSet(
  url: string,
  configuredEndpoint?: string,
  widths: readonly number[] = DEFAULT_WIDTHS,
): string | undefined {
  if (!isImageKitUrl(url, configuredEndpoint)) {
    return undefined;
  }
  return widths
    .map((w) => `${buildImageKitUrl(url, w, configuredEndpoint)} ${w}w`)
    .join(', ');
}
