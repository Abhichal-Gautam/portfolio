import type { Metadata } from 'next';
import { FileText, Upload, Star, Trash2, Download } from 'lucide-react';
import { db } from '@/lib/db';
import { AdminPageHeader } from '@/components/admin/shell';
import { AdminForm } from '@/components/admin/action-form';
import { DeleteButton, Field } from '@/components/admin/form';
import { activateResumeAction, deleteResumeAction, uploadResumeAction } from '@/app/admin/actions/resume';
import { StatusBadge } from '@/components/ui/status-badge';
import { formatDateTime } from '@/lib/utils';
import { publicUrl } from '@/lib/storage';

export const metadata: Metadata = { title: 'Resume' };
export const dynamic = 'force-dynamic';

export default async function AdminResumePage() {
  const versions = await db.resumeFile.findMany({ orderBy: { uploadedAt: 'desc' } });
  const active = versions.find((v) => v.isActive);

  return (
    <div>
      <AdminPageHeader
        title="Resume versions"
        description="One version is public at a time. Uploading a new PDF and publishing it updates every download link on the site instantly."
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <div className="card p-4">
          <h2 className="flex items-center gap-2 text-[14px] font-semibold">
            <Upload className="h-4 w-4" /> Upload a new version
          </h2>
          <div className="mt-3">
            <AdminForm action={uploadResumeAction} submitLabel="Upload PDF">
              <Field label="PDF file" name="file" hint="Max 8 MB. Validated by file signature." required>
                <input id="file" name="file" type="file" accept="application/pdf" className="input !py-2" required />
              </Field>
              <Field label="Label" name="label" hint="Internal name, e.g. Resume — Data Analytics">
                <input id="label" name="label" className="input" placeholder="Resume — Data Analytics" />
              </Field>
              <Field label="Publish immediately" name="publish">
                <label className="flex items-center gap-2 text-[12.5px]">
                  <input id="publish" type="checkbox" name="publish" defaultChecked className="h-4 w-4 accent-[rgb(var(--accent))]" />
                  Make this the live download
                </label>
              </Field>
            </AdminForm>
          </div>

          {active ? (
            <div className="mt-4 rounded-lg border p-3" style={{ borderColor: 'rgb(var(--accent) / 0.35)', background: 'rgb(var(--accent) / 0.06)' }}>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Currently live</p>
              <p className="mt-1 text-[13.5px] font-medium">{active.label} · v{active.version}</p>
              <p className="font-mono text-[10.5px] text-muted">
                {active.downloads} downloads · {formatDateTime(active.uploadedAt)}
              </p>
              <a href="/api/resume/download" className="btn btn-ghost mt-2 !min-h-8 !px-3 !py-1.5 !text-[12px]">
                <Download className="h-3 w-3" /> Test download
              </a>
            </div>
          ) : (
            <p className="mt-4 rounded-lg border border-dashed px-3 py-2.5 text-[12.5px] text-amber-500" style={{ borderColor: 'rgb(245 158 11 / 0.35)' }}>
              No resume is published — the site shows an honest “not uploaded yet” state instead of a broken button.
            </p>
          )}
        </div>

        <div className="card p-4">
          <h2 className="text-[14px] font-semibold">Version history</h2>
          <ul className="mt-3 divide-y" style={{ borderColor: 'rgb(var(--line))' }}>
            {versions.map((version) => (
              <li key={version.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-[13.5px] font-medium">
                    <FileText className="h-3.5 w-3.5 text-muted" /> {version.label} · v{version.version}
                  </p>
                  <p className="font-mono text-[10.5px] text-muted">
                    {version.fileName} · {(version.sizeBytes / 1024).toFixed(0)} KB · {formatDateTime(version.uploadedAt)} · {version.downloads} downloads
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {version.isActive ? (
                    <StatusBadge tone="success">live</StatusBadge>
                  ) : (
                    <>
                      <form action={activateResumeAction}>
                        <input type="hidden" name="id" value={version.id} />
                        <button type="submit" className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[12px] text-muted hover:bg-elevated">
                          <Star className="h-3.5 w-3.5" /> Publish
                        </button>
                      </form>
                      <form action={deleteResumeAction}>
                        <input type="hidden" name="id" value={version.id} />
                        <DeleteButton label="" confirmText="Delete this archived version permanently?" />
                      </form>
                    </>
                  )}
                  <a href={publicUrl(version.storedPath)} target="_blank" rel="noopener noreferrer" aria-label="Open PDF" className="grid h-7 w-7 place-items-center rounded text-muted hover:bg-elevated">
                    <Download className="h-3.5 w-3.5" />
                  </a>
                </div>
              </li>
            ))}
            {versions.length === 0 && <li className="py-3 text-[13px] text-muted">No versions uploaded yet.</li>}
          </ul>
          <p className="mt-3 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted">
            <Trash2 className="mt-0.5 h-3 w-3 shrink-0" />
            Older versions stay private — they are never linked from the public site and can be deleted individually.
          </p>
        </div>
      </div>
    </div>
  );
}
