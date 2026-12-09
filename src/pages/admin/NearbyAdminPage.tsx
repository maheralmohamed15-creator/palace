import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Eye, EyeOff, AlertTriangle, MapPin, X } from 'lucide-react';
import { useAuth } from '@/src/features/auth/AuthProvider';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import {
  createNearbyPlace,
  deleteNearbyPlace,
  listAdminNearby,
  reorderNearby,
  updateNearbyPlace,
} from '@/src/features/nearby/nearby.admin.repository';
import { nearbyFormSchema, type NearbyInput, type NearbyPlace } from '@/src/features/nearby/nearby.schema';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { SortableList } from '@/src/shared/components/SortableList';
import { QueryState } from '@/src/shared/components/QueryState';
import { ConfirmDialog } from '@/src/shared/components/ConfirmDialog';
import { LocalizedTextInput } from '@/src/shared/components/LocalizedTextInput';
import { isAppError } from '@/src/shared/errors/AppError';

interface NearbyEditorState extends NearbyInput {
  editingId: string | null;
}

export default function NearbyAdminPage() {
  const { t } = useTranslation(['admin', 'common', 'errors']);
  const { actor } = useAuth();
  const { settings } = useHotelSettings();
  const pick = useLocalized();
  const queryClient = useQueryClient();

  const [editor, setEditor] = useState<NearbyEditorState | null>(null);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<NearbyPlace | null>(null);

  const nearbyQuery = useQuery({
    queryKey: ['admin', 'nearby'],
    queryFn: listAdminNearby,
    staleTime: 0,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'nearby'] });
    await queryClient.invalidateQueries({ queryKey: ['nearby'] });
  };

  const saveMutation = useMutation({
    mutationFn: async (state: NearbyEditorState) => {
      if (!actor) throw new Error('Missing actor');
      const parsed = nearbyFormSchema.parse(state);
      if (state.editingId) {
        await updateNearbyPlace(state.editingId, parsed, actor);
      } else {
        await createNearbyPlace(parsed, actor);
      }
    },
    onSuccess: () => {
      toast.success(t('admin:nearby.savedToast'));
      setEditor(null);
      setFormError('');
      void invalidate();
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (next: NearbyPlace[]) => {
      if (!actor) return;
      await reorderNearby(
        next.map((n) => n.id),
        actor,
      );
    },
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: ['admin', 'nearby'] });
      const prev = queryClient.getQueryData<NearbyPlace[]>(['admin', 'nearby']);
      queryClient.setQueryData(['admin', 'nearby'], next);
      return { prev };
    },
    onSuccess: () => {
      void invalidate();
    },
    onError: (err, _v, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['admin', 'nearby'], ctx.prev);
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (item: NearbyPlace) => {
      if (!actor) return;
      await deleteNearbyPlace(item.id, item.name.ar || item.name.en, actor);
    },
    onSuccess: () => {
      toast.success(t('admin:nearby.deletedToast'));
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
      name: { ar: '', en: '' },
      description: { ar: '', en: '' },
      distance: { ar: '', en: '' },
      mapUrl: '',
      visible: true,
      order: nearbyQuery.data?.length ?? 0,
    });
  };

  const openEdit = (item: NearbyPlace) => {
    setFormError('');
    setEditor({
      editingId: item.id,
      name: item.name,
      description: item.description,
      distance: item.distance,
      mapUrl: item.mapUrl,
      visible: item.visible,
      order: item.order,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    const parsed = nearbyFormSchema.safeParse(editor);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setFormError(
        firstIssue?.message.includes(':') ? t(firstIssue.message) : t('errors:validation.required'),
      );
      return;
    }
    setFormError('');
    saveMutation.mutate(editor);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
          {t('admin:nearby.title')}
        </h1>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t('admin:nearby.addPlace')}</span>
        </button>
      </div>

      {!settings?.sections.nearby ? (
        <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-300 text-amber-900 text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{t('admin:nearby.sectionDisabledNotice')}</span>
        </div>
      ) : null}

      <QueryState
        variant="admin"
        isLoading={nearbyQuery.isLoading}
        isError={nearbyQuery.isError}
        error={nearbyQuery.error}
        data={nearbyQuery.data}
        isEmpty={(items) => items.length === 0}
        onRetry={() => void nearbyQuery.refetch()}
        emptyTitle={t('admin:nearby.emptyTitle')}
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
                    <h2 className="text-sm font-bold text-[#1A1A1A]">{pick(item.name)}</h2>
                    {pick(item.distance) ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-[#F7F2E2] text-[#8E6B1E] border border-[#E6D5A6]">
                        <MapPin className="w-3 h-3" />
                        {pick(item.distance)}
                      </span>
                    ) : null}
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
                  {pick(item.description) ? (
                    <p className="text-xs text-[#656058] line-clamp-1">{pick(item.description)}</p>
                  ) : null}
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
                {editor.editingId ? t('admin:nearby.editPlace') : t('admin:nearby.addPlace')}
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
              label={t('admin:nearby.nameLabel')}
              required
              maxLength={140}
              value={editor.name}
              onChange={(name) => setEditor((prev) => (prev ? { ...prev, name } : null))}
            />

            <LocalizedTextInput
              label={t('admin:nearby.descriptionLabel')}
              multiline
              rows={3}
              maxLength={800}
              value={editor.description}
              onChange={(description) => setEditor((prev) => (prev ? { ...prev, description } : null))}
            />

            <LocalizedTextInput
              label={t('admin:nearby.distanceLabel')}
              maxLength={80}
              value={editor.distance}
              placeholderAr="5 دقائق بالسيارة"
              placeholderEn="5 min drive"
              onChange={(distance) => setEditor((prev) => (prev ? { ...prev, distance } : null))}
            />

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#1A1A1A]">
                {t('admin:nearby.mapUrlLabel')}
              </label>
              <input
                type="url"
                dir="ltr"
                value={editor.mapUrl}
                onChange={(e) => setEditor((prev) => (prev ? { ...prev, mapUrl: e.target.value } : null))}
                placeholder="https://maps.app.goo.gl/..."
                className="w-full px-3 py-2 text-sm border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
              />
            </div>

            {formError ? <p className="text-xs text-[#DC2626]">{formError}</p> : null}

            <label className="inline-flex items-center gap-2 text-sm text-[#1A1A1A] cursor-pointer">
              <input
                type="checkbox"
                checked={editor.visible}
                onChange={(e) => setEditor((prev) => (prev ? { ...prev, visible: e.target.checked } : null))}
                className="w-4 h-4 accent-[#C9A24B]"
              />
              <span>{t('admin:nearby.visibleLabel')}</span>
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
        title={t('admin:nearby.deleteConfirmTitle')}
        message={t('admin:nearby.deleteConfirmMessage')}
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget);
        }}
      />
    </div>
  );
}
