import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  Upload,
  Camera,
  ImagePlus,
  X,
  Star,
  RefreshCw,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  FolderOpen,
  Replace,
} from 'lucide-react';
import {
  IMAGEKIT_CONFIG,
  IMAGEKIT_FOLDERS,
  type ImageKitFolder,
} from '@/src/app/config/imagekit';
import { type MediaImage } from '@/src/domain/localized';
import {
  deleteImageFromImageKit,
  fetchImageKitStatus,
  runWithConcurrencyLimit,
  uploadImageToImageKit,
  validateImageFile,
} from '@/src/features/media/media.service';
import { isAppError } from '@/src/shared/errors/AppError';
import { sanitizeUrl } from '@/src/shared/lib/sanitizeUrl';
import { HotelImage } from './HotelImage';

interface PendingItem {
  localId: string;
  file: File;
  previewUrl: string;
  progress: number;
  status: 'preview' | 'uploading' | 'error';
  errorKey?: string;
}

interface ImageUploaderProps {
  label: string;
  folder?: ImageKitFolder;
  multiple?: boolean;
  maxImages?: number;
  images: MediaImage[];
  coverPublicId?: string;
  onChangeImages: (next: MediaImage[]) => void;
  onChangeCover?: (publicId: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ImageUploader({
  label,
  folder = IMAGEKIT_FOLDERS.GENERAL,
  multiple = false,
  maxImages = 30,
  images,
  coverPublicId,
  onChangeImages,
  onChangeCover,
}: ImageUploaderProps) {
  const { t } = useTranslation(['admin', 'common', 'errors']);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const pendingRef = useRef<PendingItem[]>([]);

  const [pending, setPending] = useState<PendingItem[]>([]);
  const [serverReady, setServerReady] = useState<boolean | null>(null);
  const [manualUrl, setManualUrl] = useState('');
  const [urlError, setUrlError] = useState('');
  const [removingIdx, setRemovingIdx] = useState<number | null>(null);

  pendingRef.current = pending;

  useEffect(() => {
    let active = true;
    void fetchImageKitStatus().then((status) => {
      if (active) setServerReady(status.configured);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      pendingRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, []);

  const isUploadConfigured = serverReady === null ? IMAGEKIT_CONFIG.isClientConfigured : serverReady;

  const stageFilesForPreview = (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (!files.length) return;

    const remainingSlots = multiple
      ? Math.max(0, maxImages - images.length - pending.filter((p) => p.status !== 'error').length)
      : 1;
    const selected = files.slice(0, remainingSlots || (multiple ? 0 : 1));
    if (!selected.length) return;

    const staged: PendingItem[] = selected.map((file) => {
      const localId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const previewUrl = URL.createObjectURL(file);
      try {
        validateImageFile(file);
        return {
          localId,
          file,
          previewUrl,
          progress: 0,
          status: 'preview',
        };
      } catch (err) {
        return {
          localId,
          file,
          previewUrl,
          progress: 0,
          status: 'error',
          errorKey: isAppError(err) ? err.messageKey : 'errors:uploadFailed',
        };
      }
    });

    if (!multiple) {
      // Replace any previous unuploaded preview on single-image inputs
      setPending((prev) => {
        prev.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        return staged;
      });
    } else {
      setPending((prev) => [...prev, ...staged]);
    }
  };

  const removePendingItem = (localId: string) => {
    setPending((prev) => {
      const target = prev.find((p) => p.localId === localId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.localId !== localId);
    });
  };

  const uploadStagedItems = async (targetIds?: string[]) => {
    const candidates = pending.filter(
      (item) =>
        (item.status === 'preview' || (targetIds && item.status === 'error')) &&
        (!targetIds || targetIds.includes(item.localId)),
    );
    if (!candidates.length) return;

    const candidateSet = new Set(candidates.map((c) => c.localId));
    setPending((prev) =>
      prev.map((item) =>
        candidateSet.has(item.localId)
          ? { ...item, status: 'uploading', progress: 5, errorKey: undefined }
          : item,
      ),
    );

    const uploadedBatch: MediaImage[] = [];

    await runWithConcurrencyLimit(candidates, async (task) => {
      try {
        const result = await uploadImageToImageKit({
          file: task.file,
          folder,
          onProgress: (percent) => {
            setPending((prev) =>
              prev.map((p) => (p.localId === task.localId ? { ...p, progress: percent } : p)),
            );
          },
        });
        uploadedBatch.push(result);
        setPending((prev) => {
          const found = prev.find((p) => p.localId === task.localId);
          if (found) URL.revokeObjectURL(found.previewUrl);
          return prev.filter((p) => p.localId !== task.localId);
        });
      } catch (err) {
        const errorKey = isAppError(err) ? err.messageKey : 'errors:uploadFailed';
        setPending((prev) =>
          prev.map((p) =>
            p.localId === task.localId ? { ...p, status: 'error', progress: 0, errorKey } : p,
          ),
        );
        toast.error(t(errorKey));
      }
    });

    if (uploadedBatch.length > 0) {
      if (!multiple && images[0]) {
        // Safely delete previous ImageKit file on replacement
        void deleteImageFromImageKit(images[0].publicId);
      }
      const nextImages = multiple ? [...images, ...uploadedBatch] : [uploadedBatch[0]];
      onChangeImages(nextImages);
      if (onChangeCover && (!coverPublicId || !multiple) && nextImages[0]) {
        onChangeCover(nextImages[0].publicId);
      }
      toast.success(t('admin:uploader.uploadSuccess'));
    }
  };

  const handleAddManualUrl = () => {
    const clean = sanitizeUrl(manualUrl);
    if (!clean) {
      setUrlError(t('errors:validation.invalidUrl'));
      return;
    }
    setUrlError('');
    const newImg: MediaImage = {
      url: clean,
      publicId: `external/${Date.now().toString(36)}`,
    };
    if (!multiple && images[0]) {
      void deleteImageFromImageKit(images[0].publicId);
    }
    const nextImages = multiple ? [...images, newImg] : [newImg];
    onChangeImages(nextImages);
    if (onChangeCover && !coverPublicId) {
      onChangeCover(newImg.publicId);
    }
    setManualUrl('');
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onChangeImages(copy);
  };

  const removeImage = async (idx: number) => {
    const removed = images[idx];
    if (!removed) return;
    setRemovingIdx(idx);
    try {
      await deleteImageFromImageKit(removed.publicId);
      const next = images.filter((_, i) => i !== idx);
      onChangeImages(next);
      if (onChangeCover && coverPublicId === removed.publicId) {
        onChangeCover(next[0]?.publicId ?? '');
      }
      toast.success(t('admin:uploader.deleteSuccess'));
    } finally {
      setRemovingIdx(null);
    }
  };

  const readyToUploadCount = pending.filter((p) => p.status === 'preview').length;
  const isUploadingAny = pending.some((p) => p.status === 'uploading');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-sm font-medium text-[#1A1A1A]">{label}</label>
        <span
          dir="ltr"
          className="inline-flex items-center gap-1 text-[11px] font-mono text-[#656058] bg-[#F7F6F3] border border-[#E5E1D8] px-2 py-0.5"
        >
          <FolderOpen className="w-3 h-3 text-[#9B7727]" />
          {folder}
        </span>
      </div>

      {!isUploadConfigured ? (
        <div className="border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-1.5">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{t('admin:uploader.notConfiguredTitle')}</span>
          </div>
          <p className="leading-relaxed">{t('admin:uploader.notConfiguredBody')}</p>
        </div>
      ) : (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            stageFilesForPreview(e.dataTransfer.files);
          }}
          className="border border-dashed border-[#C9A24B] bg-[#F7F6F3] p-5 space-y-4 text-center"
        >
          <div className="space-y-1">
            <Upload className="w-6 h-6 mx-auto text-[#9B7727]" />
            <p className="text-sm font-medium text-[#1A1A1A]">{t('admin:uploader.dropOrClick')}</p>
            <p className="text-xs text-[#656058]">{t('admin:uploader.constraints')}</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium bg-[#1A1A1A] text-white hover:bg-[#333333] transition-colors cursor-pointer"
            >
              <ImagePlus className="w-4 h-4 text-[#C9A24B]" />
              <span>{t('admin:uploader.chooseFromGallery')}</span>
            </button>

            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium border border-[#C9A24B] bg-white text-[#1A1A1A] hover:bg-[#F7F2E2] transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4 text-[#9B7727]" />
              <span>{t('admin:uploader.captureFromCamera')}</span>
            </button>
          </div>

          {/* Phone gallery / desktop file picker */}
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple={multiple}
            className="hidden"
            onChange={(e) => {
              if (e.target.files) {
                stageFilesForPreview(e.target.files);
                e.target.value = '';
              }
            }}
          />

          {/* Mobile camera direct capture */}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              if (e.target.files) {
                stageFilesForPreview(e.target.files);
                e.target.value = '';
              }
            }}
          />
        </div>
      )}

      {/* Pre-upload preview & progress queue */}
      {pending.length > 0 ? (
        <div className="border border-[#C9A24B]/60 bg-[#FDFBF6] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#1A1A1A]">
              {t('admin:uploader.previewHeading')} ({pending.length})
            </p>
            {readyToUploadCount > 0 ? (
              <button
                type="button"
                disabled={isUploadingAny}
                onClick={() => void uploadStagedItems()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {isUploadingAny ? t('admin:uploader.uploading') : t('admin:uploader.uploadNow')}
                </span>
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {pending.map((item) => (
              <div
                key={item.localId}
                className="flex items-center gap-3 border border-[#E5E1D8] bg-white p-2.5 text-xs"
              >
                <div className="w-16 h-14 bg-[#F7F6F3] shrink-0 overflow-hidden border border-[#E5E1D8]">
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-medium text-[#1A1A1A] truncate">{item.file.name}</p>
                  <p className="text-[11px] text-[#656058] tabular-nums">
                    {formatBytes(item.file.size)}
                  </p>

                  {item.status === 'uploading' ? (
                    <div className="space-y-1">
                      <div className="h-1.5 w-full bg-[#ECEAE4] overflow-hidden">
                        <div
                          className="h-full bg-[#C9A24B] transition-all"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                      <span className="text-[11px] tabular-nums text-[#656058]">
                        {item.progress}%
                      </span>
                    </div>
                  ) : null}

                  {item.status === 'error' ? (
                    <p className="text-[11px] text-[#DC2626]">
                      {t(item.errorKey ?? 'errors:uploadFailed')}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  {item.status === 'error' ? (
                    <button
                      type="button"
                      onClick={() => void uploadStagedItems([item.localId])}
                      className="inline-flex items-center gap-1 px-2 py-1 border border-[#E5E1D8] hover:bg-[#F7F6F3] cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{t('admin:uploader.retry')}</span>
                    </button>
                  ) : null}
                  {item.status !== 'uploading' ? (
                    <button
                      type="button"
                      onClick={() => removePendingItem(item.localId)}
                      aria-label={t('admin:uploader.remove')}
                      className="p-1 text-[#656058] hover:text-[#DC2626] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Direct HTTPS URL fallback */}
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="url"
          dir="ltr"
          value={manualUrl}
          onChange={(e) => {
            setManualUrl(e.target.value);
            if (urlError) setUrlError('');
          }}
          placeholder={t('admin:uploader.manualUrlPlaceholder')}
          className="flex-1 px-3 py-2 text-sm bg-white border border-[#E5E1D8] text-[#1A1A1A] focus:outline-none focus:border-[#C9A24B]"
        />
        <button
          type="button"
          onClick={handleAddManualUrl}
          className="px-4 py-2 text-xs font-medium border border-[#E5E1D8] bg-white hover:bg-[#F7F6F3] text-[#1A1A1A] transition-colors cursor-pointer whitespace-nowrap"
        >
          {t('admin:uploader.addByUrl')}
        </button>
      </div>
      {urlError ? <p className="text-xs text-[#DC2626]">{urlError}</p> : null}

      {/* Uploaded Images Grid */}
      {images.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {images.map((img, idx) => {
            const isCover = Boolean(onChangeCover && coverPublicId === img.publicId);
            const isRemoving = removingIdx === idx;
            return (
              <div
                key={`${img.publicId}-${idx}`}
                className="border border-[#E5E1D8] bg-white overflow-hidden"
              >
                <div className="relative aspect-[4/3] bg-[#F7F6F3]">
                  <HotelImage
                    image={img}
                    alt={label}
                    defaultWidth={400}
                    sizes="25vw"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    disabled={isRemoving}
                    onClick={() => void removeImage(idx)}
                    aria-label={t('admin:uploader.remove')}
                    className="absolute top-1.5 end-1.5 p-1 bg-black/70 text-white hover:bg-[#DC2626] disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="p-2 flex items-center justify-between gap-1 text-xs">
                  {onChangeCover ? (
                    <button
                      type="button"
                      onClick={() => onChangeCover(img.publicId)}
                      className={
                        isCover
                          ? 'inline-flex items-center gap-1 text-[#9B7727] font-semibold cursor-pointer'
                          : 'inline-flex items-center gap-1 text-[#656058] hover:text-[#1A1A1A] cursor-pointer'
                      }
                    >
                      <Star
                        className={
                          isCover ? 'w-3.5 h-3.5 fill-[#C9A24B] text-[#C9A24B]' : 'w-3.5 h-3.5'
                        }
                      />
                      <span className="truncate">
                        {isCover ? t('admin:rooms.isCover') : t('admin:rooms.setAsCover')}
                      </span>
                    </button>
                  ) : !multiple && isUploadConfigured ? (
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-[#9B7727] hover:text-[#1A1A1A] font-medium cursor-pointer"
                    >
                      <Replace className="w-3.5 h-3.5" />
                      <span>{t('admin:uploader.replaceImage')}</span>
                    </button>
                  ) : (
                    <span className="text-[#656058] tabular-nums">#{idx + 1}</span>
                  )}

                  {multiple && images.length > 1 ? (
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveImage(idx, -1)}
                        aria-label={t('common:moveUp')}
                        className="p-0.5 text-[#656058] hover:text-[#1A1A1A] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => moveImage(idx, 1)}
                        aria-label={t('common:moveDown')}
                        className="p-0.5 text-[#656058] hover:text-[#1A1A1A] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
