import type { Metadata } from 'next';
import Image from 'next/image';
import { db } from '@/lib/db';
import { AdminPageHeader } from '@/components/admin/shell';
import { AdminForm } from '@/components/admin/action-form';
import { Field } from '@/components/admin/form';
import { saveProfileAction } from '@/app/admin/actions/content';
import { uploadProfilePhotoAction } from '@/app/admin/actions/media';

export const metadata: Metadata = { title: 'Profile & About' };
export const dynamic = 'force-dynamic';

export default async function AdminProfilePage() {
  const profile = await db.profile.findUnique({ where: { id: 'main' } });

  return (
    <div>
      <AdminPageHeader
        title="Profile & About"
        description="Every word in the hero, about section and contact block comes from here. Empty fields are hidden, never replaced with invented copy."
      />

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="card p-4">
          <AdminForm action={saveProfileAction} submitLabel="Save profile">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name" name="fullName" required>
                <input id="fullName" name="fullName" defaultValue={profile?.fullName ?? ''} className="input" required />
              </Field>
              <Field label="Location" name="location">
                <input id="location" name="location" defaultValue={profile?.location ?? ''} className="input" />
              </Field>
            </div>
            <Field label="Headline" name="headline" hint="Used in structured data and page metadata.">
              <input id="headline" name="headline" defaultValue={profile?.headline ?? ''} className="input" />
            </Field>
            <Field label="Hero subheadline" name="subheadline" hint="One or two sentences under the hero title.">
              <textarea id="subheadline" name="subheadline" rows={2} defaultValue={profile?.subheadline ?? ''} className="textarea" />
            </Field>
            <Field label="Short intro" name="intro">
              <textarea id="intro" name="intro" rows={2} defaultValue={profile?.intro ?? ''} className="textarea" />
            </Field>
            <Field label="About — introduction" name="aboutIntro">
              <textarea id="aboutIntro" name="aboutIntro" rows={3} defaultValue={profile?.aboutIntro ?? ''} className="textarea" />
            </Field>
            <Field label="About — career journey" name="aboutJourney">
              <textarea id="aboutJourney" name="aboutJourney" rows={3} defaultValue={profile?.aboutJourney ?? ''} className="textarea" />
            </Field>
            <Field label="Working philosophy" name="philosophy" hint="Rendered as a pull quote.">
              <textarea id="philosophy" name="philosophy" rows={3} defaultValue={profile?.philosophy ?? ''} className="textarea" />
            </Field>
            <Field label="Interests" name="interests" hint="One per line — shown as chips.">
              <textarea id="interests" name="interests" rows={4} defaultValue={profile?.interests ?? ''} className="textarea" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Public email" name="email" required>
                <input id="email" name="email" type="email" defaultValue={profile?.email ?? ''} className="input" required />
              </Field>
              <Field label="Phone (optional, not displayed)" name="phone">
                <input id="phone" name="phone" defaultValue={profile?.phone ?? ''} className="input" />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="LinkedIn URL" name="linkedinUrl">
                <input id="linkedinUrl" name="linkedinUrl" type="url" defaultValue={profile?.linkedinUrl ?? ''} className="input" />
              </Field>
              <Field label="GitHub URL" name="githubUrl" hint="Hidden from the site until set.">
                <input id="githubUrl" name="githubUrl" type="url" defaultValue={profile?.githubUrl ?? ''} className="input" placeholder="https://github.com/…" />
              </Field>
              <Field label="Other social URL" name="twitterUrl">
                <input id="twitterUrl" name="twitterUrl" type="url" defaultValue={profile?.twitterUrl ?? ''} className="input" />
              </Field>
            </div>
            <Field label="Availability line" name="availability">
              <input id="availability" name="availability" defaultValue={profile?.availability ?? ''} className="input" />
            </Field>
            <input type="hidden" name="photoUrl" value={profile?.photoUrl ?? ''} />
            <input type="hidden" name="yearsLabel" value={profile?.yearsLabel ?? ''} />
          </AdminForm>
        </div>

        <div className="space-y-4">
          <div className="card p-4">
            <h2 className="text-[14px] font-semibold">Profile photograph</h2>
            <div className="mt-3 aspect-[4/3] overflow-hidden rounded-lg border" style={{ borderColor: 'rgb(var(--line))', background: 'rgb(var(--elevated))' }}>
              {profile?.photoUrl ? (
                <Image src={profile.photoUrl} alt="Current portrait" width={480} height={360} className="h-full w-full object-cover" />
              ) : (
                <p className="grid h-full place-items-center font-mono text-[10.5px] uppercase tracking-wider text-muted">no photo yet</p>
              )}
            </div>
            <div className="mt-3">
              <AdminForm action={uploadProfilePhotoAction} submitLabel="Upload photo">
                <Field label="Image file" name="photo" hint="PNG, JPG or WEBP · max 8 MB">
                  <input id="photo" name="file" type="file" accept="image/png,image/jpeg,image/webp" className="input !py-2" required />
                </Field>
              </AdminForm>
            </div>
          </div>

          <div className="card p-4">
            <h2 className="text-[14px] font-semibold">Copy rules in force</h2>
            <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-muted">
              <li>· Nothing here is auto-filled from a template.</li>
              <li>· Empty fields collapse the surrounding block on the public site.</li>
              <li>· Social links appear only when a URL exists — no dead icons.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
