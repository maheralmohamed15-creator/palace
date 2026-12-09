import { useTranslation } from 'react-i18next';
import { ExternalLink, MapPin } from 'lucide-react';
import { sanitizeUrl } from '@/src/shared/lib/sanitizeUrl';

interface MapEmbedProps {
  lat?: number | null;
  lng?: number | null;
  mapsUrl?: string | null;
  title?: string;
}

export function MapEmbed({ lat, lng, mapsUrl, title }: MapEmbedProps) {
  const { t } = useTranslation('site');
  const hasCoords =
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180;

  const safeMapsUrl = sanitizeUrl(mapsUrl);

  if (!hasCoords && !safeMapsUrl) return null;

  const embedUrl = hasCoords
    ? `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}&output=embed`
    : null;

  return (
    <div className="space-y-4 h-full flex flex-col">
      {embedUrl ? (
        <div className="flex-1 w-full min-h-[300px] aspect-[16/9] border border-white/10 bg-[#151515] p-2 overflow-hidden">
          <iframe
            title={title ?? t('contact.mapTitle')}
            src={embedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="w-full h-full border-0"
          />
        </div>
      ) : null}

      {safeMapsUrl ? (
        <a
          href={safeMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-[#C9A24B] hover:text-[#DDB864] transition-colors"
        >
          <MapPin className="w-4 h-4 shrink-0" />
          <span>{t('home.openInMaps')}</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>
      ) : null}
    </div>
  );
}
