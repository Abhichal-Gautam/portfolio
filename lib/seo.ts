import type { SiteSettings } from '@/lib/settings';

/**
 * Absolute OG image URL. Falls back to the generated /opengraph-image route so
 * every shared link has a real preview card instead of no image at all.
 */
export function ogImage(settings: SiteSettings): { url: string; width: number; height: number }[] {
  const base = settings.seo.canonicalBase.replace(/\/$/, '');
  if (settings.seo.ogImage) {
    return [{ url: settings.seo.ogImage, width: 1200, height: 630 }];
  }
  return [{ url: `${base}/opengraph-image`, width: 1200, height: 630 }];
}
