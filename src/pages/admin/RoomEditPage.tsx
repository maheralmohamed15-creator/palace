import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/src/features/auth/AuthProvider';
import {
  createRoom,
  getAdminRoomById,
  listAdminRooms,
  updateRoom,
} from '@/src/features/rooms/rooms.admin.repository';
import { roomFormSchema, type RoomInput } from '@/src/features/rooms/rooms.schema';
import { MAX_ROOM_AMENITIES, MAX_ROOM_IMAGES } from '@/src/app/config/constants';
import { IMAGEKIT_FOLDERS } from '@/src/app/config/imagekit';
import { LocalizedTextInput } from '@/src/shared/components/LocalizedTextInput';
import { ImageUploader } from '@/src/shared/components/ImageUploader';
import { QueryState } from '@/src/shared/components/QueryState';
import { slugify } from '@/src/shared/lib/slugify';
import { isAppError } from '@/src/shared/errors/AppError';

const EMPTY_ROOM: RoomInput = {
  slug: '',
  name: { ar: '', en: '' },
  description: { ar: '', en: '' },
  priceUsd: 0,
  hidePrice: false,
  adults: 2,
  children: 0,
  areaM2: 35,
  beds: { ar: '', en: '' },
  amenities: [],
  images: [],
  cover: '',
  featured: false,
  visible: true,
  order: 0,
};

export default function RoomEditPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { t } = useTranslation(['admin', 'common', 'errors']);
  const { actor } = useAuth();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<RoomInput>(EMPTY_ROOM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const roomQuery = useQuery({
    queryKey: ['admin', 'rooms', id],
    queryFn: () => getAdminRoomById(id!),
    enabled: isEdit,
    staleTime: 0,
  });

  const existingRoomsQuery = useQuery({
    queryKey: ['admin', 'rooms'],
    queryFn: listAdminRooms,
    enabled: !isEdit,
    staleTime: 0,
  });

  useEffect(() => {
    if (isEdit && roomQuery.data) {
      const r = roomQuery.data;
      setForm({
        slug: r.slug,
        name: r.name,
        description: r.description,
        priceUsd: r.priceUsd,
        hidePrice: r.hidePrice,
        adults: r.adults,
        children: r.children,
        areaM2: r.areaM2,
        beds: r.beds,
        amenities: r.amenities,
        images: r.images,
        cover: r.cover,
        featured: r.featured,
        visible: r.visible,
        order: r.order,
      });
    }
  }, [isEdit, roomQuery.data]);

  useEffect(() => {
    if (!isEdit && existingRoomsQuery.data) {
      setForm((prev) => ({ ...prev, order: existingRoomsQuery.data.length }));
    }
  }, [isEdit, existingRoomsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async (parsed: RoomInput) => {
      if (!actor) throw new Error('Missing actor');
      if (isEdit && id) {
        await updateRoom(id, parsed, actor);
      } else {
        await createRoom(parsed, actor);
      }
    },
    onSuccess: async () => {
      toast.success(t('admin:rooms.savedToast'));
      await queryClient.invalidateQueries({ queryKey: ['admin', 'rooms'] });
      await queryClient.invalidateQueries({ queryKey: ['rooms'] });
      navigate('/admin/rooms');
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: RoomInput = {
      ...form,
      slug: isEdit ? form.slug : slugify(form.slug),
      amenities: form.amenities.filter((a) => a.ar.trim() || a.en.trim()),
    };

    const result = roomFormSchema.safeParse(cleaned);
    if (!result.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] ? String(issue.path[0]) : 'form';
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message.includes(':')
            ? t(issue.message)
            : t('errors:validation.required');
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    saveMutation.mutate(result.data);
  };

  const renderForm = () => (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white border border-[#E5E1D8] p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <LocalizedTextInput
          label={t('admin:rooms.nameLabel')}
          required
          maxLength={140}
          value={form.name}
          error={fieldErrors.name}
          onChange={(next) => {
            setForm((prev) => ({
              ...prev,
              name: next,
              slug: !isEdit && !slugTouched && next.en ? slugify(next.en) : prev.slug,
            }));
          }}
        />

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-[#1A1A1A]">
            {t('admin:rooms.slugLabel')} <span className="text-[#DC2626]">*</span>
          </label>
          <input
            type="text"
            dir="ltr"
            value={form.slug}
            disabled={isEdit}
            onChange={(e) => {
              setSlugTouched(true);
              setForm((prev) => ({ ...prev, slug: e.target.value }));
            }}
            placeholder="royal-suite"
            className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#E5E1D8] text-[#1A1A1A] disabled:bg-[#F7F6F3] disabled:text-[#656058] focus:outline-none focus:border-[#C9A24B]"
          />
          <p className="text-xs text-[#656058]">{t('admin:rooms.slugHint')}</p>
          {fieldErrors.slug ? <p className="text-xs text-[#DC2626]">{fieldErrors.slug}</p> : null}
        </div>
      </div>

      <LocalizedTextInput
        label={t('admin:rooms.descriptionLabel')}
        multiline
        rows={5}
        maxLength={4000}
        value={form.description}
        error={fieldErrors.description}
        onChange={(next) => setForm((prev) => ({ ...prev, description: next }))}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-[#1A1A1A]">
            {t('admin:rooms.priceUsdLabel')}
          </label>
          <input
            type="number"
            dir="ltr"
            min={0}
            step="1"
            value={form.priceUsd}
            onChange={(e) => setForm((prev) => ({ ...prev, priceUsd: Number(e.target.value) }))}
            className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
          />
          {fieldErrors.priceUsd ? <p className="text-xs text-[#DC2626]">{fieldErrors.priceUsd}</p> : null}
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-[#1A1A1A]">
            {t('admin:rooms.adultsLabel')}
          </label>
          <input
            type="number"
            dir="ltr"
            min={1}
            max={20}
            value={form.adults}
            onChange={(e) => setForm((prev) => ({ ...prev, adults: Number(e.target.value) }))}
            className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
          />
          {fieldErrors.adults ? <p className="text-xs text-[#DC2626]">{fieldErrors.adults}</p> : null}
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-[#1A1A1A]">
            {t('admin:rooms.childrenLabel')}
          </label>
          <input
            type="number"
            dir="ltr"
            min={0}
            max={20}
            value={form.children}
            onChange={(e) => setForm((prev) => ({ ...prev, children: Number(e.target.value) }))}
            className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-[#1A1A1A]">
            {t('admin:rooms.areaM2Label')}
          </label>
          <input
            type="number"
            dir="ltr"
            min={1}
            max={5000}
            value={form.areaM2}
            onChange={(e) => setForm((prev) => ({ ...prev, areaM2: Number(e.target.value) }))}
            className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
          />
          {fieldErrors.areaM2 ? <p className="text-xs text-[#DC2626]">{fieldErrors.areaM2}</p> : null}
        </div>
      </div>

      <LocalizedTextInput
        label={t('admin:rooms.bedsLabel')}
        maxLength={140}
        value={form.beds}
        placeholderAr="سرير كينغ فاخر"
        placeholderEn="1 King Bed"
        onChange={(next) => setForm((prev) => ({ ...prev, beds: next }))}
      />

      <div className="space-y-3 pt-2 border-t border-[#ECEAE4]">
        <div className="flex items-center justify-between gap-2">
          <label className="text-sm font-medium text-[#1A1A1A]">
            {t('admin:rooms.amenitiesLabel')}
          </label>
          <button
            type="button"
            disabled={form.amenities.length >= MAX_ROOM_AMENITIES}
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                amenities: [...prev.amenities, { ar: '', en: '' }],
              }))
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E1D8] hover:bg-[#F7F6F3] disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('admin:rooms.addAmenity')}</span>
          </button>
        </div>

        {form.amenities.length > 0 ? (
          <div className="space-y-2.5">
            {form.amenities.map((amenity, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-center">
                <input
                  type="text"
                  dir="rtl"
                  maxLength={100}
                  value={amenity.ar}
                  placeholder="العربية"
                  onChange={(e) => {
                    const next = [...form.amenities];
                    next[idx] = { ...next[idx], ar: e.target.value };
                    setForm((prev) => ({ ...prev, amenities: next }));
                  }}
                  className="px-3 py-2 text-sm bg-white border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
                />
                <input
                  type="text"
                  dir="ltr"
                  maxLength={100}
                  value={amenity.en}
                  placeholder="English"
                  onChange={(e) => {
                    const next = [...form.amenities];
                    next[idx] = { ...next[idx], en: e.target.value };
                    setForm((prev) => ({ ...prev, amenities: next }));
                  }}
                  className="px-3 py-2 text-sm bg-white border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      amenities: prev.amenities.filter((_, i) => i !== idx),
                    }))
                  }
                  aria-label={t('common:delete')}
                  className="p-2 text-[#656058] hover:text-[#DC2626] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <div className="pt-2 border-t border-[#ECEAE4]">
        <ImageUploader
          label={t('admin:rooms.imagesLabel')}
          folder={IMAGEKIT_FOLDERS.ROOMS}
          multiple
          maxImages={MAX_ROOM_IMAGES}
          images={form.images}
          coverPublicId={form.cover}
          onChangeImages={(nextImages) => setForm((prev) => ({ ...prev, images: nextImages }))}
          onChangeCover={(publicId) => setForm((prev) => ({ ...prev, cover: publicId }))}
        />
      </div>

      <div className="flex flex-wrap gap-6 pt-3 border-t border-[#ECEAE4]">
        <label className="inline-flex items-center gap-2 text-sm text-[#1A1A1A] cursor-pointer">
          <input
            type="checkbox"
            checked={form.hidePrice}
            onChange={(e) => setForm((prev) => ({ ...prev, hidePrice: e.target.checked }))}
            className="w-4 h-4 accent-[#C9A24B]"
          />
          <span>{t('admin:rooms.hidePriceLabel')}</span>
        </label>

        <label className="inline-flex items-center gap-2 text-sm text-[#1A1A1A] cursor-pointer">
          <input
            type="checkbox"
            checked={form.featured}
            onChange={(e) => setForm((prev) => ({ ...prev, featured: e.target.checked }))}
            className="w-4 h-4 accent-[#C9A24B]"
          />
          <span>{t('admin:rooms.featuredLabel')}</span>
        </label>

        <label className="inline-flex items-center gap-2 text-sm text-[#1A1A1A] cursor-pointer">
          <input
            type="checkbox"
            checked={form.visible}
            onChange={(e) => setForm((prev) => ({ ...prev, visible: e.target.checked }))}
            className="w-4 h-4 accent-[#C9A24B]"
          />
          <span>{t('admin:rooms.visibleLabel')}</span>
        </label>
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#ECEAE4]">
        <Link
          to="/admin/rooms"
          className="px-4 py-2 text-sm font-medium border border-[#E5E1D8] text-[#1A1A1A] hover:bg-[#F7F6F3]"
        >
          {t('common:cancel')}
        </Link>
        <button
          type="submit"
          disabled={saveMutation.isPending}
          className="px-6 py-2 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-colors disabled:opacity-50 cursor-pointer"
        >
          {saveMutation.isPending ? t('common:saving') : t('common:save')}
        </button>
      </div>
    </form>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/admin/rooms"
          className="p-2 border border-[#E5E1D8] bg-white text-[#1A1A1A] hover:bg-[#F7F6F3]"
          aria-label={t('common:back')}
        >
          <ArrowRight className="w-4 h-4 ltr:rotate-180" />
        </Link>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
          {isEdit ? t('admin:rooms.editRoom') : t('admin:rooms.newRoom')}
        </h1>
      </div>

      {isEdit ? (
        <QueryState
          variant="admin"
          isLoading={roomQuery.isLoading}
          isError={roomQuery.isError}
          error={roomQuery.error}
          data={roomQuery.data}
          isEmpty={(d) => d === null}
          onRetry={() => void roomQuery.refetch()}
          emptyTitle={t('errors:notFound')}
        >
          {() => renderForm()}
        </QueryState>
      ) : (
        renderForm()
      )}
    </div>
  );
}
