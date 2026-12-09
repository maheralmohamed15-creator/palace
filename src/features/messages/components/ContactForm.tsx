import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { CheckCircle2 } from 'lucide-react';
import { contactMessageFormSchema, type ContactMessageInput } from '../messages.schema';
import { submitContactMessage } from '../messages.public.repository';
import { useLang } from '@/src/shared/hooks/useLang';
import { getRateLimitRemainingMs, markRateLimitUsed } from '@/src/shared/lib/rateLimit';
import { isAppError } from '@/src/shared/errors/AppError';

export function ContactForm() {
  const { t } = useTranslation(['site', 'errors']);
  const lang = useLang();
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactMessageInput>({
    resolver: zodResolver(contactMessageFormSchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      message: '',
      honeypot: '',
    },
  });

  const onSubmit = async (data: ContactMessageInput) => {
    setServerError(null);

    if (data.honeypot && data.honeypot.trim().length > 0) {
      setSubmitted(true);
      return;
    }

    const remainingMs = getRateLimitRemainingMs('contact');
    if (remainingMs > 0) {
      const minutes = Math.max(1, Math.ceil(remainingMs / 60000));
      setServerError(t('site:contact.rateLimitError', { minutes }));
      return;
    }

    try {
      await submitContactMessage(data, lang);
      markRateLimitUsed('contact');
      reset();
      setSubmitted(true);
    } catch (err) {
      setServerError(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    }
  };

  if (submitted) {
    return (
      <div
        role="status"
        data-testid="contact-success"
        className="p-8 sm:p-10 bg-[#151515] border border-[#C9A24B]/45 space-y-4"
      >
        <CheckCircle2 className="w-7 h-7 text-[#C9A24B]" />
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F1E6]">
          {t('site:contact.successTitle')}
        </h2>
        <p className="text-sm text-[#A8A39A] leading-relaxed">
          {t('site:contact.successMessage')}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="p-7 sm:p-9 bg-[#151515] border border-white/10 space-y-6"
    >
      <div className="space-y-2 pb-4 border-b border-white/10">
        <div className="w-8 h-px bg-[#C9A24B]" aria-hidden="true" />
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F1E6]">
          {t('site:contact.formTitle')}
        </h2>
      </div>

      {/* Hidden Honeypot */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="contact-company">Company</label>
        <input
          id="contact-company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          {...register('honeypot')}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="contact-name" className="block text-xs font-medium text-[#D5CFC2]">
          {t('site:contact.nameLabel')} *
        </label>
        <input
          id="contact-name"
          type="text"
          maxLength={100}
          placeholder={t('site:contact.namePlaceholder')}
          {...register('name')}
          className="w-full px-4 py-3 text-sm bg-[#0B0B0B] border border-white/15 text-[#F5F1E6] placeholder:text-[#A8A39A]/55 focus:outline-none focus:border-[#C9A24B] transition-colors"
        />
        {errors.name ? (
          <p className="text-xs text-red-400">{t('errors:validation.required')}</p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="space-y-2">
          <label htmlFor="contact-phone" className="block text-xs font-medium text-[#D5CFC2]">
            {t('site:contact.phoneLabel')} *
          </label>
          <input
            id="contact-phone"
            type="tel"
            dir="ltr"
            maxLength={30}
            placeholder={t('site:contact.phonePlaceholder')}
            {...register('phone')}
            className="w-full px-4 py-3 text-sm bg-[#0B0B0B] border border-white/15 text-[#F5F1E6] placeholder:text-[#A8A39A]/55 focus:outline-none focus:border-[#C9A24B] transition-colors"
          />
          {errors.phone ? (
            <p className="text-xs text-red-400">{t('errors:validation.required')}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <label htmlFor="contact-email" className="block text-xs font-medium text-[#D5CFC2]">
            {t('site:contact.emailLabel')}
          </label>
          <input
            id="contact-email"
            type="email"
            dir="ltr"
            maxLength={120}
            placeholder={t('site:contact.emailPlaceholder')}
            {...register('email')}
            className="w-full px-4 py-3 text-sm bg-[#0B0B0B] border border-white/15 text-[#F5F1E6] placeholder:text-[#A8A39A]/55 focus:outline-none focus:border-[#C9A24B] transition-colors"
          />
          {errors.email ? (
            <p className="text-xs text-red-400">{t('errors:validation.invalidEmail')}</p>
          ) : null}
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="contact-message" className="block text-xs font-medium text-[#D5CFC2]">
          {t('site:contact.messageLabel')} *
        </label>
        <textarea
          id="contact-message"
          rows={5}
          maxLength={2000}
          placeholder={t('site:contact.messagePlaceholder')}
          {...register('message')}
          className="w-full px-4 py-3 text-sm bg-[#0B0B0B] border border-white/15 text-[#F5F1E6] placeholder:text-[#A8A39A]/55 focus:outline-none focus:border-[#C9A24B] transition-colors"
        />
        {errors.message ? (
          <p className="text-xs text-red-400">{t('errors:validation.required')}</p>
        ) : null}
      </div>

      {serverError ? (
        <p role="alert" className="text-xs text-red-400">
          {serverError}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full px-6 py-3.5 text-sm font-semibold tracking-wide bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-colors disabled:opacity-50 cursor-pointer"
      >
        {isSubmitting ? t('site:contact.sending') : t('site:contact.sendButton')}
      </button>
    </form>
  );
}
