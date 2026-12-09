import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Plus, Check, X as XIcon, Trash2, Star } from 'lucide-react';
import { ReviewSource, ReviewStatus, type SupportedLang } from '@/src/domain/enums';
import { useAuth } from '@/src/features/auth/AuthProvider';
import {
  createManualReview,
  deleteReview,
  listAdminReviewsByStatus,
  updateReviewStatus,
} from '@/src/features/reviews/reviews.admin.repository';
import { adminReviewFormSchema, type AdminReviewInput, type Review } from '@/src/features/reviews/reviews.schema';
import { QueryState } from '@/src/shared/components/QueryState';
import { ConfirmDialog } from '@/src/shared/components/ConfirmDialog';
import { formatDateShort } from '@/src/shared/lib/format';
import { cn } from '@/src/shared/lib/cn';
import { isAppError } from '@/src/shared/errors/AppError';

const TABS: { status: ReviewStatus; labelKey: string }[] = [
  { status: ReviewStatus.PENDING, labelKey: 'admin:reviews.tabPending' },
  { status: ReviewStatus.APPROVED, labelKey: 'admin:reviews.tabApproved' },
  { status: ReviewStatus.REJECTED, labelKey: 'admin:reviews.tabRejected' },
];

export default function ReviewsAdminPage() {
  const { t, i18n } = useTranslation(['admin', 'common', 'errors']);
  const { actor } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawStatus = searchParams.get('status');
  const activeTab: ReviewStatus =
    rawStatus === ReviewStatus.APPROVED || rawStatus === ReviewStatus.REJECTED
      ? rawStatus
      : ReviewStatus.PENDING;

  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualForm, setManualForm] = useState<AdminReviewInput>({
    name: '',
    rating: 5,
    text: '',
    lang: 'ar',
  });
  const [manualError, setManualError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);

  const reviewsQuery = useQuery({
    queryKey: ['admin', 'reviews', activeTab],
    queryFn: () => listAdminReviewsByStatus(activeTab),
    staleTime: 0,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
    await queryClient.invalidateQueries({ queryKey: ['reviews'] });
  };

  const statusMutation = useMutation({
    mutationFn: async ({ review, nextStatus }: { review: Review; nextStatus: ReviewStatus }) => {
      if (!actor) return;
      await updateReviewStatus(review.id, nextStatus, review.name, actor);
    },
    onSuccess: () => {
      toast.success(t('admin:reviews.updatedToast'));
      void invalidate();
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const createManualMutation = useMutation({
    mutationFn: async (input: AdminReviewInput) => {
      if (!actor) throw new Error('Missing actor');
      await createManualReview(input, actor);
    },
    onSuccess: () => {
      toast.success(t('admin:reviews.createdToast'));
      setManualModalOpen(false);
      setManualForm({ name: '', rating: 5, text: '', lang: 'ar' });
      setManualError('');
      void invalidate();
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (review: Review) => {
      if (!actor) return;
      await deleteReview(review.id, review.name, actor);
    },
    onSuccess: () => {
      toast.success(t('admin:reviews.deletedToast'));
      setDeleteTarget(null);
      void invalidate();
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = adminReviewFormSchema.safeParse(manualForm);
    if (!parsed.success) {
      setManualError(t('errors:validation.required'));
      return;
    }
    setManualError('');
    createManualMutation.mutate(parsed.data);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
          {t('admin:reviews.title')}
        </h1>
        <button
          type="button"
          onClick={() => {
            setManualError('');
            setManualModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t('admin:reviews.addManual')}</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#E5E1D8] pb-3">
        {TABS.map((tab) => {
          const active = activeTab === tab.status;
          return (
            <button
              key={tab.status}
              type="button"
              onClick={() => setSearchParams({ status: tab.status })}
              className={cn(
                'px-4 py-2 text-sm font-medium border transition-colors cursor-pointer',
                active
                  ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                  : 'bg-white text-[#656058] border-[#E5E1D8] hover:text-[#1A1A1A]',
              )}
            >
              {t(tab.labelKey)}
            </button>
          );
        })}
      </div>

      <QueryState
        variant="admin"
        isLoading={reviewsQuery.isLoading}
        isError={reviewsQuery.isError}
        error={reviewsQuery.error}
        data={reviewsQuery.data}
        isEmpty={(items) => items.length === 0}
        onRetry={() => void reviewsQuery.refetch()}
        emptyTitle={t('admin:reviews.emptyTitle')}
      >
        {(items) => (
          <div className="space-y-3">
            {items.map((review) => (
              <article key={review.id} className="bg-white border border-[#E5E1D8] p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-bold text-[#1A1A1A]">{review.name}</h2>
                      <span className="px-2 py-0.5 text-[11px] bg-[#F7F6F3] border border-[#E5E1D8] text-[#656058]">
                        {review.source === ReviewSource.ADMIN
                          ? t('admin:reviews.sourceAdmin')
                          : t('admin:reviews.sourceGuest')}
                      </span>
                      <span className="px-2 py-0.5 text-[11px] uppercase bg-[#F7F6F3] border border-[#E5E1D8] text-[#656058]">
                        {review.lang}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={
                            i < review.rating
                              ? 'w-3.5 h-3.5 fill-[#C9A24B] text-[#C9A24B]'
                              : 'w-3.5 h-3.5 text-[#D8D3C8]'
                          }
                        />
                      ))}
                      {review.createdAt ? (
                        <span className="text-xs text-[#656058] ms-2 tabular-nums">
                          {formatDateShort(review.createdAt, i18n.language === 'en' ? 'en' : 'ar')}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {review.status !== ReviewStatus.APPROVED ? (
                      <button
                        type="button"
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({ review, nextStatus: ReviewStatus.APPROVED })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{t('admin:reviews.approve')}</span>
                      </button>
                    ) : null}
                    {review.status !== ReviewStatus.REJECTED ? (
                      <button
                        type="button"
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({ review, nextStatus: ReviewStatus.REJECTED })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E1D8] text-[#1A1A1A] hover:bg-[#F7F6F3] cursor-pointer"
                      >
                        <XIcon className="w-3.5 h-3.5" />
                        <span>{t('admin:reviews.reject')}</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(review)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-red-200 text-[#DC2626] hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('common:delete')}</span>
                    </button>
                  </div>
                </div>

                <p className="text-sm text-[#1A1A1A] leading-relaxed whitespace-pre-line">
                  {review.text}
                </p>
              </article>
            ))}
          </div>
        )}
      </QueryState>

      {manualModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleManualSubmit}
            className="w-full max-w-md bg-white border border-[#E5E1D8] p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#1A1A1A]">{t('admin:reviews.addManual')}</h2>
                <p className="text-xs text-[#656058] mt-1">{t('admin:reviews.manualSubtitle')}</p>
              </div>
              <button
                type="button"
                onClick={() => setManualModalOpen(false)}
                aria-label={t('common:close')}
                className="p-1 text-[#656058] hover:text-[#1A1A1A] cursor-pointer"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#1A1A1A]">
                {t('admin:reviews.nameLabel')}
              </label>
              <input
                type="text"
                maxLength={80}
                value={manualForm.name}
                onChange={(e) => setManualForm((prev) => ({ ...prev, name: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-[#1A1A1A]">
                  {t('admin:reviews.ratingLabel')}
                </label>
                <select
                  value={manualForm.rating}
                  onChange={(e) => setManualForm((prev) => ({ ...prev, rating: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-sm border border-[#E5E1D8] bg-white focus:outline-none focus:border-[#C9A24B]"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} ★
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-[#1A1A1A]">
                  {t('admin:reviews.langLabel')}
                </label>
                <select
                  value={manualForm.lang}
                  onChange={(e) =>
                    setManualForm((prev) => ({ ...prev, lang: e.target.value as SupportedLang }))
                  }
                  className="w-full px-3 py-2 text-sm border border-[#E5E1D8] bg-white focus:outline-none focus:border-[#C9A24B]"
                >
                  <option value="ar">{t('common:arabic')}</option>
                  <option value="en">{t('common:english')}</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#1A1A1A]">
                {t('admin:reviews.textLabel')}
              </label>
              <textarea
                rows={4}
                maxLength={1000}
                value={manualForm.text}
                onChange={(e) => setManualForm((prev) => ({ ...prev, text: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
              />
            </div>

            {manualError ? <p className="text-xs text-[#DC2626]">{manualError}</p> : null}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#ECEAE4]">
              <button
                type="button"
                onClick={() => setManualModalOpen(false)}
                className="px-4 py-2 text-sm border border-[#E5E1D8] hover:bg-[#F7F6F3] cursor-pointer"
              >
                {t('common:cancel')}
              </button>
              <button
                type="submit"
                disabled={createManualMutation.isPending}
                className="px-5 py-2 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] disabled:opacity-50 cursor-pointer"
              >
                {createManualMutation.isPending ? t('common:saving') : t('common:save')}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t('admin:reviews.deleteConfirmTitle')}
        message={t('admin:reviews.deleteConfirmMessage')}
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget);
        }}
      />
    </div>
  );
}
