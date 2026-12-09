import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import { listPublicRooms } from '@/src/features/rooms/rooms.public.repository';
import { RoomCard } from '@/src/features/rooms/components/RoomCard';
import { QueryState } from '@/src/shared/components/QueryState';
import { SeoHead } from '@/src/shared/components/SeoHead';
import { EditorialReveal, PageHeroBanner } from '@/src/shared/components/EditorialMotion';
import { useLang } from '@/src/shared/hooks/useLang';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { formatNumberLatin } from '@/src/shared/lib/format';

export default function RoomsPage() {
  const { t } = useTranslation(['common', 'site']);
  const lang = useLang();
  const localize = useLocalized();
  const { settings } = useHotelSettings();
  const hotelName = localize(settings?.name) || t('common:appNameFallback');

  const roomsQuery = useQuery({
    queryKey: ['rooms', 'public'],
    queryFn: listPublicRooms,
  });

  const totalCount = roomsQuery.data?.length ?? 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <SeoHead
        title={`${t('site:rooms.title')} | ${hotelName}`}
        description={t('site:rooms.subtitle')}
        lang={lang}
        pathWithoutLang="rooms"
        ogImage={settings?.heroImage?.url}
      />

      <PageHeroBanner
        indexLabel="01"
        title={t('site:rooms.title')}
        subtitle={t('site:rooms.subtitle')}
        aside={
          totalCount > 0 ? (
            <div className="inline-flex items-baseline gap-3 border-t border-white/10 pt-4 lg:border-t-0 lg:pt-0">
              <span className="font-display text-4xl font-bold text-[#C9A24B] tabular-nums">
                {formatNumberLatin(totalCount)}
              </span>
              <span className="text-xs text-[#A8A39A]">{t('site:nav.rooms')}</span>
            </div>
          ) : null
        }
      />

      <QueryState
        isLoading={roomsQuery.isLoading}
        isError={roomsQuery.isError}
        error={roomsQuery.error}
        data={roomsQuery.data}
        isEmpty={(rooms) => rooms.length === 0}
        onRetry={() => void roomsQuery.refetch()}
        emptyTitle={t('site:rooms.emptyTitle')}
        emptyDescription={t('site:rooms.emptyDescription')}
      >
        {(rooms) => {
          const [leadRoom, ...restRooms] = rooms;
          return (
            <div className="space-y-8">
              {leadRoom ? (
                <EditorialReveal>
                  <RoomCard room={leadRoom} variant="featured" index={0} />
                </EditorialReveal>
              ) : null}

              {restRooms.length > 0 ? (
                <div
                  className={
                    restRooms.length === 1
                      ? 'grid grid-cols-1 max-w-2xl gap-6'
                      : restRooms.length === 2
                        ? 'grid grid-cols-1 md:grid-cols-2 gap-6'
                        : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                  }
                >
                  {restRooms.map((room, idx) => (
                    <EditorialReveal key={room.id} delay={Math.min((idx % 3) * 0.08, 0.24)}>
                      <RoomCard room={room} index={idx + 1} />
                    </EditorialReveal>
                  ))}
                </div>
              ) : null}
            </div>
          );
        }}
      </QueryState>
    </div>
  );
}
