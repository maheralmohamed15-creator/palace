import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldAlert } from 'lucide-react';
import { type Capability, hasCapability } from '@/src/domain/permissions';
import { useAuth } from '@/src/features/auth/AuthProvider';

interface RoleGateProps {
  capability: Capability;
  children: React.ReactNode;
}

export function RoleGate({ capability, children }: RoleGateProps) {
  const { role } = useAuth();
  const { t } = useTranslation('admin');

  if (!hasCapability(role, capability)) {
    return (
      <div className="max-w-lg mx-auto my-16 bg-white border border-[#E5E1D8] p-8 text-center space-y-4">
        <ShieldAlert className="w-8 h-8 text-[#DC2626] mx-auto" />
        <h1 className="text-xl font-bold text-[#1A1A1A]">{t('forbidden.title')}</h1>
        <p className="text-sm text-[#656058]">{t('forbidden.description')}</p>
        <div className="pt-2">
          <Link
            to="/admin"
            className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium bg-[#1A1A1A] text-white hover:bg-[#333] transition-colors"
          >
            {t('forbidden.backToDashboard')}
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
