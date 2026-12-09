import { useCallback } from 'react';
import { pickLocalized, type LocalizedText } from '@/src/domain/localized';
import { useLang } from './useLang';

export function useLocalized() {
  const lang = useLang();
  return useCallback(
    (value: Partial<LocalizedText> | null | undefined): string => pickLocalized(value, lang),
    [lang],
  );
}
