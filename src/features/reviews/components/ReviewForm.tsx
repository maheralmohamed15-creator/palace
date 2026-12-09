import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Star, CheckCircle2 } from 'lucide-react';
import { guestReviewFormSchema, type GuestReviewInput } from '../reviews.schema';
import { submitGuestReview } from '../reviews.public.repository';
import { useLang } from '@/src/shared/hooks/useLang';
import { getRateLimitRemainingMs, markRateLimitUsed } from '@/src/shared/lib/rateLimit';
import { isAppError } from '@/src/shared/errors/AppError';

export function ReviewForm() {
  const { t } = useTranslation(['site', 'errors']);
  const lang = useLang();
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GuestReviewInput>({
    resolver: zodResolver(guestReviewFormSchema),
    defaultValues: {
      name: '',
      rating: 5,
      text: '',
      honeypot: '',
    },
  });

  const ratingValue = watch('rating');

  const onSubmit = async (data: GuestReviewInput) => {
    setServerError(null);

    // Silent honeypot drop for bots
    if (data.honeypot && data.honeypot.trim().length > 0) {
      setSubmitted(true);
      return;
    }

    const remainingMs = getRateLimitRemainingMs('review');
    if (remainingMs > 0) {
      const minutes = Math.max(1, Math.ceil(remainingMs / 60000));
      setServerError(t('site:reviews.rateLimitError', { minutes }));
      return;
    }

    try {
      await submitGuestReview(data, lang);
      markRateLimitUsed('review');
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
        data-testid="review-success"
        className="p-8 sm:p-10 bg-[#151515] border border-[#C9A24B]/45 space-y-4"
      >
        <CheckCircle2 className="w-7 h-7 text-[#C9A24B]" />
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F1E6]">
          {t('site:reviews.successTitle')}
        </h3>
        <p className="text-sm text-[#A8A39A] leading-relaxed">
          {t('site:reviews.successMessage')}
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
          {t('site:reviews.writeReviewTitle')}
        </h2>
        <p className="text-xs text-[#A8A39A] leading-relaxed">
          {t('site:reviews.writeReviewSubtitle')}
        </p>
      </div>

      {/* Hidden Honeypot Field */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="review-website">Website</label>
        <input
          id="review-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          {...register('honeypot')}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="review-name" className="block text-xs font-medium text-[#D5CFC2]">
          {t('site:reviews.nameLabel')} *
        </label>
        <input
          id="review-name"
          type="text"
          maxLength={80}
          placeholder={t('site:reviews.namePlaceholder')}
          {...register('name')}
          className="w-full px-4 py-3 text-sm bg-[#0B0B0B] border border-white/15 text-[#F5F1E6] placeholder:text-[#A8A39A]/55 focus:outline-none focus:border-[#C9A24B] transition-colors"
        />
        {errors.name ? (
          <p className="text-xs text-red-400">{t('errors:validation.required')}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <span className="block text-xs font-medium text-[#D5CFC2]">
          {t('site:reviews.ratingLabel')} *
        </span>
        <div
          className="flex items-center gap-1.5"
          role="radiogroup"
          aria-label={t('site:reviews.ratingLabel')}
        >
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={ratingValue === star}
              aria-label={`${star} / 5`}
              onClick={() => setValue('rating', star, { shouldValidate: true })}
              className="p-1.5 cursor-pointer transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-[#C9A24B]"
            >
              <Star
                className={
                  star <= ratingValue
                    ? 'w-6 h-6 fill-[#C9A24B] text-[#C9A24B]'
                    : 'w-6 h-6 text-white/25 hover:text-[#C9A24B]/70'
                }
              />
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="review-text" className="block text-xs font-medium text-[#D5CFC2]">
          {t('site:reviews.textLabel')} *
        </label>
        <textarea
          id="review-text"
          rows={4}
          maxLength={1000}
          placeholder={t('site:reviews.textPlaceholder')}
          {...register('text')}
          className="w-full px-4 py-3 text-sm bg-[#0B0B0B] border border-white/15 text-[#F5F1E6] placeholder:text-[#A8A39A]/55 focus:outline-none focus:border-[#C9A24B] transition-colors"
        />
        {errors.text ? (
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
        {isSubmitting ? t('site:reviews.submitting') : t('site:reviews.submitButton')}
      </button>
    </form>
  );
}
