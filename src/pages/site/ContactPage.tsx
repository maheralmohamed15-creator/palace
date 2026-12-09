import { useTranslation } from 'react-i18next';
import { Phone, Mail, MapPin, Clock, ArrowUpLeft } from 'lucide-react';
import { useHotelSettings } from '@/src/app/providers/SettingsProvider';
import { siteOrigin } from '@/src/app/config/env';
import { ContactForm } from '@/src/features/messages/components/ContactForm';
import { WhatsAppButton } from '@/src/features/booking/components/WhatsAppButton';
import { MapEmbed } from '@/src/shared/components/MapEmbed';
import { SeoHead } from '@/src/shared/components/SeoHead';
import {
  CornerBrackets,
  EditorialReveal,
  PageHeroBanner,
} from '@/src/shared/components/EditorialMotion';
import { useLang } from '@/src/shared/hooks/useLang';
import { useLocalized } from '@/src/shared/hooks/useLocalized';
import { buildHotelJsonLd } from '@/src/shared/lib/jsonld';
import { sanitizePhoneHref, sanitizeUrl } from '@/src/shared/lib/sanitizeUrl';

export default function ContactPage() {
  const { t } = useTranslation(['common', 'site']);
  const lang = useLang();
  const localize = useLocalized();
  const { settings } = useHotelSettings();
  const hotelName = localize(settings?.name) || t('common:appNameFallback');

  const phoneHref = sanitizePhoneHref(settings?.phone);
  const address = localize(settings?.address);
  const socialEntries = settings?.social
    ? (Object.entries(settings.social)
        .map(([k, v]) => [k, sanitizeUrl(v)] as const)
        .filter(([, url]) => Boolean(url)) as [string, string][])
    : [];

  const jsonLd = buildHotelJsonLd({
    name: settings?.name,
    stars: settings?.stars,
    phone: settings?.phone,
    email: settings?.email,
    address: settings?.address,
    lat: settings?.lat,
    lng: settings?.lng,
    checkIn: settings?.checkIn,
    checkOut: settings?.checkOut,
    heroImage: settings?.heroImage,
    social: settings?.social,
    url: `${siteOrigin}/${lang}/contact`,
    lang,
  });

  const hasInfo = Boolean(
    settings?.phone ||
      settings?.whatsapp ||
      settings?.email ||
      address ||
      settings?.checkIn ||
      settings?.checkOut ||
      socialEntries.length > 0,
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-16 sm:space-y-20">
      <SeoHead
        title={`${t('site:contact.title')} | ${hotelName}`}
        description={t('site:contact.subtitle')}
        lang={lang}
        pathWithoutLang="contact"
        ogImage={settings?.heroImage?.url}
        jsonLd={jsonLd}
      />

      <PageHeroBanner
        indexLabel="06"
        title={t('site:contact.title')}
        subtitle={t('site:contact.subtitle')}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <EditorialReveal className="lg:col-span-7">
          <ContactForm />
        </EditorialReveal>

        <EditorialReveal delay={0.1} className="lg:col-span-5 lg:sticky lg:top-28">
          <aside className="relative bg-[#151515] border border-white/10 p-7 sm:p-9 space-y-6">
            <CornerBrackets />
            <div className="space-y-2">
              <div className="w-8 h-px bg-[#C9A24B]" aria-hidden="true" />
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F1E6]">
                {t('site:contact.infoTitle')}
              </h2>
            </div>

            {!hasInfo ? (
              <p className="text-sm text-[#A8A39A]">{t('site:contact.noContactConfigured')}</p>
            ) : (
              <div className="divide-y divide-white/10 border-y border-white/10 text-sm">
                {phoneHref && settings?.phone ? (
                  <div className="py-4 flex items-start gap-3.5">
                    <Phone className="w-4 h-4 text-[#C9A24B] mt-1 shrink-0" />
                    <div className="space-y-0.5">
                      <p className="text-xs text-[#A8A39A]">{t('site:contact.phone')}</p>
                      <a
                        href={phoneHref}
                        dir="ltr"
                        className="text-[#F5F1E6] hover:text-[#C9A24B] transition-colors tabular-nums"
                      >
                        {settings.phone}
                      </a>
                    </div>
                  </div>
                ) : null}

                {settings?.email ? (
                  <div className="py-4 flex items-start gap-3.5">
                    <Mail className="w-4 h-4 text-[#C9A24B] mt-1 shrink-0" />
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-xs text-[#A8A39A]">{t('site:contact.email')}</p>
                      <a
                        href={`mailto:${settings.email}`}
                        dir="ltr"
                        className="text-[#F5F1E6] hover:text-[#C9A24B] transition-colors break-all"
                      >
                        {settings.email}
                      </a>
                    </div>
                  </div>
                ) : null}

                {address ? (
                  <div className="py-4 flex items-start gap-3.5">
                    <MapPin className="w-4 h-4 text-[#C9A24B] mt-1 shrink-0" />
                    <div className="space-y-0.5">
                      <p className="text-xs text-[#A8A39A]">{t('site:contact.address')}</p>
                      <p className="text-[#F5F1E6] leading-relaxed">{address}</p>
                      {settings?.plusCode ? (
                        <p className="text-xs text-[#A8A39A] pt-0.5 tabular-nums" dir="ltr">
                          {settings.plusCode}
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {settings?.checkIn || settings?.checkOut ? (
                  <div className="py-4 flex items-start gap-3.5">
                    <Clock className="w-4 h-4 text-[#C9A24B] mt-1 shrink-0" />
                    <div className="space-y-0.5">
                      <p className="text-xs text-[#A8A39A]">{t('site:contact.checkInOut')}</p>
                      <p className="text-[#F5F1E6] tabular-nums">
                        {settings.checkIn ? `${t('site:contact.checkIn')}: ${settings.checkIn}` : ''}
                        {settings.checkIn && settings.checkOut ? ' · ' : ''}
                        {settings.checkOut
                          ? `${t('site:contact.checkOut')}: ${settings.checkOut}`
                          : ''}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {socialEntries.length > 0 ? (
              <div className="space-y-2.5">
                <p className="text-xs text-[#A8A39A]">{t('site:contact.social')}</p>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {socialEntries.map(([network, url]) => (
                    <a
                      key={network}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs capitalize text-[#F5F1E6] hover:text-[#C9A24B] transition-colors"
                    >
                      <span>{network}</span>
                      <ArrowUpLeft className="w-3 h-3 ltr:rotate-90" />
                    </a>
                  ))}
                </div>
              </div>
            ) : null}

            {settings?.whatsapp ? (
              <div className="pt-2">
                <WhatsAppButton label={t('site:hero.bookViaWhatsApp')} className="w-full" />
              </div>
            ) : null}
          </aside>
        </EditorialReveal>
      </div>

      <EditorialReveal>
        <MapEmbed
          lat={settings?.lat}
          lng={settings?.lng}
          mapsUrl={settings?.mapsUrl}
          title={hotelName}
        />
      </EditorialReveal>
    </div>
  );
}
