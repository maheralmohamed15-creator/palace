import { useEffect } from 'react';
import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { type SupportedLang } from '@/src/domain/enums';
import { saveLang } from '@/src/i18n';

interface LangGuardProps {
  lang?: SupportedLang;
}

export function LangGuard({ lang: explicitLang }: LangGuardProps = {}) {
  const { lang: paramLang } = useParams<{ lang: string }>();
  const { i18n } = useTranslation();
  const location = useLocation();

  const resolvedLang = explicitLang ?? paramLang;
  const isValid = resolvedLang === 'ar' || resolvedLang === 'en';

  useEffect(() => {
    if (!isValid) return;
    if (i18n.language !== resolvedLang) {
      void i18n.changeLanguage(resolvedLang);
    }
    document.documentElement.lang = resolvedLang;
    document.documentElement.dir = resolvedLang === 'ar' ? 'rtl' : 'ltr';
    saveLang(resolvedLang);
  }, [resolvedLang, isValid, i18n]);

  if (!isValid) {
    const cleanPath = location.pathname.replace(/^\/+/, '');
    return <Navigate to={`/ar/${cleanPath}${location.search}`} replace />;
  }

  return <Outlet />;
}
