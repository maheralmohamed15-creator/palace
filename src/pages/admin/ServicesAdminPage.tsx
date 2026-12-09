import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Eye, EyeOff, X } from 'lucide-react';
import { useAuth } from '@/src/features/auth/AuthProvider';
import {
  createService,
  deleteService,
  listAdminServices,
  reorderServices,
  updateService,
} from '@/src/features/services/services.admin.repository';
import { serviceFormSchema, type HotelService, type ServiceInput } from '@/src/features/services/services.schema';
import { ALLOWED_SERVICE_ICONS, getServiceIcon, type ServiceIconKey } from '@/src/shared/lib/serviceIcons';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { SortableList } from '@/src/shared/components/SortableList';
import { QueryState } from '@/src/shared/components/QueryState';
import { ConfirmDialog } from '@/src/shared/components/ConfirmDialog';
import { LocalizedTextInput } from '@/src/shared/components/LocalizedTextInput';
import { cn } from '@/src/shared/lib/cn';
import { isAppError } from '@/src/shared/errors/AppError';

interface ServiceEditorState extends ServiceInput {
  editingId: string | null;
}

export default function ServicesAdminPage() {
  const { t } = useTranslation(['admin', 'common', 'errors']);
  const { actor } = useAuth();
  const pick = useLocalized();
  const queryClient = useQueryClient();

  const [editor, setEditor] = useState<ServiceEditorState | null>(null);
  const [nameError, setNameError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<HotelService | null>(null);

  const servicesQuery = useQuery({
    queryKey: ['admin', 'services'],
    queryFn: listAdminServices,
    staleTime: 0,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'services'] });
    await queryClient.invalidateQueries({ queryKey: ['services'] });
  };

  const saveMutation = useMutation({
    mutationFn: async (state: ServiceEditorState) => {
      if (!actor) throw new Error('Missing actor');
      const parsed = serviceFormSchema.parse(state);
      if (state.editingId) {
        await updateService(state.editingId, parsed, actor);
      } else {
        await createService(parsed, actor);
      }
    },
    onSuccess: () => {
      toast.success(t('admin:services.savedToast'));
      setEditor(null);
      setNameError('');
      void invalidate();
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (next: HotelService[]) => {
      if (!actor) return;
      await reorderServices(
        next.map((s) => s.id),
        actor,
      );
    },
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: ['admin', 'services'] });
      const prev = queryClient.getQueryData<HotelService[]>(['admin', 'services']);
      queryClient.setQueryData(['admin', 'services'], next);
      return { prev };
    },
    onSuccess: () => {
      void invalidate();
    },
    onError: (err, _v, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['admin', 'services'], ctx.prev);
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (svc: HotelService) => {
      if (!actor) return;
      await deleteService(svc.id, svc.name.ar || svc.name.en, actor);
    },
    onSuccess: () => {
      toast.success(t('admin:services.deletedToast'));
      setDeleteTarget(null);
      void invalidate();
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const openCreate = () => {
    setNameError('');
    setEditor({
      editingId: null,
      name: { ar: '', en: '' },
      description: { ar: '', en: '' },
      icon: 'concierge',
      visible: true,
      order: servicesQuery.data?.length ?? 0,
    });
  };

  const openEdit = (svc: HotelService) => {
    setNameError('');
    setEditor({
      editingId: svc.id,
      name: svc.name,
      description: svc.description,
      icon: svc.icon,
      visible: svc.visible,
      order: svc.order,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    const parsed = serviceFormSchema.safeParse(editor);
    if (!parsed.success) {
      setNameError(t('errors:validation.required'));
      return;
    }
    setNameError('');
    saveMutation.mutate(editor);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
          {t('admin:services.title')}
        </h1>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t('admin:services.addService')}</span>
        </button>
      </div>

      <QueryState
        variant="admin"
        isLoading={servicesQuery.isLoading}
        isError={servicesQuery.isError}
        error={servicesQuery.error}
        data={servicesQuery.data}
        isEmpty={(items) => items.length === 0}
        onRetry={() => void servicesQuery.refetch()}
        emptyTitle={t('admin:services.emptyTitle')}
        emptyDescription={t('admin:services.emptyDescription')}
        emptyAction={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('admin:services.addService')}</span>
          </button>
        }
      >
        {(items) => (
          <SortableList
            items={items}
            disabled={reorderMutation.isPending}
            onReorder={(next) => reorderMutation.mutate(next)}
            renderItem={(svc) => {
              const Icon = getServiceIcon(svc.icon);
              return (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 flex items-center justify-center bg-[#F7F2E2] text-[#9B7727] border border-[#E6D5A6] shrink-0">
                      <Icon className="w-5 h-5" strokeWidth={1.6} />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-bold text-[#1A1A1A]">{pick(svc.name)}</h2>
                        <span
                          className={
                            svc.visible
                              ? 'inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-[#F3F2EE] text-[#656058] border border-[#E5E1D8]'
                          }
                        >
                          {svc.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          {svc.visible ? t('common:visible') : t('common:hidden')}
                        </span>
                      </div>
                      {pick(svc.description) ? (
                        <p className="text-xs text-[#656058] line-clamp-1">{pick(svc.description)}</p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(svc)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E1D8] hover:bg-[#F7F6F3] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{t('common:edit')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(svc)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-red-200 text-[#DC2626] hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('common:delete')}</span>
                    </button>
                  </div>
                </div>
              );
            }}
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
                {editor.editingId ? t('admin:services.editService') : t('admin:services.addService')}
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
              label={t('admin:services.nameLabel')}
              required
              maxLength={120}
              value={editor.name}
              error={nameError}
              onChange={(name) => setEditor((prev) => (prev ? { ...prev, name } : null))}
            />

            <LocalizedTextInput
              label={t('admin:services.descriptionLabel')}
              multiline
              rows={3}
              maxLength={600}
              value={editor.description}
              onChange={(description) => setEditor((prev) => (prev ? { ...prev, description } : null))}
            />

            <div className="space-y-2">
              <label className="block text-sm font-medium text-[#1A1A1A]">
                {t('admin:services.iconLabel')}
              </label>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                {ALLOWED_SERVICE_ICONS.map((iconKey: ServiceIconKey) => {
                  const Icon = getServiceIcon(iconKey);
                  const active = editor.icon === iconKey;
                  return (
                    <button
                      key={iconKey}
                      type="button"
                      title={iconKey}
                      onClick={() => setEditor((prev) => (prev ? { ...prev, icon: iconKey } : null))}
                      className={cn(
                        'p-2.5 flex items-center justify-center border transition-colors cursor-pointer',
                        active
                          ? 'border-[#C9A24B] bg-[#F7F2E2] text-[#8E6B1E]'
                          : 'border-[#E5E1D8] bg-white text-[#656058] hover:text-[#1A1A1A]',
                      )}
                    >
                      <Icon className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-[#1A1A1A] cursor-pointer">
              <input
                type="checkbox"
                checked={editor.visible}
                onChange={(e) => setEditor((prev) => (prev ? { ...prev, visible: e.target.checked } : null))}
                className="w-4 h-4 accent-[#C9A24B]"
              />
              <span>{t('admin:services.visibleLabel')}</span>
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
        title={t('admin:services.deleteConfirmTitle')}
        message={t('admin:services.deleteConfirmMessage')}
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget);
        }}
      />
    </div>
  );
}
