import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import arCommon from './locales/ar/common.json';
import arSite from './locales/ar/site.json';
import arAdmin from './locales/ar/admin.json';
import arErrors from './locales/ar/errors.json';

import enCommon from './locales/en/common.json';
import enSite from './locales/en/site.json';
import enAdmin from './locales/en/admin.json';
import enErrors from './locales/en/errors.json';

export const LANG_STORAGE_KEY = 'hotel_palace_lang';

export function getSavedLang(): 'ar' | 'en' {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'ar') return saved;
  } catch {
    // Ignore storage error
  }
  return 'ar';
}

export function saveLang(lang: 'ar' | 'en'): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage error
  }
}

void i18n.use(initReactI18next).init({
  resources: {
    ar: {
      common: arCommon,
      site: arSite,
      admin: arAdmin,
      errors: arErrors,
    },
    en: {
      common: enCommon,
      site: enSite,
      admin: enAdmin,
      errors: enErrors,
    },
  },
  lng: 'ar',
  fallbackLng: 'ar',
  defaultNS: 'common',
  ns: ['common', 'site', 'admin', 'errors'],
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
