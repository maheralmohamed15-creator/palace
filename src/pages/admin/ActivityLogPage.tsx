import { useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { EntityType, type SupportedLang } from '@/src/domain/enums';
import { listActivityLog } from '@/src/features/activity/activity.repository';
import { listStaffUsers } from '@/src/features/users/users.admin.repository';
import { QueryState } from '@/src/shared/components/QueryState';
import { formatDateTime } from '@/src/shared/lib/format';

export default function ActivityLogPage() {
  const { t, i18n } = useTranslation(['admin', 'common']);
  const [uidFilter, setUidFilter] = useState<string>('');
  const [entityFilter, setEntityFilter] = useState<EntityType | 'all'>('all');

  const usersQuery = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: listStaffUsers,
    staleTime: 60_000,
  });

  const activityQuery = useInfiniteQuery({
    queryKey: ['admin', 'activityLog', uidFilter, entityFilter],
    queryFn: ({ pageParam }) =>
      listActivityLog({
        uid: uidFilter || undefined,
        entity: entityFilter,
        cursor: pageParam ?? null,
      }),
    initialPageParam: null as Awaited<ReturnType<typeof listActivityLog>>['lastDoc'],
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.lastDoc : undefined),
    staleTime: 0,
  });

  const allItems = activityQuery.data?.pages.flatMap((p) => p.items) ?? [];
  const uiLang: SupportedLang = i18n.language === 'en' ? 'en' : 'ar';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
          {t('admin:activity.title')}
        </h1>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="activity-user-filter" className="text-xs font-medium text-[#656058]">
              {t('admin:activity.filterUser')}
            </label>
            <select
              id="activity-user-filter"
              value={uidFilter}
              onChange={(e) => setUidFilter(e.target.value)}
              className="px-3 py-1.5 text-sm bg-white border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
            >
              <option value="">{t('admin:activity.allUsers')}</option>
              {(usersQuery.data ?? []).map((u) => (
                <option key={u.uid} value={u.uid}>
                  {u.name || u.email}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="activity-entity-filter" className="text-xs font-medium text-[#656058]">
              {t('admin:activity.filterEntity')}
            </label>
            <select
              id="activity-entity-filter"
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value as EntityType | 'all')}
              className="px-3 py-1.5 text-sm bg-white border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
            >
              <option value="all">{t('admin:activity.allEntities')}</option>
              {Object.values(EntityType).map((entity) => (
                <option key={entity} value={entity}>
                  {t(`common:entityType.${entity}`)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <QueryState
        variant="admin"
        isLoading={activityQuery.isLoading}
        isError={activityQuery.isError}
        error={activityQuery.error}
        data={allItems}
        isEmpty={(items) => items.length === 0}
        onRetry={() => void activityQuery.refetch()}
        emptyTitle={t('admin:activity.emptyTitle')}
      >
        {(items) => (
          <div className="space-y-4">
            <div className="bg-white border border-[#E5E1D8] overflow-x-auto">
              <table className="w-full text-sm text-start border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E1D8] bg-[#F7F6F3] text-[#656058] text-xs">
                    <th className="py-3 px-4 text-start font-medium">{t('admin:activity.userColumn')}</th>
                    <th className="py-3 px-4 text-start font-medium">{t('admin:activity.actionColumn')}</th>
                    <th className="py-3 px-4 text-start font-medium">{t('admin:activity.entityColumn')}</th>
                    <th className="py-3 px-4 text-start font-medium">{t('admin:activity.summaryColumn')}</th>
                    <th className="py-3 px-4 text-start font-medium">{t('admin:activity.dateColumn')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEAE4]">
                  {items.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#FAF9F6]">
                      <td className="py-3 px-4 font-medium text-[#1A1A1A]">{entry.userName}</td>
                      <td className="py-3 px-4 text-xs">
                        <span className="px-2 py-0.5 bg-[#F7F6F3] border border-[#E5E1D8] text-[#1A1A1A]">
                          {t(`common:activityAction.${entry.action}`)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#656058]">
                        {t(`common:entityType.${entry.entity}`)}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#1A1A1A] font-mono">
                        {entry.summary || entry.entityId}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#656058] tabular-nums whitespace-nowrap">
                        {formatDateTime(entry.createdAt, uiLang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {activityQuery.hasNextPage ? (
              <div className="flex justify-center">
                <button
                  type="button"
                  disabled={activityQuery.isFetchingNextPage}
                  onClick={() => void activityQuery.fetchNextPage()}
                  className="px-5 py-2 text-sm font-medium border border-[#E5E1D8] bg-white hover:bg-[#F7F6F3] disabled:opacity-50 cursor-pointer"
                >
                  {activityQuery.isFetchingNextPage ? t('common:loading') : t('common:loadMore')}
                </button>
              </div>
            ) : null}
          </div>
        )}
      </QueryState>
    </div>
  );
}
