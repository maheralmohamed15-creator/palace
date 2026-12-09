import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useAuth } from '@/src/features/auth/AuthProvider';
import {
  getAdminAboutContent,
  getAdminHomeContent,
  saveAboutContent,
  saveHomeContent,
} from '@/src/features/pages-content/pages-content.admin.repository';
import {
  aboutPageContentSchema,
  homePageContentSchema,
  type AboutPageContentInput,
  type HomePageContentInput,
} from '@/src/features/pages-content/pages-content.schema';
import { MAX_ABOUT_IMAGES } from '@/src/app/config/constants';
import { IMAGEKIT_FOLDERS } from '@/src/app/config/imagekit';
import { LocalizedTextInput } from '@/src/shared/components/LocalizedTextInput';
import { ImageUploader } from '@/src/shared/components/ImageUploader';
import { QueryState } from '@/src/shared/components/QueryState';
import { cn } from '@/src/shared/lib/cn';
import { isAppError } from '@/src/shared/errors/AppError';

const EMPTY_HOME: HomePageContentInput = {
  heroTitle: { ar: '', en: '' },
  heroSubtitle: { ar: '', en: '' },
  aboutTitle: { ar: '', en: '' },
  aboutText: { ar: '', en: '' },
  aboutImage: null,
};

const EMPTY_ABOUT: AboutPageContentInput = {
  title: { ar: '', en: '' },
  body: { ar: '', en: '' },
  images: [],
};

export default function PagesContentPage() {
  const { t } = useTranslation(['admin', 'common', 'errors']);
  const { actor } = useAuth();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'home' | 'about'>('home');
  const [homeForm, setHomeForm] = useState<HomePageContentInput>(EMPTY_HOME);
  const [aboutForm, setAboutForm] = useState<AboutPageContentInput>(EMPTY_ABOUT);

  const homeQuery = useQuery({
    queryKey: ['admin', 'pages', 'home'],
    queryFn: getAdminHomeContent,
    staleTime: 0,
  });

  const aboutQuery = useQuery({
    queryKey: ['admin', 'pages', 'about'],
    queryFn: getAdminAboutContent,
    staleTime: 0,
  });

  useEffect(() => {
    if (homeQuery.data) {
      setHomeForm({
        heroTitle: homeQuery.data.heroTitle,
        heroSubtitle: homeQuery.data.heroSubtitle,
        aboutTitle: homeQuery.data.aboutTitle,
        aboutText: homeQuery.data.aboutText,
        aboutImage: homeQuery.data.aboutImage,
      });
    }
  }, [homeQuery.data]);

  useEffect(() => {
    if (aboutQuery.data) {
      setAboutForm({
        title: aboutQuery.data.title,
        body: aboutQuery.data.body,
        images: aboutQuery.data.images,
      });
    }
  }, [aboutQuery.data]);

  const saveHomeMutation = useMutation({
    mutationFn: async (input: HomePageContentInput) => {
      if (!actor) throw new Error('Missing actor');
      const parsed = homePageContentSchema.parse(input);
      await saveHomeContent(parsed, actor);
    },
    onSuccess: async () => {
      toast.success(t('admin:pagesContent.savedToast'));
      await queryClient.invalidateQueries({ queryKey: ['admin', 'pages', 'home'] });
      await queryClient.invalidateQueries({ queryKey: ['pages', 'home'] });
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const saveAboutMutation = useMutation({
    mutationFn: async (input: AboutPageContentInput) => {
      if (!actor) throw new Error('Missing actor');
      const parsed = aboutPageContentSchema.parse(input);
      await saveAboutContent(parsed, actor);
    },
    onSuccess: async () => {
      toast.success(t('admin:pagesContent.savedToast'));
      await queryClient.invalidateQueries({ queryKey: ['admin', 'pages', 'about'] });
      await queryClient.invalidateQueries({ queryKey: ['pages', 'about'] });
    },
    onError: (err) => {
      toast.error(t(isAppError(err) ? err.messageKey : 'errors:unexpected'));
    },
  });

  const handleHomeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveHomeMutation.mutate(homeForm);
  };

  const handleAboutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveAboutMutation.mutate(aboutForm);
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
        {t('admin:pagesContent.title')}
      </h1>

      <div className="flex gap-2 border-b border-[#E5E1D8] pb-3">
        <button
          type="button"
          onClick={() => setTab('home')}
          className={cn(
            'px-4 py-2 text-sm font-medium border transition-colors cursor-pointer',
            tab === 'home'
              ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
              : 'bg-white text-[#656058] border-[#E5E1D8] hover:text-[#1A1A1A]',
          )}
        >
          {t('admin:pagesContent.tabHome')}
        </button>
        <button
          type="button"
          onClick={() => setTab('about')}
          className={cn(
            'px-4 py-2 text-sm font-medium border transition-colors cursor-pointer',
            tab === 'about'
              ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
              : 'bg-white text-[#656058] border-[#E5E1D8] hover:text-[#1A1A1A]',
          )}
        >
          {t('admin:pagesContent.tabAbout')}
        </button>
      </div>

      {tab === 'home' ? (
        <QueryState
          variant="admin"
          isLoading={homeQuery.isLoading}
          isError={homeQuery.isError}
          error={homeQuery.error}
          data={homeQuery.data ?? EMPTY_HOME}
          onRetry={() => void homeQuery.refetch()}
        >
          {() => (
            <form onSubmit={handleHomeSubmit} className="bg-white border border-[#E5E1D8] p-6 space-y-5">
              <LocalizedTextInput
                label={t('admin:pagesContent.heroTitle')}
                maxLength={200}
                value={homeForm.heroTitle}
                onChange={(heroTitle) => setHomeForm((prev) => ({ ...prev, heroTitle }))}
              />

              <LocalizedTextInput
                label={t('admin:pagesContent.heroSubtitle')}
                multiline
                rows={3}
                maxLength={500}
                value={homeForm.heroSubtitle}
                onChange={(heroSubtitle) => setHomeForm((prev) => ({ ...prev, heroSubtitle }))}
              />

              <LocalizedTextInput
                label={t('admin:pagesContent.homeAboutTitle')}
                maxLength={200}
                value={homeForm.aboutTitle}
                onChange={(aboutTitle) => setHomeForm((prev) => ({ ...prev, aboutTitle }))}
              />

              <LocalizedTextInput
                label={t('admin:pagesContent.homeAboutText')}
                multiline
                rows={5}
                maxLength={3000}
                value={homeForm.aboutText}
                onChange={(aboutText) => setHomeForm((prev) => ({ ...prev, aboutText }))}
              />

              <ImageUploader
                label={t('admin:pagesContent.homeAboutImage')}
                folder={IMAGEKIT_FOLDERS.GENERAL}
                multiple={false}
                images={homeForm.aboutImage ? [homeForm.aboutImage] : []}
                onChangeImages={(imgs) =>
                  setHomeForm((prev) => ({ ...prev, aboutImage: imgs[0] ?? null }))
                }
              />

              <div className="flex justify-end pt-3 border-t border-[#ECEAE4]">
                <button
                  type="submit"
                  disabled={saveHomeMutation.isPending}
                  className="px-6 py-2 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] disabled:opacity-50 cursor-pointer"
                >
                  {saveHomeMutation.isPending ? t('common:saving') : t('common:save')}
                </button>
              </div>
            </form>
          )}
        </QueryState>
      ) : (
        <QueryState
          variant="admin"
          isLoading={aboutQuery.isLoading}
          isError={aboutQuery.isError}
          error={aboutQuery.error}
          data={aboutQuery.data ?? EMPTY_ABOUT}
          onRetry={() => void aboutQuery.refetch()}
        >
          {() => (
            <form onSubmit={handleAboutSubmit} className="bg-white border border-[#E5E1D8] p-6 space-y-5">
              <LocalizedTextInput
                label={t('admin:pagesContent.aboutTitle')}
                maxLength={200}
                value={aboutForm.title}
                onChange={(title) => setAboutForm((prev) => ({ ...prev, title }))}
              />

              <LocalizedTextInput
                label={t('admin:pagesContent.aboutBody')}
                multiline
                rows={8}
                maxLength={8000}
                value={aboutForm.body}
                onChange={(body) => setAboutForm((prev) => ({ ...prev, body }))}
              />

              <ImageUploader
                label={t('admin:pagesContent.aboutImages')}
                folder={IMAGEKIT_FOLDERS.FACILITIES}
                multiple
                maxImages={MAX_ABOUT_IMAGES}
                images={aboutForm.images}
                onChangeImages={(images) => setAboutForm((prev) => ({ ...prev, images }))}
              />

              <div className="flex justify-end pt-3 border-t border-[#ECEAE4]">
                <button
                  type="submit"
                  disabled={saveAboutMutation.isPending}
                  className="px-6 py-2 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] disabled:opacity-50 cursor-pointer"
                >
                  {saveAboutMutation.isPending ? t('common:saving') : t('common:save')}
                </button>
              </div>
            </form>
          )}
        </QueryState>
      )}
    </div>
  );
}
