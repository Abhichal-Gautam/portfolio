import { Header } from '@/components/site/header';
import { Footer } from '@/components/site/footer';
import { BackToTop } from '@/components/site/back-to-top';
import { AnalyticsBeacon } from '@/components/site/analytics-beacon';
import { getProfile } from '@/lib/content';
import { getSettings } from '@/lib/settings';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, profile] = await Promise.all([getSettings(), getProfile()]);

  if (settings.maintenance.enabled) {
    return (
      <main className="grid min-h-screen place-items-center px-6">
        <div className="max-w-md text-center">
          <p className="eyebrow">Scheduled maintenance</p>
          <h1 className="mt-3 text-h2 font-semibold">{settings.siteName}</h1>
          <p className="mt-3 text-[14px] leading-relaxed text-muted">
            {settings.maintenance.message || 'The site is being updated. Please check back shortly.'}
          </p>
        </div>
      </main>
    );
  }

  return (
    <>
      <Header
        nav={settings.nav}
        siteName={settings.siteName}
        allowTheme={settings.allowThemeSwitch}
        allowAccent={settings.allowAccentSwitch}
        accent={settings.accent}
      />
      <noscript>
        {/* Without JavaScript the reveal transitions cannot run — show everything. */}
        <style>{`.reveal{opacity:1 !important;transform:none !important}`}</style>
      </noscript>
      <main id="main">{children}</main>
      <Footer
        siteName={settings.siteName}
        email={profile?.email ?? ''}
        linkedinUrl={profile?.linkedinUrl ?? ''}
        githubUrl={profile?.githubUrl ?? ''}
        location={profile?.location ?? ''}
        privacy={settings.privacyNotice}
        nav={settings.nav}
      />
      <BackToTop />
      <AnalyticsBeacon enabled={settings.analyticsEnabled} />
    </>
  );
}
