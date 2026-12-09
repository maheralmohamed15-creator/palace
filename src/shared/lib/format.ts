import { SupportedLang } from '@/src/domain/enums';

export function formatUsdPrice(amount: number, lang: SupportedLang): string {
  const formatted = new Intl.NumberFormat(lang === 'ar' ? 'en-US' : 'en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
  return formatted;
}

export function formatNumberLatin(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function formatDateTime(date: Date | null | undefined, lang: SupportedLang): string {
  if (!date) return '—';
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SY-u-nu-latn' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateShort(date: Date | null | undefined, lang: SupportedLang): string {
  if (!date) return '—';
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SY-u-nu-latn' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}
