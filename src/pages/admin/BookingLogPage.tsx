import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { type SupportedLang } from '@/src/domain/enums';
import { listBookingClicks } from '@/src/features/booking/booking.admin.repository';
import { listAdminRooms } from '@/src/features/rooms/rooms.admin.repository';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { QueryState } from '@/src/shared/components/QueryState';
import { formatDateTime } from '@/src/shared/lib/format';

export default function BookingLogPage() {
  const { t, i18n } = useTranslation(['admin', 'common']);
  const pick = useLocalized();
  const [roomFilter, setRoomFilter] = useState<string>('all');

  const roomsQuery = useQuery({
    queryKey: ['admin', 'rooms'],
    queryFn: listAdminRooms,
    staleTime: 60_000,
  });

  const clicksQuery = useQuery({
    queryKey: ['admin', 'bookingClicks', roomFilter],
    queryFn: () => listBookingClicks(roomFilter),
    staleTime: 0,
  });

  const uiLang: SupportedLang = i18n.language === 'en' ? 'en' : 'ar';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
          {t('admin:bookingLog.title')}
        </h1>

        <div className="flex items-center gap-2">
          <label htmlFor="booking-room-filter" className="text-xs font-medium text-[#656058]">
            {t('admin:bookingLog.filterRoom')}
          </label>
          <select
            id="booking-room-filter"
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-[#E5E1D8] text-[#1A1A1A] focus:outline-none focus:border-[#C9A24B]"
          >
            <option value="all">{t('admin:bookingLog.allRooms')}</option>
            <option value="__general__">{t('admin:bookingLog.generalInquiry')}</option>
            {(roomsQuery.data ?? []).map((room) => (
              <option key={room.id} value={room.id}>
                {pick(room.name) || room.slug}
              </option>
            ))}
          </select>
        </div>
      </div>

      <QueryState
        variant="admin"
        isLoading={clicksQuery.isLoading}
        isError={clicksQuery.isError}
        error={clicksQuery.error}
        data={clicksQuery.data}
        isEmpty={(items) => items.length === 0}
        onRetry={() => void clicksQuery.refetch()}
        emptyTitle={t('admin:bookingLog.emptyTitle')}
        emptyDescription={t('admin:bookingLog.emptyDescription')}
      >
        {(items) => (
          <div className="bg-white border border-[#E5E1D8] overflow-x-auto">
            <table className="w-full text-sm text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E5E1D8] bg-[#F7F6F3] text-[#656058] text-xs">
                  <th className="py-3 px-4 text-start font-medium">{t('admin:bookingLog.roomColumn')}</th>
                  <th className="py-3 px-4 text-start font-medium">{t('admin:bookingLog.langColumn')}</th>
                  <th className="py-3 px-4 text-start font-medium">{t('admin:bookingLog.dateColumn')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE4]">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 px-4 font-medium text-[#1A1A1A]">
                      {item.roomName || t('admin:bookingLog.generalInquiry')}
                    </td>
                    <td className="py-3 px-4 uppercase text-xs text-[#656058]">{item.lang}</td>
                    <td className="py-3 px-4 text-xs text-[#656058] tabular-nums">
                      {formatDateTime(item.createdAt, uiLang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </QueryState>
    </div>
  );
}
