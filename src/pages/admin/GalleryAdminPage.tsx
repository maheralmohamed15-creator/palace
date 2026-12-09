import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Eye, EyeOff, X } from 'lucide-react';
import { useAuth } from '@/src/features/auth/AuthProvider';
import {
  createGalleryItem,
  deleteGalleryItem,
  listAdminGallery,
  reorderGallery,
  updateGalleryItem,
} from '@/src/features/gallery/gallery.admin.repository';
import { galleryFormSchema, type GalleryItem } from '@/src/features/gallery/gallery.schema';
import { type LocalizedText, type MediaImage } from '@/src/domain/localized';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { HotelImage } from '@/src/shared/components/HotelImage';
import { SortableList } from '@/src/shared/components/SortableList';
import { QueryState } from '@/src/shared/components/QueryState';
import { ConfirmDialog } from '@/src/shared/components/ConfirmDialog';
import { LocalizedTextInput } from '@/src/shared/components/LocalizedTextInput';
import { ImageUploader } from '@/src/shared/components/ImageUploader';
import { IMAGEKIT_FOLDERS, type ImageKitFolder } from '@/src/app/config/imagekit';
import { deleteImageFromImageKit } from '@/src/features/media/media.service';
import { isAppError } from '@/src/shared/errors/AppError';

interface GalleryEditorState {
  editingId: string | null;
  image: MediaImage | null;
  folder: ImageKitFolder;
  caption: LocalizedText;
  category: LocalizedText;
  visible: boolean;
  order: number;
}

export default function GalleryAdminPage() {
  const { t } = useTranslation(['admin', 'common', 'errors']);
  const { actor } = useAuth();
  const pick = useLocalized();
  const queryClient = useQueryClient();

  const [editor, setEditor] = useState<GalleryEditorState | null>(null);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<GalleryItem | null>(null);

  const galleryQuery = useQuery({
    queryKey: ['admin', 'gallery'],
    queryFn: listAdminGallery,
    staleTime: 0,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'gallery'] });
    await queryClient.invalidateQueries({ queryKey: ['gallery'] });
  };

  const saveMutation = useMutation({
    mutationFn: async (state: GalleryEditorState) => {
      if (!actor || !state.image) throw new Error('Invalid state');
      const parsed = galleryFormSchema.parse({
        image: state.image,
        caption: state.caption.ar.trim() || state.caption.en.trim() ? state.caption : null,
        category: state.category.ar.trim() || state.category.en.trim() ? state.category : null,
        visible: state.visible,
        order: state.order,
      });
      if (state.editingId) {
        await updateGalleryItem(state.editingId, parsed, actor);
      } else {
        await createGalleryItem(parsed, actor);
      }
    },
    onSuccess: () => {
      toast.success(t('admin:gallery.savedToast'));
      setEditor(null);
      setFormError('');
      void invalidate();
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (next: GalleryItem[]) => {
      if (!actor) return;
      await reorderGallery(
        next.map((i) => i.id),
        actor,
      );
    },
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: ['admin', 'gallery'] });
      const prev = queryClient.getQueryData<GalleryItem[]>(['admin', 'gallery']);
      queryClient.setQueryData(['admin', 'gallery'], next);
      return { prev };
    },
    onSuccess: () => {
      void invalidate();
    },
    onError: (err, _v, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['admin', 'gallery'], ctx.prev);
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (item: GalleryItem) => {
      if (!actor) return;
      await deleteGalleryItem(item.id, item.image.publicId, actor);
      await deleteImageFromImageKit(item.image.publicId).catch(() => undefined);
    },
    onSuccess: () => {
      toast.success(t('admin:gallery.deletedToast'));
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
      image: null,
      folder: IMAGEKIT_FOLDERS.GALLERY,
      caption: { ar: '', en: '' },
      category: { ar: '', en: '' },
      visible: true,
      order: galleryQuery.data?.length ?? 0,
    });
  };

  const openEdit = (item: GalleryItem) => {
    setFormError('');
    setEditor({
      editingId: item.id,
      image: item.image,
      folder: item.image.url.includes('/facilities/')
        ? IMAGEKIT_FOLDERS.FACILITIES
        : IMAGEKIT_FOLDERS.GALLERY,
      caption: item.caption ?? { ar: '', en: '' },
      category: item.category ?? { ar: '', en: '' },
      visible: item.visible,
      order: item.order,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    if (!editor.image) {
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
          {t('admin:gallery.title')}
        </h1>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t('admin:gallery.addPhoto')}</span>
        </button>
      </div>

      <QueryState
        variant="admin"
        isLoading={galleryQuery.isLoading}
        isError={galleryQuery.isError}
        error={galleryQuery.error}
        data={galleryQuery.data}
        isEmpty={(items) => items.length === 0}
        onRetry={() => void galleryQuery.refetch()}
        emptyTitle={t('admin:gallery.emptyTitle')}
        emptyDescription={t('admin:gallery.emptyDescription')}
        emptyAction={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('admin:gallery.addPhoto')}</span>
          </button>
        }
      >
        {(items) => (
          <SortableList
            items={items}
            disabled={reorderMutation.isPending}
            onReorder={(next) => reorderMutation.mutate(next)}
            renderItem={(item) => {
              const captionText = pick(item.caption);
              const categoryText = pick(item.category);
              return (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-20 h-14 bg-[#F7F6F3] border border-[#E5E1D8] shrink-0 overflow-hidden">
                      <HotelImage
                        image={item.image}
                        alt={captionText || item.image.publicId}
                        defaultWidth={240}
                        sizes="80px"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-[#1A1A1A] truncate">
                          {captionText || item.image.publicId}
                        </span>
                        {categoryText ? (
                          <span className="px-2 py-0.5 text-[11px] bg-[#F7F2E2] text-[#8E6B1E] border border-[#E6D5A6]">
                            {categoryText}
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
                    </div>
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
            onSubmit={handleSave}
            className="w-full max-w-lg bg-white border border-[#E5E1D8] p-6 space-y-5 my-8"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-bold text-[#1A1A1A]">
                {editor.editingId ? t('admin:gallery.editPhoto') : t('admin:gallery.addPhoto')}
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

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#1A1A1A]">
                {t('admin:gallery.folderLabel')}
              </label>
              <select
                value={editor.folder}
                onChange={(e) =>
                  setEditor((prev) =>
                    prev ? { ...prev, folder: e.target.value as ImageKitFolder } : null,
                  )
                }
                className="w-full px-3 py-2 text-sm bg-white border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
              >
                <option value={IMAGEKIT_FOLDERS.GALLERY}>
                  {t('admin:gallery.folderGallery')} (hotel-palace/gallery)
                </option>
                <option value={IMAGEKIT_FOLDERS.FACILITIES}>
                  {t('admin:gallery.folderFacilities')} (hotel-palace/facilities)
                </option>
              </select>
            </div>

            <ImageUploader
              label={t('admin:gallery.imageLabel')}
              folder={editor.folder}
              multiple={false}
              images={editor.image ? [editor.image] : []}
              onChangeImages={(imgs) => setEditor((prev) => (prev ? { ...prev, image: imgs[0] ?? null } : null))}
            />
            {formError ? <p className="text-xs text-[#DC2626]">{formError}</p> : null}

            <LocalizedTextInput
              label={t('admin:gallery.captionLabel')}
              maxLength={200}
              value={editor.caption}
              onChange={(caption) => setEditor((prev) => (prev ? { ...prev, caption } : null))}
            />

            <LocalizedTextInput
              label={t('admin:gallery.categoryLabel')}
              maxLength={80}
              value={editor.category}
              placeholderAr="مثال: الغرف، اللوبي، المرافق"
              placeholderEn="e.g., Rooms, Lobby, Facilities"
              onChange={(category) => setEditor((prev) => (prev ? { ...prev, category } : null))}
            />

            <label className="inline-flex items-center gap-2 text-sm text-[#1A1A1A] cursor-pointer">
              <input
                type="checkbox"
                checked={editor.visible}
                onChange={(e) => setEditor((prev) => (prev ? { ...prev, visible: e.target.checked } : null))}
                className="w-4 h-4 accent-[#C9A24B]"
              />
              <span>{t('admin:gallery.visibleLabel')}</span>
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
        title={t('admin:gallery.deleteConfirmTitle')}
        message={t('admin:gallery.deleteConfirmMessage')}
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget);
        }}
      />
    </div>
  );
}
