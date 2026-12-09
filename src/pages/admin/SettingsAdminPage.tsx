import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useAuth } from '@/src/features/auth/AuthProvider';
import { SETTINGS_PUBLIC_QUERY_KEY } from '@/src/app/providers/SettingsProvider';
import { INITIAL_SETTINGS_FORM_DEFAULTS } from '@/src/app/config/constants';
import {
  getAdminHotelSettings,
  saveHotelSettings,
} from '@/src/features/settings/settings.admin.repository';
import {
  hotelSettingsFormSchema,
  type HotelSettingsInput,
} from '@/src/features/settings/settings.schema';
import { LocalizedTextInput } from '@/src/shared/components/LocalizedTextInput';
import { ImageUploader } from '@/src/shared/components/ImageUploader';
import { IMAGEKIT_FOLDERS } from '@/src/app/config/imagekit';
import { QueryState } from '@/src/shared/components/QueryState';
import { isAppError } from '@/src/shared/errors/AppError';

function createInitialSettingsState(): HotelSettingsInput {
  return {
    name: { ar: '', en: '' },
    stars: INITIAL_SETTINGS_FORM_DEFAULTS.stars,
    whatsapp: '',
    phone: '',
    email: '',
    address: { ar: '', en: '' },
    mapsUrl: INITIAL_SETTINGS_FORM_DEFAULTS.mapsUrl,
    plusCode: INITIAL_SETTINGS_FORM_DEFAULTS.plusCode,
    lat: null,
    lng: null,
    checkIn: INITIAL_SETTINGS_FORM_DEFAULTS.checkIn,
    checkOut: INITIAL_SETTINGS_FORM_DEFAULTS.checkOut,
    social: {
      facebook: '',
      instagram: '',
      x: '',
      youtube: '',
      tiktok: '',
    },
    logo: null,
    heroImage: null,
    sections: {
      faq: false,
      nearby: false,
    },
  };
}

export default function SettingsAdminPage() {
  const { t } = useTranslation(['admin', 'common', 'errors']);
  const { actor } = useAuth();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<HotelSettingsInput>(createInitialSettingsState);
  const [latStr, setLatStr] = useState('');
  const [lngStr, setLngStr] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const settingsQuery = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: getAdminHotelSettings,
    staleTime: 0,
  });

  useEffect(() => {
    if (settingsQuery.data) {
      const s = settingsQuery.data;
      setForm({
        name: s.name,
        stars: s.stars,
        whatsapp: s.whatsapp,
        phone: s.phone,
        email: s.email,
        address: s.address,
        mapsUrl: s.mapsUrl,
        plusCode: s.plusCode,
        lat: s.lat,
        lng: s.lng,
        checkIn: s.checkIn,
        checkOut: s.checkOut,
        social: s.social,
        logo: s.logo,
        heroImage: s.heroImage,
        sections: s.sections,
      });
      setLatStr(s.lat !== null && s.lat !== undefined ? String(s.lat) : '');
      setLngStr(s.lng !== null && s.lng !== undefined ? String(s.lng) : '');
    }
  }, [settingsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async (parsed: HotelSettingsInput) => {
      if (!actor) throw new Error('Missing actor');
      await saveHotelSettings(parsed, actor);
    },
    onSuccess: async () => {
      toast.success(t('admin:settings.savedToast'));
      await queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
      await queryClient.invalidateQueries({ queryKey: SETTINGS_PUBLIC_QUERY_KEY });
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const candidate = {
      ...form,
      lat: latStr.trim() === '' ? null : Number(latStr),
      lng: lngStr.trim() === '' ? null : Number(lngStr),
    };

    const parsed = hotelSettingsFormSchema.safeParse(candidate);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.') || 'form';
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message.includes(':')
            ? t(issue.message)
            : t('errors:validation.required');
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    saveMutation.mutate(parsed.data);
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
        {t('admin:settings.title')}
      </h1>

      <QueryState
        variant="admin"
        isLoading={settingsQuery.isLoading}
        isError={settingsQuery.isError}
        error={settingsQuery.error}
        data={settingsQuery.data ?? createInitialSettingsState()}
        onRetry={() => void settingsQuery.refetch()}
      >
        {() => (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Identity Section */}
            <section className="bg-white border border-[#E5E1D8] p-6 space-y-5">
              <h2 className="text-base font-bold text-[#1A1A1A] border-b border-[#ECEAE4] pb-3">
                {t('admin:settings.identitySection')}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <LocalizedTextInput
                  label={t('admin:settings.nameLabel')}
                  required
                  maxLength={100}
                  value={form.name}
                  error={fieldErrors.name}
                  placeholderAr="فندق القصر"
                  placeholderEn="Hotel Palace"
                  onChange={(name) => setForm((prev) => ({ ...prev, name }))}
                />

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-[#1A1A1A]">
                    {t('admin:settings.starsLabel')}
                  </label>
                  <select
                    value={form.stars}
                    onChange={(e) => setForm((prev) => ({ ...prev, stars: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} ★
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <ImageUploader
                  label={t('admin:settings.logoLabel')}
                  folder={IMAGEKIT_FOLDERS.GENERAL}
                  multiple={false}
                  images={form.logo ? [form.logo] : []}
                  onChangeImages={(imgs) => setForm((prev) => ({ ...prev, logo: imgs[0] ?? null }))}
                />
                <ImageUploader
                  label={t('admin:settings.heroImageLabel')}
                  folder={IMAGEKIT_FOLDERS.GENERAL}
                  multiple={false}
                  images={form.heroImage ? [form.heroImage] : []}
                  onChangeImages={(imgs) =>
                    setForm((prev) => ({ ...prev, heroImage: imgs[0] ?? null }))
                  }
                />
              </div>
            </section>

            {/* Contact & Location Section */}
            <section className="bg-white border border-[#E5E1D8] p-6 space-y-5">
              <h2 className="text-base font-bold text-[#1A1A1A] border-b border-[#ECEAE4] pb-3">
                {t('admin:settings.contactSection')}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-[#1A1A1A]">
                    {t('admin:settings.whatsappLabel')}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={20}
                    value={form.whatsapp}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, whatsapp: e.target.value.replace(/\D/g, '') }))
                    }
                    placeholder="963930000000"
                    className="w-full px-3 py-2 text-sm tabular-nums border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
                  />
                  <p className="text-xs text-[#656058]">{t('admin:settings.whatsappHint')}</p>
                  {fieldErrors.whatsapp ? (
                    <p className="text-xs text-[#DC2626]">{fieldErrors.whatsapp}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-[#1A1A1A]">
                    {t('admin:settings.phoneLabel')}
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    maxLength={30}
                    value={form.phone}
                    onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder="+963 ..."
                    className="w-full px-3 py-2 text-sm border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-[#1A1A1A]">
                    {t('admin:settings.emailLabel')}
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    maxLength={120}
                    value={form.email}
                    onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="info@hotelpalace.com"
                    className="w-full px-3 py-2 text-sm border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
                  />
                  {fieldErrors.email ? (
                    <p className="text-xs text-[#DC2626]">{fieldErrors.email}</p>
                  ) : null}
                </div>
              </div>

              <LocalizedTextInput
                label={t('admin:settings.addressLabel')}
                maxLength={300}
                value={form.address}
                placeholderAr="القامشلي، سوريا"
                placeholderEn="Qamishli, Syria"
                onChange={(address) => setForm((prev) => ({ ...prev, address }))}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-[#1A1A1A]">
                    {t('admin:settings.mapsUrlLabel')}
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={form.mapsUrl}
                    onChange={(e) => setForm((prev) => ({ ...prev, mapsUrl: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
                  />
                  {fieldErrors.mapsUrl ? (
                    <p className="text-xs text-[#DC2626]">{fieldErrors.mapsUrl}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-[#1A1A1A]">
                    {t('admin:settings.plusCodeLabel')}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={40}
                    value={form.plusCode}
                    onChange={(e) => setForm((prev) => ({ ...prev, plusCode: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-[#1A1A1A]">
                    {t('admin:settings.latLabel')}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={latStr}
                    onChange={(e) => setLatStr(e.target.value)}
                    placeholder="37.0457"
                    className="w-full px-3 py-2 text-sm tabular-nums border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
                  />
                  {fieldErrors.lat ? <p className="text-xs text-[#DC2626]">{fieldErrors.lat}</p> : null}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-[#1A1A1A]">
                    {t('admin:settings.lngLabel')}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={lngStr}
                    onChange={(e) => setLngStr(e.target.value)}
                    placeholder="41.2272"
                    className="w-full px-3 py-2 text-sm tabular-nums border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
                  />
                  {fieldErrors.lng ? <p className="text-xs text-[#DC2626]">{fieldErrors.lng}</p> : null}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-[#1A1A1A]">
                    {t('admin:settings.checkInLabel')}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.checkIn}
                    onChange={(e) => setForm((prev) => ({ ...prev, checkIn: e.target.value }))}
                    placeholder="14:00"
                    className="w-full px-3 py-2 text-sm tabular-nums border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
                  />
                  {fieldErrors.checkIn ? (
                    <p className="text-xs text-[#DC2626]">{fieldErrors.checkIn}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-[#1A1A1A]">
                    {t('admin:settings.checkOutLabel')}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.checkOut}
                    onChange={(e) => setForm((prev) => ({ ...prev, checkOut: e.target.value }))}
                    placeholder="12:00"
                    className="w-full px-3 py-2 text-sm tabular-nums border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
                  />
                  {fieldErrors.checkOut ? (
                    <p className="text-xs text-[#DC2626]">{fieldErrors.checkOut}</p>
                  ) : null}
                </div>
              </div>
              <p className="text-xs text-[#656058]">{t('admin:settings.coordsHint')}</p>
            </section>

            {/* Social Links */}
            <section className="bg-white border border-[#E5E1D8] p-6 space-y-4">
              <h2 className="text-base font-bold text-[#1A1A1A] border-b border-[#ECEAE4] pb-3">
                {t('admin:settings.socialSection')}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(['facebook', 'instagram', 'x', 'youtube', 'tiktok'] as const).map((network) => (
                  <div key={network} className="space-y-1">
                    <label className="block text-xs font-medium uppercase tracking-wider text-[#656058]">
                      {network}
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      value={form.social[network]}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          social: { ...prev.social, [network]: e.target.value },
                        }))
                      }
                      placeholder={`https://${network}.com/...`}
                      className="w-full px-3 py-2 text-sm border border-[#E5E1D8] focus:outline-none focus:border-[#C9A24B]"
                    />
                    {fieldErrors[`social.${network}`] ? (
                      <p className="text-xs text-[#DC2626]">{fieldErrors[`social.${network}`]}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>

            {/* Optional Sections */}
            <section className="bg-white border border-[#E5E1D8] p-6 space-y-4">
              <h2 className="text-base font-bold text-[#1A1A1A] border-b border-[#ECEAE4] pb-3">
                {t('admin:settings.sectionsToggle')}
              </h2>
              <div className="flex flex-wrap gap-6">
                <label className="inline-flex items-center gap-2 text-sm text-[#1A1A1A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.sections.faq}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        sections: { ...prev.sections, faq: e.target.checked },
                      }))
                    }
                    className="w-4 h-4 accent-[#C9A24B]"
                  />
                  <span>{t('admin:settings.enableFaq')}</span>
                </label>

                <label className="inline-flex items-center gap-2 text-sm text-[#1A1A1A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.sections.nearby}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        sections: { ...prev.sections, nearby: e.target.checked },
                      }))
                    }
                    className="w-4 h-4 accent-[#C9A24B]"
                  />
                  <span>{t('admin:settings.enableNearby')}</span>
                </label>
              </div>
            </section>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="px-7 py-2.5 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {saveMutation.isPending ? t('common:saving') : t('common:save')}
              </button>
            </div>
          </form>
        )}
      </QueryState>
    </div>
  );
}
