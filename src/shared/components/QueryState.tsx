import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { isAppError } from '@/src/shared/errors/AppError';
import { EmptyState } from './EmptyState';
import { cn } from '@/src/shared/lib/cn';

interface QueryStateProps<T> {
  isLoading: boolean;
  isError: boolean;
  error?: unknown;
  data: T | undefined;
  isEmpty?: (data: T) => boolean;
  onRetry?: () => void;
  skeleton?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  variant?: 'site' | 'admin';
  children: (data: T) => React.ReactNode;
}

export function QueryState<T>({
  isLoading,
  isError,
  error,
  data,
  isEmpty,
  onRetry,
  skeleton,
  emptyTitle,
  emptyDescription,
  emptyAction,
  variant = 'site',
  children,
}: QueryStateProps<T>) {
  const { t } = useTranslation(['common', 'errors']);
  const isAdmin = variant === 'admin';

  if (isLoading) {
    if (skeleton) return <>{skeleton}</>;
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6" aria-busy="true">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className={cn(
              'h-56 animate-pulse border',
              isAdmin ? 'bg-[#ECEAE4] border-[#E5E1D8]' : 'bg-[#151515] border-white/10',
            )}
          />
        ))}
      </div>
    );
  }

  if (isError) {
    const errorKey = isAppError(error) ? error.messageKey : 'errors:unexpected';
    return (
      <div
        role="alert"
        className={cn(
          'flex flex-col items-center justify-center text-center px-6 py-14 border',
          isAdmin
            ? 'bg-white border-[#E5E1D8] text-[#1A1A1A]'
            : 'bg-[#151515] border-white/10 text-[#F5F1E6]',
        )}
      >
        <AlertCircle className="w-7 h-7 text-[#C9A24B] mb-3" strokeWidth={1.6} />
        <p className="text-sm max-w-md mb-5">{t(errorKey)}</p>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{t('common:retry')}</span>
          </button>
        ) : null}
      </div>
    );
  }

  if (data === undefined || (isEmpty && isEmpty(data))) {
    return (
      <EmptyState
        variant={variant}
        title={emptyTitle ?? t('common:noData')}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return <>{children(data)}</>;
}
