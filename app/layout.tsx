import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { getSettings } from '@/lib/settings';
import { ogImage } from '@/lib/seo';

const sans = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const base = s.seo.canonicalBase || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return {
    metadataBase: new URL(base),
    title: { default: `${s.siteName} — Data Analytics & Business Intelligence`, template: s.seo.titleTemplate },
    description: s.siteDescription,
    keywords: s.seo.keywords.split(',').map((k) => k.trim()).filter(Boolean),
    authors: [{ name: s.siteName }],
    creator: s.siteName,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      siteName: s.siteName,
      title: `${s.siteName} — Data Analytics & Business Intelligence`,
      description: s.siteDescription,
      url: '/',
      images: ogImage(s),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${s.siteName} — Data Analytics & Business Intelligence`,
      description: s.siteDescription,
      site: s.seo.twitterHandle || undefined,
      images: ogImage(s),
    },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
    icons: { icon: '/favicon.svg', apple: '/favicon.svg' },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FBFBF9' },
    { media: '(prefers-color-scheme: dark)', color: '#080A0E' },
  ],
  width: 'device-width',
  initialScale: 1,
};

const noFlash = `(function(){try{var t=localStorage.getItem('pf-theme');var a=localStorage.getItem('pf-accent');var d=document.documentElement;if(t==='dark'||(!t&&d.dataset.defaultTheme==='dark')||(!t&&d.dataset.defaultTheme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches)){d.classList.add('dark')}else if(t==='light'){d.classList.remove('dark')}if(a){d.dataset.accent=a}}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const defaultDark = s.defaultTheme !== 'light';
  return (
    <html
      lang="en"
      className={`${sans.variable} ${mono.variable} ${defaultDark ? 'dark' : ''}`}
      data-accent={s.accent}
      data-default-theme={s.defaultTheme}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlash }} />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
