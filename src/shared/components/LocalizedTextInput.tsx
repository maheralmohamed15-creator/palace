import { useState } from 'react';
import { type LocalizedText } from '@/src/domain/localized';
import { cn } from '@/src/shared/lib/cn';

interface LocalizedTextInputProps {
  label: string;
  value: LocalizedText;
  onChange: (next: LocalizedText) => void;
  multiline?: boolean;
  rows?: number;
  required?: boolean;
  maxLength?: number;
  error?: string;
  placeholderAr?: string;
  placeholderEn?: string;
}

export function LocalizedTextInput({
  label,
  value,
  onChange,
  multiline = false,
  rows = 3,
  required = false,
  maxLength,
  error,
  placeholderAr,
  placeholderEn,
}: LocalizedTextInputProps) {
  const [tab, setTab] = useState<'ar' | 'en'>('ar');

  const currentValue = tab === 'ar' ? value.ar : value.en;
  const handleChange = (text: string) => {
    onChange({
      ...value,
      [tab]: text,
    });
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-sm font-medium text-[#1A1A1A]">
          {label}
          {required ? <span className="text-[#DC2626] ms-1">*</span> : null}
        </label>
        <div className="inline-flex border border-[#E5E1D8] bg-[#F7F6F3] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setTab('ar')}
            className={cn(
              'px-2.5 py-1 font-medium transition-colors cursor-pointer',
              tab === 'ar' ? 'bg-white text-[#1A1A1A] shadow-xs' : 'text-[#656058] hover:text-[#1A1A1A]',
            )}
          >
            AR {value.ar.trim() ? '•' : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('en')}
            className={cn(
              'px-2.5 py-1 font-medium transition-colors cursor-pointer',
              tab === 'en' ? 'bg-white text-[#1A1A1A] shadow-xs' : 'text-[#656058] hover:text-[#1A1A1A]',
            )}
          >
            EN {value.en.trim() ? '•' : ''}
          </button>
        </div>
      </div>

      {multiline ? (
        <textarea
          dir={tab === 'ar' ? 'rtl' : 'ltr'}
          rows={rows}
          value={currentValue}
          maxLength={maxLength}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={tab === 'ar' ? placeholderAr : placeholderEn}
          className="w-full px-3 py-2 text-sm bg-white border border-[#E5E1D8] text-[#1A1A1A] focus:outline-none focus:border-[#C9A24B]"
        />
      ) : (
        <input
          type="text"
          dir={tab === 'ar' ? 'rtl' : 'ltr'}
          value={currentValue}
          maxLength={maxLength}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={tab === 'ar' ? placeholderAr : placeholderEn}
          className="w-full px-3 py-2 text-sm bg-white border border-[#E5E1D8] text-[#1A1A1A] focus:outline-none focus:border-[#C9A24B]"
        />
      )}

      {error ? <p className="text-xs text-[#DC2626]">{error}</p> : null}
    </div>
  );
}
