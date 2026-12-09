import React from 'react';
import { cn } from '@/src/shared/lib/cn';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  variant?: 'site' | 'admin';
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  variant = 'site',
  className,
}: EmptyStateProps) {
  const isAdmin = variant === 'admin';
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center px-6 py-16 border',
        isAdmin
          ? 'bg-white border-[#E5E1D8] text-[#1A1A1A]'
          : 'bg-[#151515] border-white/10 text-[#F5F1E6]',
        className,
      )}
    >
      <div className="w-10 h-px bg-[#C9A24B] mb-5" aria-hidden="true" />
      <h3 className="font-display text-xl font-bold mb-2">{title}</h3>
      {description ? (
        <p className={cn('text-sm max-w-md leading-relaxed', isAdmin ? 'text-[#656058]' : 'text-[#A8A39A]')}>
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
