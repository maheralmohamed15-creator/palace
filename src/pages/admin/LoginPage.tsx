import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Globe, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/src/features/auth/AuthProvider';
import {
  requestPasswordReset,
  signInStaffWithEmail,
  signInStaffWithGoogle,
} from '@/src/features/auth/auth.service';
import { isAppError } from '@/src/shared/errors/AppError';
import { SeoHead } from '@/src/shared/components/SeoHead';
import { useLang } from '@/src/shared/hooks/useLang';
import { saveLang } from '@/src/i18n';

export default function LoginPage() {
  const { t, i18n } = useTranslation(['admin', 'common', 'errors']);
  const lang = useLang();
  const { profile, isLoading, noAccessError, clearNoAccessError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  if (!isLoading && profile) {
    const from = (location.state as { from?: string } | null)?.from || '/admin';
    return <Navigate to={from} replace />;
  }

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearNoAccessError();
    setErrorMsg(null);
    setResetNotice(null);

    if (!email.trim() || !password) {
      setErrorMsg(t('errors:validation.required'));
      return;
    }

    setSubmitting(true);
    try {
      await signInStaffWithEmail(email, password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setErrorMsg(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    clearNoAccessError();
    setErrorMsg(null);
    setResetNotice(null);
    setGoogleLoading(true);
    try {
      await signInStaffWithGoogle();
      navigate('/admin', { replace: true });
    } catch (err) {
      setErrorMsg(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setResetNotice(null);
    if (!email.trim()) {
      setErrorMsg(t('admin:login.enterEmailFirst'));
      return;
    }
    try {
      await requestPasswordReset(email);
      setResetNotice(t('admin:login.resetSent'));
    } catch (err) {
      setErrorMsg(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    }
  };

  const toggleLang = () => {
    const next = lang === 'ar' ? 'en' : 'ar';
    void i18n.changeLanguage(next);
    document.documentElement.lang = next;
    document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
    saveLang(next);
  };

  return (
    <div className="theme-admin min-h-screen bg-[#F7F6F3] text-[#1A1A1A] flex flex-col items-center justify-center p-4">
      <SeoHead title={t('admin:login.title')} lang={lang} noIndex />

      <div className="w-full max-w-md bg-white border border-[#E5E1D8] p-7 sm:p-9 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-[#1A1A1A]">
              {t('admin:login.title')}
            </h1>
            <p className="text-xs text-[#656058]">{t('admin:login.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#E5E1D8] text-[#656058] hover:text-[#1A1A1A] cursor-pointer shrink-0"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{t('common:switchLanguage')}</span>
          </button>
        </div>

        {noAccessError ? (
          <div role="alert" className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-200 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{t('admin:login.noAccess')}</span>
          </div>
        ) : null}

        {errorMsg ? (
          <div role="alert" className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-200 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        ) : null}

        {resetNotice ? (
          <div role="status" className="flex items-start gap-2.5 p-3.5 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{resetNotice}</span>
          </div>
        ) : null}

        <button
          type="button"
          disabled={googleLoading || submitting}
          onClick={() => void handleGoogleLogin()}
          className="w-full px-4 py-2.5 text-sm font-semibold bg-[#1A1A1A] text-white hover:bg-[#333] transition-colors disabled:opacity-50 cursor-pointer"
        >
          {googleLoading ? t('common:loading') : t('admin:login.signInGoogle')}
        </button>

        <div className="flex items-center gap-3 text-xs text-[#656058]">
          <div className="flex-1 h-px bg-[#E5E1D8]" />
          <span>{t('admin:login.orDivider')}</span>
          <div className="flex-1 h-px bg-[#E5E1D8]" />
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="admin-email" className="block text-xs font-medium text-[#1A1A1A]">
              {t('admin:login.emailLabel')}
            </label>
            <input
              id="admin-email"
              type="email"
              dir="ltr"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="admin-password" className="block text-xs font-medium text-[#1A1A1A]">
                {t('admin:login.passwordLabel')}
              </label>
              <button
                type="button"
                onClick={() => void handleForgotPassword()}
                className="text-xs text-[#9B7727] hover:underline cursor-pointer"
              >
                {t('admin:login.forgotPassword')}
              </button>
            </div>
            <input
              id="admin-password"
              type="password"
              dir="ltr"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || googleLoading}
            className="w-full px-4 py-2.5 text-sm font-semibold bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? t('common:loading') : t('admin:login.signInEmail')}
          </button>
        </form>
      </div>
    </div>
  );
}
