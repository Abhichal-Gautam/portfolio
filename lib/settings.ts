import { db } from '@/lib/db';

export type AccentKey = 'teal' | 'indigo' | 'amber' | 'rose' | 'lime';

export type SiteSettings = {
  siteName: string;
  siteDescription: string;
  accent: AccentKey;
  defaultTheme: 'dark' | 'light' | 'system';
  allowThemeSwitch: boolean;
  allowAccentSwitch: boolean;
  nav: { label: string; href: string; enabled: boolean }[];
  sections: Record<string, boolean>;
  seo: {
    titleTemplate: string;
    keywords: string;
    ogImage: string;
    twitterHandle: string;
    canonicalBase: string;
  };
  socials: { label: string; url: string; enabled: boolean }[];
  privacyNotice: { enabled: boolean; text: string };
  maintenance: { enabled: boolean; message: string };
  analyticsEnabled: boolean;
  paymentsEnabled: boolean; // reserved: payments are not implemented (see docs/PAYMENTS.md)
};

export const ACCENTS: Record<AccentKey, { light: string; dark: string; ink: string; label: string; swatch: string }> = {
  teal: { light: '13 122 95', dark: '18 214 163', ink: '3 12 9', label: 'Signal Teal', swatch: '#12D6A3' },
  indigo: { light: '67 76 205', dark: '139 148 255', ink: '6 8 24', label: 'Deep Indigo', swatch: '#8B94FF' },
  amber: { light: '163 106 12', dark: '245 178 61', ink: '20 12 2', label: 'Amber', swatch: '#F5B23D' },
  rose: { light: '190 54 92', dark: '255 116 152', ink: '24 4 10', label: 'Coral Rose', swatch: '#FF7498' },
  lime: { light: '101 128 12', dark: '196 227 66', ink: '14 18 2', label: 'Chartreuse', swatch: '#C4E342' },
};

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: 'Abhichal Gautam',
  siteDescription:
    'Portfolio of Abhichal Gautam — data analytics, business intelligence and dashboard development. Excel, Power BI and web development work from Agra, India.',
  accent: 'teal',
  defaultTheme: 'dark',
  allowThemeSwitch: true,
  allowAccentSwitch: true,
  nav: [
    { label: 'Work', href: '/#work', enabled: true },
    { label: 'About', href: '/#about', enabled: true },
    { label: 'Skills', href: '/#skills', enabled: true },
    { label: 'Experience', href: '/#experience', enabled: true },
    { label: 'Resume', href: '/resume', enabled: true },
    { label: 'Contact', href: '/#contact', enabled: true },
  ],
  sections: {
    hero: true,
    metrics: true,
    about: true,
    skills: true,
    experience: true,
    work: true,
    education: true,
    certifications: true,
    resume: true,
    contact: true,
  },
  seo: {
    titleTemplate: '%s · Abhichal Gautam',
    keywords:
      'Abhichal Gautam, data analyst, business intelligence, Power BI, advanced Excel, Power Query, dashboard development, data research, Agra India',
    ogImage: '',
    twitterHandle: '',
    canonicalBase: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  },
  socials: [
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/abhichal-gautam/', enabled: true },
    { label: 'Email', url: 'mailto:abhichal501@gmail.com', enabled: true },
  ],
  privacyNotice: {
    enabled: true,
    text: 'This site stores anonymous, cookie-based visit analytics (page views, project views, resume downloads) to understand what is useful. Contact form submissions are stored securely so I can reply. No advertising trackers, no third-party profiling.',
  },
  maintenance: { enabled: false, message: '' },
  analyticsEnabled: true,
  paymentsEnabled: false,
};

export const SETTINGS_KEY = 'site_settings';

/** Read settings merged over defaults so new keys never break an old database. */
export async function getSettings(): Promise<SiteSettings> {
  try {
    const row = await db.siteSetting.findUnique({ where: { key: SETTINGS_KEY } });
    if (!row) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(row.value) as Partial<SiteSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      sections: { ...DEFAULT_SETTINGS.sections, ...(parsed.sections ?? {}) },
      seo: { ...DEFAULT_SETTINGS.seo, ...(parsed.seo ?? {}) },
      privacyNotice: { ...DEFAULT_SETTINGS.privacyNotice, ...(parsed.privacyNotice ?? {}) },
      maintenance: { ...DEFAULT_SETTINGS.maintenance, ...(parsed.maintenance ?? {}) },
      nav: parsed.nav?.length ? parsed.nav : DEFAULT_SETTINGS.nav,
      socials: parsed.socials?.length ? parsed.socials : DEFAULT_SETTINGS.socials,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(next: SiteSettings) {
  const value = JSON.stringify(next);
  return db.siteSetting.upsert({
    where: { key: SETTINGS_KEY },
    update: { value },
    create: { key: SETTINGS_KEY, value },
  });
}
