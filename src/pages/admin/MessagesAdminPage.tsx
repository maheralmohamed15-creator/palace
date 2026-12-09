import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Phone, MessageCircle, Check, CheckCheck, Trash2, Mail } from 'lucide-react';
import { MessageStatus } from '@/src/domain/enums';
import { useAuth, useCan } from '@/src/features/auth/AuthProvider';
import {
  deleteMessage,
  listAdminMessages,
  updateMessageStatus,
} from '@/src/features/messages/messages.admin.repository';
import { type GuestMessage } from '@/src/features/messages/messages.schema';
import { QueryState } from '@/src/shared/components/QueryState';
import { ConfirmDialog } from '@/src/shared/components/ConfirmDialog';
import { formatDateTime } from '@/src/shared/lib/format';
import { cn } from '@/src/shared/lib/cn';
import { isAppError } from '@/src/shared/errors/AppError';

type FilterTab = MessageStatus | 'all';

const TABS: { key: FilterTab; labelKey: string }[] = [
  { key: 'all', labelKey: 'admin:messages.tabAll' },
  { key: MessageStatus.NEW, labelKey: 'common:messageStatus.new' },
  { key: MessageStatus.READ, labelKey: 'common:messageStatus.read' },
  { key: MessageStatus.REPLIED, labelKey: 'common:messageStatus.replied' },
];

export default function MessagesAdminPage() {
  const { t, i18n } = useTranslation(['admin', 'common', 'errors']);
  const { actor } = useAuth();
  const canDelete = useCan('messages.delete');
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [deleteTarget, setDeleteTarget] = useState<GuestMessage | null>(null);

  const rawTab = searchParams.get('status');
  const activeTab: FilterTab =
    rawTab === MessageStatus.NEW || rawTab === MessageStatus.READ || rawTab === MessageStatus.REPLIED
      ? rawTab
      : 'all';

  const messagesQuery = useQuery({
    queryKey: ['admin', 'messages', activeTab],
    queryFn: () => listAdminMessages(activeTab),
    staleTime: 0,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'messages'] });
  };

  const statusMutation = useMutation({
    mutationFn: async ({ msg, next }: { msg: GuestMessage; next: MessageStatus }) => {
      if (!actor) return;
      await updateMessageStatus(msg.id, next, msg.name, actor);
    },
    onSuccess: () => {
      toast.success(t('admin:messages.updatedToast'));
      void invalidate();
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (msg: GuestMessage) => {
      if (!actor) return;
      await deleteMessage(msg.id, msg.name, actor);
    },
    onSuccess: () => {
      toast.success(t('admin:messages.deletedToast'));
      setDeleteTarget(null);
      void invalidate();
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const badgeStyle = (status: MessageStatus) => {
    if (status === MessageStatus.NEW) return 'bg-amber-50 text-amber-800 border-amber-300';
    if (status === MessageStatus.REPLIED) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    return 'bg-[#F3F2EE] text-[#656058] border-[#E5E1D8]';
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
        {t('admin:messages.title')}
      </h1>

      <div className="flex flex-wrap gap-2 border-b border-[#E5E1D8] pb-3">
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSearchParams(tab.key === 'all' ? {} : { status: tab.key })}
              className={cn(
                'px-4 py-2 text-sm font-medium border transition-colors cursor-pointer',
                active
                  ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                  : 'bg-white text-[#656058] border-[#E5E1D8] hover:text-[#1A1A1A]',
              )}
            >
              {t(tab.labelKey)}
            </button>
          );
        })}
      </div>

      <QueryState
        variant="admin"
        isLoading={messagesQuery.isLoading}
        isError={messagesQuery.isError}
        error={messagesQuery.error}
        data={messagesQuery.data}
        isEmpty={(items) => items.length === 0}
        onRetry={() => void messagesQuery.refetch()}
        emptyTitle={t('admin:messages.emptyTitle')}
        emptyDescription={t('admin:messages.emptyDescription')}
      >
        {(items) => (
          <div className="space-y-3">
            {items.map((msg) => {
              const phoneDigits = msg.phone.replace(/\D/g, '');
              return (
                <article key={msg.id} className="bg-white border border-[#E5E1D8] p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-bold text-[#1A1A1A]">{msg.name}</h2>
                        <span
                          className={cn(
                            'px-2 py-0.5 text-[11px] font-medium border',
                            badgeStyle(msg.status),
                          )}
                        >
                          {t(`common:messageStatus.${msg.status}`)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#656058]">
                        {msg.phone ? (
                          <span dir="ltr" className="tabular-nums">
                            {msg.phone}
                          </span>
                        ) : null}
                        {msg.email ? (
                          <a
                            href={`mailto:${msg.email}`}
                            dir="ltr"
                            className="inline-flex items-center gap-1 hover:text-[#1A1A1A]"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>{msg.email}</span>
                          </a>
                        ) : null}
                        {msg.createdAt ? (
                          <span className="tabular-nums">
                            {formatDateTime(
                              msg.createdAt,
                              i18n.language === 'en' ? 'en' : 'ar',
                            )}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {msg.status === MessageStatus.NEW ? (
                        <button
                          type="button"
                          disabled={statusMutation.isPending}
                          onClick={() => statusMutation.mutate({ msg, next: MessageStatus.READ })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E1D8] hover:bg-[#F7F6F3] cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{t('admin:messages.markRead')}</span>
                        </button>
                      ) : null}
                      {msg.status !== MessageStatus.REPLIED ? (
                        <button
                          type="button"
                          disabled={statusMutation.isPending}
                          onClick={() => statusMutation.mutate({ msg, next: MessageStatus.REPLIED })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>{t('admin:messages.markReplied')}</span>
                        </button>
                      ) : null}
                      {canDelete ? (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(msg)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-red-200 text-[#DC2626] hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{t('common:delete')}</span>
                        </button>
                      ) : null}
                    </div>
                  </div>

                  <p className="text-sm text-[#1A1A1A] leading-relaxed whitespace-pre-line bg-[#F7F6F3] p-4 border border-[#ECEAE4]">
                    {msg.message}
                  </p>

                  {phoneDigits ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`tel:${msg.phone}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E1D8] text-[#1A1A1A] hover:bg-[#F7F6F3]"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#9B7727]" />
                        <span>{t('admin:messages.callSender')}</span>
                      </a>
                      <a
                        href={`https://wa.me/${phoneDigits}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E1D8] text-[#1A1A1A] hover:bg-[#F7F6F3]"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{t('admin:messages.whatsappSender')}</span>
                      </a>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </QueryState>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t('admin:messages.deleteConfirmTitle')}
        message={t('admin:messages.deleteConfirmMessage')}
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget);
        }}
      />
    </div>
  );
}
