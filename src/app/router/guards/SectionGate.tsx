import React from 'react';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import NotFoundPage from '@/src/pages/site/NotFoundPage';

interface SectionGateProps {
  section: 'faq' | 'nearby';
  children: React.ReactNode;
}

export function SectionGate({ section, children }: SectionGateProps) {
  const { settings, isLoading } = useHotelSettings();

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-20">
        <div className="h-10 w-64 bg-[#151515] animate-pulse mb-8" />
        <div className="space-y-4">
          <div className="h-24 bg-[#151515] animate-pulse" />
          <div className="h-24 bg-[#151515] animate-pulse" />
        </div>
      </div>
    );
  }

  const enabled = settings?.sections?.[section] === true;
  if (!enabled) {
    return <NotFoundPage />;
  }

  return <>{children}</>;
}
