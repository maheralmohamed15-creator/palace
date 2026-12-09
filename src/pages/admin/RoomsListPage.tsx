import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Star, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/src/features/auth/AuthProvider';
import {
  deleteRoom,
  listAdminRooms,
  reorderRooms,
  toggleRoomFeatured,
} from '@/src/features/rooms/rooms.admin.repository';
import { getRoomCoverImage, type Room } from '@/src/features/rooms/rooms.schema';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { useLang } from '@/src/shared/hooks/useLang';
import { HotelImage } from '@/src/shared/components/HotelImage';
import { deleteImageFromImageKit } from '@/src/features/media/media.service';
import { SortableList } from '@/src/shared/components/SortableList';
import { QueryState } from '@/src/shared/components/QueryState';
import { ConfirmDialog } from '@/src/shared/components/ConfirmDialog';
import { formatUsdPrice } from '@/src/shared/lib/format';
import { isAppError } from '@/src/shared/errors/AppError';

export default function RoomsListPage() {
  const { t } = useTranslation(['admin', 'common', 'errors']);
  const { actor } = useAuth();
  const lang = useLang();
  const pick = useLocalized();
  const queryClient = useQueryClient();
  const [deleteTarget, setDeleteTarget] = useState<Room | null>(null);
  const [togglingRoomId, setTogglingRoomId] = useState<string | null>(null);

  const roomsQuery = useQuery({
    queryKey: ['admin', 'rooms'],
    queryFn: listAdminRooms,
    staleTime: 0,
  });

  const invalidateRooms = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'rooms'] });
    await queryClient.invalidateQueries({ queryKey: ['rooms'] });
  };

  const toggleFeaturedMutation = useMutation({
    mutationFn: async ({ room, nextFeatured }: { room: Room; nextFeatured: boolean }) => {
      if (!actor) return;
      await toggleRoomFeatured(room.id, nextFeatured, room.slug, actor);
    },
    onMutate: async ({ room, nextFeatured }) => {
      setTogglingRoomId(room.id);
      await queryClient.cancelQueries({ queryKey: ['admin', 'rooms'] });
      const prev = queryClient.getQueryData<Room[]>(['admin', 'rooms']);
      queryClient.setQueryData<Room[]>(['admin', 'rooms'], (current) =>
        current?.map((item) => (item.id === room.id ? { ...item, featured: nextFeatured } : item)),
      );
      return { prev };
    },
    onSuccess: (_data, { nextFeatured }) => {
      toast.success(
        nextFeatured ? t('admin:rooms.featuredToast') : t('admin:rooms.unfeaturedToast'),
      );
      void invalidateRooms();
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['admin', 'rooms'], ctx.prev);
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
    onSettled: () => {
      setTogglingRoomId(null);
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (next: Room[]) => {
      if (!actor) return;
      await reorderRooms(
        next.map((r) => r.id),
        actor,
      );
    },
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: ['admin', 'rooms'] });
      const prev = queryClient.getQueryData<Room[]>(['admin', 'rooms']);
      queryClient.setQueryData(['admin', 'rooms'], next);
      return { prev };
    },
    onSuccess: () => {
      toast.success(t('admin:rooms.reorderedToast'));
      void invalidateRooms();
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['admin', 'rooms'], ctx.prev);
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (room: Room) => {
      if (!actor) return;
      await deleteRoom(room.id, room.slug, actor);
      if (room.images.length > 0) {
        await Promise.allSettled(
          room.images.map((img) => deleteImageFromImageKit(img.publicId)),
        );
      }
    },
    onSuccess: () => {
      toast.success(t('admin:rooms.deletedToast'));
      setDeleteTarget(null);
      void invalidateRooms();
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
          {t('admin:rooms.title')}
        </h1>
        <Link
          to="/admin/rooms/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{t('admin:rooms.addRoom')}</span>
        </Link>
      </div>

      <QueryState
        variant="admin"
        isLoading={roomsQuery.isLoading}
        isError={roomsQuery.isError}
        error={roomsQuery.error}
        data={roomsQuery.data}
        isEmpty={(rooms) => rooms.length === 0}
        onRetry={() => void roomsQuery.refetch()}
        emptyTitle={t('admin:rooms.emptyTitle')}
        emptyDescription={t('admin:rooms.emptyDescription')}
        emptyAction={
          <Link
            to="/admin/rooms/new"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864]"
          >
            <Plus className="w-4 h-4" />
            <span>{t('admin:rooms.addRoom')}</span>
          </Link>
        }
      >
        {(rooms) => (
          <SortableList
            items={rooms}
            disabled={reorderMutation.isPending}
            onReorder={(next) => reorderMutation.mutate(next)}
            renderItem={(room) => {
              const cover = getRoomCoverImage(room);
              const title = pick(room.name) || room.slug;
              return (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-20 h-14 bg-[#F7F6F3] border border-[#E5E1D8] shrink-0 overflow-hidden">
                      {cover ? (
                        <HotelImage
                          image={cover}
                          alt={title}
                          defaultWidth={240}
                          sizes="80px"
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-bold text-[#1A1A1A] truncate">{title}</h2>
                        {room.featured ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-[#F7F2E2] text-[#8E6B1E] border border-[#E6D5A6]">
                            <Star className="w-3 h-3 fill-current" />
                            {t('common:featured')}
                          </span>
                        ) : null}
                        <span
                          className={
                            room.visible
                              ? 'inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-[#F3F2EE] text-[#656058] border border-[#E5E1D8]'
                          }
                        >
                          {room.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          {room.visible ? t('common:visible') : t('common:hidden')}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#656058]">
                        <span dir="ltr" className="font-mono">
                          /{room.slug}
                        </span>
                        <span className="tabular-nums font-medium text-[#1A1A1A]">
                          {room.hidePrice
                            ? t('common:priceOnInquiry')
                            : `${formatUsdPrice(room.priceUsd, lang)} / ${t('common:perNight')}`}
                        </span>
                        <span className="tabular-nums">
                          {room.areaM2} {t('common:sqm')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={togglingRoomId === room.id || toggleFeaturedMutation.isPending}
                      aria-pressed={room.featured}
                      aria-label={
                        room.featured
                          ? t('admin:rooms.unfeatureFromHome')
                          : t('admin:rooms.featureOnHome')
                      }
                      title={
                        room.featured
                          ? t('admin:rooms.unfeatureFromHome')
                          : t('admin:rooms.featureOnHome')
                      }
                      onClick={() =>
                        toggleFeaturedMutation.mutate({
                          room,
                          nextFeatured: !room.featured,
                        })
                      }
                      className={
                        room.featured
                          ? 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#F7F2E2] text-[#8E6B1E] border border-[#E6D5A6] hover:bg-[#EFE5C6] transition-colors disabled:opacity-50 cursor-pointer'
                          : 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E1D8] text-[#656058] hover:text-[#8E6B1E] hover:border-[#E6D5A6] hover:bg-[#F7F2E2]/50 transition-colors disabled:opacity-50 cursor-pointer'
                      }
                    >
                      <Star
                        className={
                          room.featured ? 'w-3.5 h-3.5 fill-[#C9A24B] text-[#C9A24B]' : 'w-3.5 h-3.5'
                        }
                      />
                      <span>
                        {room.featured ? t('common:featured') : t('admin:rooms.featureOnHome')}
                      </span>
                    </button>
                    <Link
                      to={`/admin/rooms/${room.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E1D8] text-[#1A1A1A] hover:bg-[#F7F6F3] transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{t('common:edit')}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(room)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-red-200 text-[#DC2626] hover:bg-red-50 transition-colors cursor-pointer"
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t('admin:rooms.deleteConfirmTitle')}
        message={t('admin:rooms.deleteConfirmMessage')}
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget);
        }}
      />
    </div>
  );
}
