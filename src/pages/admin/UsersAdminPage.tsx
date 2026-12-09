import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { UserPlus, KeyRound, AlertTriangle, RefreshCw } from 'lucide-react';
import { Role } from '@/src/domain/enums';
import { useAuth } from '@/src/features/auth/AuthProvider';
import {
  createStaffUser,
  listStaffUsers,
  saveStaffProfileDoc,
  sendStaffPasswordReset,
  updateStaffUser,
} from '@/src/features/users/users.admin.repository';
import { createUserFormSchema, type CreateUserInput, type StaffUser } from '@/src/features/users/users.schema';
import { QueryState } from '@/src/shared/components/QueryState';
import { isAppError } from '@/src/shared/errors/AppError';

interface OrphanedProvision {
  uid: string;
  email: string;
  name: string;
  role: Role;
}

export default function UsersAdminPage() {
  const { t } = useTranslation(['admin', 'common', 'errors']);
  const { actor } = useAuth();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<CreateUserInput>({
    name: '',
    email: '',
    password: '',
    role: Role.RECEPTION,
  });
  const [formError, setFormError] = useState('');
  const [orphaned, setOrphaned] = useState<OrphanedProvision | null>(null);

  const usersQuery = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: listStaffUsers,
    staleTime: 0,
  });

  const createMutation = useMutation({
    mutationFn: async (input: CreateUserInput) => {
      if (!actor) throw new Error('Missing actor');
      return createStaffUser(input, actor);
    },
    onSuccess: (res, variables) => {
      if (res.profileSaved) {
        toast.success(t('admin:users.createdToast'));
        setForm({ name: '', email: '', password: '', role: Role.RECEPTION });
        setOrphaned(null);
        void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      } else {
        setOrphaned({
          uid: res.uid,
          email: variables.email,
          name: variables.name,
          role: variables.role,
        });
        toast.error(t(res.profileError?.messageKey ?? 'errors:unexpected'));
      }
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const retryOrphanMutation = useMutation({
    mutationFn: async (target: OrphanedProvision) => {
      if (!actor) throw new Error('Missing actor');
      await saveStaffProfileDoc(target.uid, target, actor);
    },
    onSuccess: () => {
      toast.success(t('admin:users.createdToast'));
      setOrphaned(null);
      setForm({ name: '', email: '', password: '', role: Role.RECEPTION });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ user, role, active }: { user: StaffUser; role: Role; active: boolean }) => {
      if (!actor) throw new Error('Missing actor');
      await updateStaffUser(
        user.uid,
        { name: user.name, email: user.email, role, active },
        actor,
      );
    },
    onSuccess: () => {
      toast.success(t('admin:users.updatedToast'));
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: (email: string) => sendStaffPasswordReset(email),
    onSuccess: (_data, email) => {
      toast.success(t('admin:users.resetSentToast', { email }));
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = createUserFormSchema.safeParse(form);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      setFormError(first?.message.includes(':') ? t(first.message) : t('errors:validation.required'));
      return;
    }
    setFormError('');
    createMutation.mutate(parsed.data);
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
        {t('admin:users.title')}
      </h1>

      {/* Orphan Auth recovery notice (Architecture R5) */}
      {orphaned ? (
        <div className="bg-amber-50 border border-amber-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 text-sm text-amber-900">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">{t('admin:users.orphanRetryTitle')}</p>
              <p className="text-xs mt-1" dir="ltr">
                {orphaned.email} (UID: {orphaned.uid})
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={retryOrphanMutation.isPending}
            onClick={() => retryOrphanMutation.mutate(orphaned)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-amber-900 text-white hover:bg-amber-950 shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t('admin:users.orphanRetryButton')}</span>
          </button>
        </div>
      ) : null}

      {/* Create Staff Form */}
      <form onSubmit={handleCreate} className="bg-white border border-[#E5E1D8] p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-bold text-[#1A1A1A]">
          <UserPlus className="w-5 h-5 text-[#9B7727]" />
          <h2>{t('admin:users.addUser')}</h2>
        </div>

        <p className="text-xs text-[#656058]">{t('admin:users.authMethodHint')}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1">
            <label className="block text-xs font-medium text-[#1A1A1A]">
              {t('admin:users.nameLabel')}
            </label>
            <input
              type="text"
              maxLength={100}
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-[#1A1A1A]">
              {t('admin:users.emailLabel')}
            </label>
            <input
              type="email"
              dir="ltr"
              maxLength={120}
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-[#1A1A1A]">
              {t('admin:users.passwordLabel')}
            </label>
            <input
              type="password"
              dir="ltr"
              minLength={8}
              value={form.password}
              onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-[#1A1A1A]">
              {t('admin:users.roleLabel')}
            </label>
            <select
              value={form.role}
              onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value as Role }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
            >
              <option value={Role.ADMIN}>{t('common:roles.admin')}</option>
              <option value={Role.EDITOR}>{t('common:roles.editor')}</option>
              <option value={Role.RECEPTION}>{t('common:roles.reception')}</option>
            </select>
          </div>
        </div>

        {formError ? <p className="text-xs text-[#DC2626]">{formError}</p> : null}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="px-5 py-2 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] disabled:opacity-50 cursor-pointer"
          >
            {createMutation.isPending ? t('common:saving') : t('admin:users.addUser')}
          </button>
        </div>
      </form>

      {/* Staff List */}
      <QueryState
        variant="admin"
        isLoading={usersQuery.isLoading}
        isError={usersQuery.isError}
        error={usersQuery.error}
        data={usersQuery.data}
        isEmpty={(items) => items.length === 0}
        onRetry={() => void usersQuery.refetch()}
        emptyTitle={t('admin:users.emptyTitle')}
      >
        {(items) => (
          <div className="bg-white border border-[#E5E1D8] overflow-x-auto">
            <table className="w-full text-sm text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E5E1D8] bg-[#F7F6F3] text-[#656058] text-xs">
                  <th className="py-3 px-4 text-start font-medium">{t('admin:users.nameLabel')}</th>
                  <th className="py-3 px-4 text-start font-medium">{t('admin:users.emailLabel')}</th>
                  <th className="py-3 px-4 text-start font-medium">{t('admin:users.roleLabel')}</th>
                  <th className="py-3 px-4 text-start font-medium">{t('common:actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE4]">
                {items.map((staff) => {
                  const isSelf = actor?.uid === staff.uid;
                  return (
                    <tr key={staff.uid} className="hover:bg-[#FAF9F6]">
                      <td className="py-3 px-4 font-medium text-[#1A1A1A]">{staff.name || '—'}</td>
                      <td className="py-3 px-4 text-xs text-[#656058]" dir="ltr">
                        {staff.email}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={t('admin:users.roleLabel')}
                          disabled={isSelf || updateMutation.isPending}
                          value={staff.role}
                          onChange={(e) =>
                            updateMutation.mutate({
                              user: staff,
                              role: e.target.value as Role,
                              active: staff.active,
                            })
                          }
                          className="px-2.5 py-1 text-xs bg-white border border-[#E5E1D8] disabled:bg-[#F7F6F3] disabled:text-[#656058]"
                        >
                          <option value={Role.ADMIN}>{t('common:roles.admin')}</option>
                          <option value={Role.EDITOR}>{t('common:roles.editor')}</option>
                          <option value={Role.RECEPTION}>{t('common:roles.reception')}</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={
                              staff.active
                                ? 'px-2 py-0.5 text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'px-2 py-0.5 text-[11px] bg-red-50 text-[#DC2626] border border-red-200'
                            }
                          >
                            {staff.active
                              ? t('admin:users.activeStatus')
                              : t('admin:users.inactiveStatus')}
                          </span>
                          <button
                            type="button"
                            disabled={isSelf || updateMutation.isPending}
                            title={isSelf ? t('admin:users.selfEditGuard') : undefined}
                            onClick={() =>
                              updateMutation.mutate({
                                user: staff,
                                role: staff.role,
                                active: !staff.active,
                              })
                            }
                            className="px-2.5 py-1 text-xs border border-[#E5E1D8] hover:bg-[#F7F6F3] disabled:opacity-40 cursor-pointer"
                          >
                            {staff.active ? t('admin:users.deactivate') : t('admin:users.activate')}
                          </button>
                          <button
                            type="button"
                            disabled={resetPasswordMutation.isPending}
                            onClick={() => resetPasswordMutation.mutate(staff.email)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#E5E1D8] hover:bg-[#F7F6F3] cursor-pointer"
                          >
                            <KeyRound className="w-3 h-3" />
                            <span>{t('admin:users.resetPassword')}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </QueryState>
    </div>
  );
}
