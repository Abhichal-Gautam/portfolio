import type { Metadata } from 'next';
import { KeyRound, Palette, Search, Share2, ShieldCheck, Sliders } from 'lucide-react';
import { getSettings, ACCENTS } from '@/lib/settings';
import { AdminPageHeader } from '@/components/admin/shell';
import { AdminForm } from '@/components/admin/action-form';
import { Field } from '@/components/admin/form';
import { saveSettingsAction } from '@/app/admin/actions/content';
import { PasswordForm } from '@/components/admin/password-form';
import { db } from '@/lib/db';
import { formatDateTime } from '@/lib/utils';

export const metadata: Metadata = { title: 'Settings' };
export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const [settings, sessions] = await Promise.all([
    getSettings(),
    db.session.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
  ]);

  const sectionLabels: Record<string, string> = {
    hero: 'Hero',
    metrics: 'Capability strip',
    about: 'About',
    skills: 'Skills',
    experience: 'Experience',
    work: 'Projects',
    education: 'Education',
    certifications: 'Certifications',
    resume: 'Resume block',
    contact: 'Contact',
  };

  return (
    <div>
      <AdminPageHeader
        title="Website settings"
        description="Design, navigation, SEO, social links, section visibility and security. Changes go live on save."
      />

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <AdminForm action={saveSettingsAction} submitLabel="Save & publish settings">
          <section className="card p-4">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold">
              <Sliders className="h-4 w-4" /> Identity
            </h2>
            <div className="mt-3 grid gap-3">
              <Field label="Site name" name="siteName" required>
                <input id="siteName" name="siteName" defaultValue={settings.siteName} className="input" required />
              </Field>
              <Field label="Site description" name="siteDescription" hint="Used as the default meta description.">
                <textarea id="siteDescription" name="siteDescription" rows={2} defaultValue={settings.siteDescription} className="textarea" />
              </Field>
            </div>
          </section>

          <section className="card p-4">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold">
              <Palette className="h-4 w-4" /> Theme & accent
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Accent colour" name="accent">
                <select id="accent" name="accent" defaultValue={settings.accent} className="select">
                  {Object.entries(ACCENTS).map(([key, value]) => (
                    <option key={key} value={key}>{value.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Default theme" name="defaultTheme">
                <select id="defaultTheme" name="defaultTheme" defaultValue={settings.defaultTheme} className="select">
                  <option value="dark">Dark</option>
                  <option value="light">Light</option>
                  <option value="system">Follow system</option>
                </select>
              </Field>
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              <label className="flex items-center gap-2 text-[12.5px]">
                <input type="checkbox" name="allowThemeSwitch" defaultChecked={settings.allowThemeSwitch} className="h-4 w-4 accent-[rgb(var(--accent))]" />
                Visitors may switch light/dark
              </label>
              <label className="flex items-center gap-2 text-[12.5px]">
                <input type="checkbox" name="allowAccentSwitch" defaultChecked={settings.allowAccentSwitch} className="h-4 w-4 accent-[rgb(var(--accent))]" />
                Visitors may switch accent
              </label>
            </div>
            <div className="mt-3 flex items-center gap-2">
              {Object.entries(ACCENTS).map(([key, value]) => (
                <span key={key} className="h-6 w-6 rounded-full ring-1 ring-black/10" style={{ background: value.swatch }} title={value.label} />
              ))}
            </div>
          </section>

          <section className="card p-4">
            <h2 className="text-[14px] font-semibold">Sections</h2>
            <p className="mt-1 text-[12px] text-muted">Turn a section off to hide it everywhere without deleting content.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {Object.entries(settings.sections).map(([key, enabled]) => (
                <label key={key} className="flex items-center gap-2 text-[12.5px]">
                  <input type="checkbox" name={`section_${key}`} defaultChecked={enabled} className="h-4 w-4 accent-[rgb(var(--accent))]" />
                  {sectionLabels[key] ?? key}
                </label>
              ))}
            </div>
          </section>

          <section className="card p-4">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold">
              <Share2 className="h-4 w-4" /> Navigation & social links
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field
                label="Navigation"
                name="nav"
                hint={'One per line: Label | /href | on/off'}
              >
                <textarea
                  id="nav"
                  name="nav"
                  rows={7}
                  defaultValue={settings.nav.map((item) => `${item.label} | ${item.href} | ${item.enabled ? 'on' : 'off'}`).join('\n')}
                  className="textarea font-mono !text-[12px]"
                />
              </Field>
              <Field label="Social links" name="socials" hint={'One per line: Label | URL | on/off'}>
                <textarea
                  id="socials"
                  name="socials"
                  rows={7}
                  defaultValue={settings.socials.map((item) => `${item.label} | ${item.url} | ${item.enabled ? 'on' : 'off'}`).join('\n')}
                  className="textarea font-mono !text-[12px]"
                />
              </Field>
            </div>
          </section>

          <section className="card p-4">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold">
              <Search className="h-4 w-4" /> SEO
            </h2>
            <div className="mt-3 grid gap-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Title template" name="titleTemplate" hint="%s is replaced by the page title.">
                  <input id="titleTemplate" name="titleTemplate" defaultValue={settings.seo.titleTemplate} className="input" />
                </Field>
                <Field label="Canonical base URL" name="canonicalBase" hint="No trailing slash.">
                  <input id="canonicalBase" name="canonicalBase" defaultValue={settings.seo.canonicalBase} className="input" />
                </Field>
              </div>
              <Field label="Keywords" name="keywords" hint="Comma separated.">
                <input id="keywords" name="keywords" defaultValue={settings.seo.keywords} className="input" />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Open Graph image URL" name="ogImage" hint="Absolute URL or /api/media path.">
                  <input id="ogImage" name="ogImage" defaultValue={settings.seo.ogImage} className="input" />
                </Field>
                <Field label="Twitter handle" name="twitterHandle">
                  <input id="twitterHandle" name="twitterHandle" defaultValue={settings.seo.twitterHandle} className="input" placeholder="@handle" />
                </Field>
              </div>
            </div>
          </section>

          <section className="card p-4">
            <h2 className="text-[14px] font-semibold">Privacy, maintenance & analytics</h2>
            <div className="mt-3 grid gap-3">
              <label className="flex items-center gap-2 text-[12.5px]">
                <input type="checkbox" name="privacyEnabled" defaultChecked={settings.privacyNotice.enabled} className="h-4 w-4 accent-[rgb(var(--accent))]" />
                Show privacy &amp; cookies notice in the footer
              </label>
              <Field label="Privacy text" name="privacyText">
                <textarea id="privacyText" name="privacyText" rows={3} defaultValue={settings.privacyNotice.text} className="textarea" />
              </Field>
              <label className="flex items-center gap-2 text-[12.5px]">
                <input type="checkbox" name="analyticsEnabled" defaultChecked={settings.analyticsEnabled} className="h-4 w-4 accent-[rgb(var(--accent))]" />
                Collect first-party analytics
              </label>
              <label className="flex items-center gap-2 text-[12.5px]">
                <input type="checkbox" name="maintenanceEnabled" defaultChecked={settings.maintenance.enabled} className="h-4 w-4 accent-[rgb(var(--accent))]" />
                Maintenance mode (public site shows a notice)
              </label>
              <Field label="Maintenance message" name="maintenanceMessage">
                <input id="maintenanceMessage" name="maintenanceMessage" defaultValue={settings.maintenance.message} className="input" />
              </Field>
            </div>
          </section>
        </AdminForm>

        <div className="space-y-4">
          <div className="card p-4">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold">
              <KeyRound className="h-4 w-4" /> Change password
            </h2>
            <div className="mt-3">
              <PasswordForm />
            </div>
          </div>

          <div className="card p-4">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold">
              <ShieldCheck className="h-4 w-4" /> Active sessions
            </h2>
            <ul className="mt-3 space-y-2 font-mono text-[11px] text-muted">
              {sessions.map((session) => (
                <li key={session.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">{session.userAgent?.slice(0, 32) || 'unknown device'}</span>
                  <span className="shrink-0">{formatDateTime(session.createdAt)}</span>
                </li>
              ))}
              {sessions.length === 0 && <li>No active sessions.</li>}
            </ul>
            <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
              Sessions are stored hashed in the database and expire after 7 days. Changing the password revokes every
              other session.
            </p>
          </div>

          <div className="card p-4">
            <h2 className="text-[14px] font-semibold">Payments</h2>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Not implemented, deliberately. This portfolio sells nothing, so no checkout code ships. The reasoning and
              the upgrade path are documented in <code className="font-mono">docs/PAYMENTS.md</code>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
