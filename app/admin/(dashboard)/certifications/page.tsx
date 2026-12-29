import type { Metadata } from 'next';
import Image from 'next/image';
import { Plus, Upload } from 'lucide-react';
import { db } from '@/lib/db';
import { AdminPageHeader } from '@/components/admin/shell';
import { AdminForm } from '@/components/admin/action-form';
import { DeleteButton, Field } from '@/components/admin/form';
import { deleteCertificationAction, saveCertificationAction } from '@/app/admin/actions/content';
import { uploadCertImageAction } from '@/app/admin/actions/media';

export const metadata: Metadata = { title: 'Certifications' };
export const dynamic = 'force-dynamic';

type CertRow = Awaited<ReturnType<typeof db.certification.findFirst>>;

function CertFields({ item }: { item?: CertRow }) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title" name="title" required>
          <input id="title" name="title" defaultValue={item?.title ?? ''} className="input" required />
        </Field>
        <Field label="Issuer" name="issuer" required>
          <input id="issuer" name="issuer" defaultValue={item?.issuer ?? ''} className="input" placeholder="Microsoft × PW" required />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Issue date" name="issueDate" hint="YYYY or YYYY-MM">
          <input id="issueDate" name="issueDate" defaultValue={item?.issueDate ?? ''} className="input" placeholder="2025-03" />
        </Field>
        <Field label="Credential ID" name="credentialId">
          <input id="credentialId" name="credentialId" defaultValue={item?.credentialId ?? ''} className="input" />
        </Field>
        <Field label="Verification URL" name="credentialUrl">
          <input id="credentialUrl" name="credentialUrl" type="url" defaultValue={item?.credentialUrl ?? ''} className="input" placeholder="https://…" />
        </Field>
      </div>
      <Field label="Description" name="description">
        <textarea id="description" name="description" rows={2} defaultValue={item?.description ?? ''} className="textarea" />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Order" name="sortOrder">
          <input id="sortOrder" name="sortOrder" type="number" min={0} defaultValue={item?.sortOrder ?? 0} className="input" />
        </Field>
        <Field label="Visible" name="isVisible">
          <label className="flex h-[42px] items-center gap-2 text-[12.5px]">
            <input id="isVisible" type="checkbox" name="isVisible" defaultChecked={item?.isVisible ?? true} className="h-4 w-4 accent-[rgb(var(--accent))]" /> published
          </label>
        </Field>
        <input type="hidden" name="imageUrl" value={item?.imageUrl ?? ''} />
      </div>
    </>
  );
}

export default async function AdminCertificationsPage() {
  const items = await db.certification.findMany({ orderBy: { sortOrder: 'asc' } });

  return (
    <div>
      <AdminPageHeader
        title="Certifications"
        description="Certificates with issuer, date and verification link. Only list what can be verified."
      />
      <div className="space-y-3">
        {items.map((item) => (
          <section key={item.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {item.imageUrl ? (
                  <Image src={item.imageUrl} alt="" width={56} height={40} className="h-10 w-auto rounded border object-cover" style={{ borderColor: 'rgb(var(--line))' }} />
                ) : (
                  <span className="grid h-10 w-14 place-items-center rounded border font-mono text-[9px] text-muted" style={{ borderColor: 'rgb(var(--line))' }}>
                    no image
                  </span>
                )}
                <div>
                  <h2 className="text-[14.5px] font-semibold">{item.title}</h2>
                  <p className="font-mono text-[10.5px] text-muted">
                    {item.issuer} · {item.issueDate || 'date pending'} · {item.isVisible ? 'published' : 'hidden'}
                  </p>
                </div>
              </div>
              <form action={deleteCertificationAction}>
                <input type="hidden" name="id" value={item.id} />
                <DeleteButton label="Delete" confirmText={`Delete "${item.title}"?`} />
              </form>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <details className="w-full">
                <summary className="cursor-pointer font-mono text-[10.5px] uppercase tracking-wider text-muted">edit</summary>
                <div className="mt-3">
                  <AdminForm action={saveCertificationAction} submitLabel="Save certification">
                    <input type="hidden" name="id" value={item.id} />
                    <CertFields item={item} />
                  </AdminForm>
                </div>
              </details>
              <details className="w-full">
                <summary className="flex cursor-pointer items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-muted">
                  <Upload className="h-3 w-3" /> upload certificate image
                </summary>
                <div className="mt-3">
                  <AdminForm action={uploadCertImageAction} submitLabel="Upload image">
                    <input type="hidden" name="id" value={item.id} />
                    <Field label="Image" name="file" hint="PNG, JPG or WEBP · max 8 MB">
                      <input id="file" name="file" type="file" accept="image/png,image/jpeg,image/webp" className="input !py-2" required />
                    </Field>
                  </AdminForm>
                </div>
              </details>
            </div>
          </section>
        ))}
        {items.length === 0 && <p className="text-[13px] text-muted">No certifications yet.</p>}
      </div>

      <section className="card mt-5 border-dashed p-4">
        <h2 className="flex items-center gap-2 text-[14px] font-semibold">
          <Plus className="h-4 w-4" /> Add certification
        </h2>
        <div className="mt-3">
          <AdminForm action={saveCertificationAction} submitLabel="Add certification" resetOnSuccess>
            <CertFields />
          </AdminForm>
        </div>
      </section>
    </div>
  );
}
