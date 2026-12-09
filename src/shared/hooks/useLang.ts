import { useTranslation } from 'react-i18next';
import { type SupportedLang } from '@/src/domain/enums';

export function useLang(): SupportedLang {
  const { i18n } = useTranslation();
  return i18n.language === 'en' ? 'en' : 'ar';
}
