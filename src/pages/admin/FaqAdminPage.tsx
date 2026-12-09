import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Eye, EyeOff, AlertTriangle, X } from 'lucide-react';
import { useAuth } from '@/src/features/auth/AuthProvider';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import {
  createFaq,
  deleteFaq,
  listAdminFaq,
  reorderFaq,
  updateFaq,
} from '@/src/features/faq/faq.admin.repository';
import { faqFormSchema, type FaqInput, type FaqItem } from '@/src/features/faq/faq.schema';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { SortableList } from '@/src/shared/components/SortableList';
import { QueryState } from '@/src/shared/components/QueryState';
import { ConfirmDialog } from '@/src/shared/components/ConfirmDialog';
import { LocalizedTextInput } from '@/src/shared/components/LocalizedTextInput';
import { isAppError } from '@/src/shared/errors/AppError';

interface FaqEditorState extends FaqInput {
  editingId: string | null;
}

export default function FaqAdminPage() {
  const { t } = useTranslation(['admin', 'common', 'errors']);
  const { actor } = useAuth();
  const { settings } = useHotelSettings();
  const pick = useLocalized();
  const queryClient = useQueryClient();

  const [editor, setEditor] = useState<FaqEditorState | null>(null);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<FaqItem | null>(null);

  const faqQuery = useQuery({
    queryKey: ['admin', 'faq'],
    queryFn: listAdminFaq,
    staleTime: 0,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'faq'] });
    await queryClient.invalidateQueries({ queryKey: ['faq'] });
  };

  const saveMutation = useMutation({
    mutationFn: async (state: FaqEditorState) => {
      if (!actor) throw new Error('Missing actor');
      const parsed = faqFormSchema.parse(state);
      if (state.editingId) {
        await updateFaq(state.editingId, parsed, actor);
      } else {
        await createFaq(parsed, actor);
      }
    },
    onSuccess: () => {
      toast.success(t('admin:faq.savedToast'));
      setEditor(null);
      setFormError('');
      void invalidate();
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (next: FaqItem[]) => {
      if (!actor) return;
      await reorderFaq(
        next.map((f) => f.id),
        actor,
      );
    },
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: ['admin', 'faq'] });
      const prev = queryClient.getQueryData<FaqItem[]>(['admin', 'faq']);
      queryClient.setQueryData(['admin', 'faq'], next);
      return { prev };
    },
    onSuccess: () => {
      void invalidate();
    },
    onError: (err, _v, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['admin', 'faq'], ctx.prev);
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (item: FaqItem) => {
      if (!actor) return;
      await deleteFaq(item.id, item.q.ar || item.q.en, actor);
    },
    onSuccess: () => {
      toast.success(t('admin:faq.deletedToast'));
      setDeleteTarget(null);
      void invalidate();
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const openCreate = () => {
    setFormError('');
    setEditor({
      editingId: null,
      q: { ar: '', en: '' },
      a: { ar: '', en: '' },
      visible: true,
      order: faqQuery.data?.length ?? 0,
    });
  };

  const openEdit = (item: FaqItem) => {
    setFormError('');
    setEditor({
      editingId: item.id,
      q: item.q,
      a: item.a,
      visible: item.visible,
      order: item.order,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    const parsed = faqFormSchema.safeParse(editor);
    if (!parsed.success) {
      setFormError(t('errors:validation.required'));
      return;
    }
    setFormError('');
    saveMutation.mutate(editor);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
          {t('admin:faq.title')}
        </h1>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t('admin:faq.addFaq')}</span>
        </button>
      </div>

      {!settings?.sections.faq ? (
        <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-300 text-amber-900 text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{t('admin:faq.sectionDisabledNotice')}</span>
        </div>
      ) : null}

      <QueryState
        variant="admin"
        isLoading={faqQuery.isLoading}
        isError={faqQuery.isError}
        error={faqQuery.error}
        data={faqQuery.data}
        isEmpty={(items) => items.length === 0}
        onRetry={() => void faqQuery.refetch()}
        emptyTitle={t('admin:faq.emptyTitle')}
      >
        {(items) => (
          <SortableList
            items={items}
            disabled={reorderMutation.isPending}
            onReorder={(next) => reorderMutation.mutate(next)}
            renderItem={(item) => (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-[#1A1A1A]">{pick(item.q)}</h2>
                    <span
                      className={
                        item.visible
                          ? 'inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-[#F3F2EE] text-[#656058] border border-[#E5E1D8]'
                      }
                    >
                      {item.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      {item.visible ? t('common:visible') : t('common:hidden')}
                    </span>
                  </div>
                  <p className="text-xs text-[#656058] line-clamp-2">{pick(item.a)}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E1D8] hover:bg-[#F7F6F3] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{t('common:edit')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-red-200 text-[#DC2626] hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t('common:delete')}</span>
                  </button>
                </div>
              </div>
            )}
          />
        )}
      </QueryState>

      {editor ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg bg-white border border-[#E5E1D8] p-6 space-y-5 my-8"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-bold text-[#1A1A1A]">
                {editor.editingId ? t('admin:faq.editFaq') : t('admin:faq.addFaq')}
              </h2>
              <button
                type="button"
                onClick={() => setEditor(null)}
                aria-label={t('common:close')}
                className="p-1 text-[#656058] hover:text-[#1A1A1A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <LocalizedTextInput
              label={t('admin:faq.questionLabel')}
              required
              maxLength={300}
              value={editor.q}
              onChange={(q) => setEditor((prev) => (prev ? { ...prev, q } : null))}
            />

            <LocalizedTextInput
              label={t('admin:faq.answerLabel')}
              required
              multiline
              rows={4}
              maxLength={2000}
              value={editor.a}
              onChange={(a) => setEditor((prev) => (prev ? { ...prev, a } : null))}
            />

            {formError ? <p className="text-xs text-[#DC2626]">{formError}</p> : null}

            <label className="inline-flex items-center gap-2 text-sm text-[#1A1A1A] cursor-pointer">
              <input
                type="checkbox"
                checked={editor.visible}
                onChange={(e) => setEditor((prev) => (prev ? { ...prev, visible: e.target.checked } : null))}
                className="w-4 h-4 accent-[#C9A24B]"
              />
              <span>{t('admin:faq.visibleLabel')}</span>
            </label>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#ECEAE4]">
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="px-4 py-2 text-sm border border-[#E5E1D8] hover:bg-[#F7F6F3] cursor-pointer"
              >
                {t('common:cancel')}
              </button>
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="px-5 py-2 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] disabled:opacity-50 cursor-pointer"
              >
                {saveMutation.isPending ? t('common:saving') : t('common:save')}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t('admin:faq.deleteConfirmTitle')}
        message={t('admin:faq.deleteConfirmMessage')}
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget);
        }}
      />
    </div>
  );
}
