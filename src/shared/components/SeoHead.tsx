import { useEffect } from 'react';
import { siteOrigin } from '@/src/app/config/env';
import { type SupportedLang } from '@/src/domain/enums';

interface SeoHeadProps {
  title: string;
  description?: string;
  lang: SupportedLang;
  pathWithoutLang?: string;
  ogImage?: string | null;
  noIndex?: boolean;
  jsonLd?: Record<string, unknown> | null;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, hrefLang?: string): void {
  const selector = hrefLang
    ? `link[rel="${rel}"][hreflang="${hrefLang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hrefLang) el.setAttribute('hreflang', hrefLang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function SeoHead({
  title,
  description,
  lang,
  pathWithoutLang,
  ogImage,
  noIndex = false,
  jsonLd = null,
}: SeoHeadProps) {
  useEffect(() => {
    document.title = title;

    if (description) {
      upsertMeta('name', 'description', description);
      upsertMeta('property', 'og:description', description);
      upsertMeta('name', 'twitter:description', description);
    }

    upsertMeta('property', 'og:title', title);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('property', 'og:locale', lang === 'ar' ? 'ar_SY' : 'en_US');
    upsertMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');

    if (ogImage) {
      upsertMeta('property', 'og:image', ogImage);
      upsertMeta('name', 'twitter:image', ogImage);
    }

    if (typeof pathWithoutLang === 'string' && !noIndex) {
      const suffix = pathWithoutLang ? `/${pathWithoutLang.replace(/^\/+/, '')}` : '';
      const canonical = `${siteOrigin}/${lang}${suffix}`;
      const arUrl = `${siteOrigin}/ar${suffix}`;
      const enUrl = `${siteOrigin}/en${suffix}`;

      upsertMeta('property', 'og:url', canonical);
      upsertLink('canonical', canonical);
      upsertLink('alternate', arUrl, 'ar');
      upsertLink('alternate', enUrl, 'en');
      upsertLink('alternate', arUrl, 'x-default');
    }

    const scriptId = 'hotel-palace-dynamic-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (jsonLd) {
      const script = existingScript ?? document.createElement('script');
      script.id = scriptId;
      script.setAttribute('type', 'application/ld+json');
      script.textContent = JSON.stringify(jsonLd);
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [title, description, lang, pathWithoutLang, ogImage, noIndex, jsonLd]);

  return null;
}
