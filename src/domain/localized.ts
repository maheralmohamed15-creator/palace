import { SupportedLang } from './enums';

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface MediaImage {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
}

export function emptyLocalizedText(): LocalizedText {
  return { ar: '', en: '' };
}

export function pickLocalized(
  value: Partial<LocalizedText> | null | undefined,
  lang: SupportedLang,
): string {
  if (!value) return '';
  const preferred = value[lang]?.trim();
  if (preferred) return preferred;
  const fallbackAr = value.ar?.trim();
  if (fallbackAr) return fallbackAr;
  return value.en?.trim() ?? '';
}
