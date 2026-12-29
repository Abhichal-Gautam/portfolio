import type { MetadataRoute } from 'next';
import { getSettings } from '@/lib/settings';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const settings = await getSettings();
  const base = settings.seo.canonicalBase.replace(/\/$/, '');
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/admin', '/admin/', '/api/', '/resume?missing=1'] },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
