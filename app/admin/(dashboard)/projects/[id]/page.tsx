import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink, Trash2, Upload } from 'lucide-react';
import { db } from '@/lib/db';
import { AdminPageHeader } from '@/components/admin/shell';
import { AdminForm } from '@/components/admin/action-form';
import { DeleteButton, Field } from '@/components/admin/form';
import { deleteProjectAction, deleteProjectImageAction, saveProjectAction } from '@/app/admin/actions/content';
import { uploadProjectCoverAction, uploadProjectGalleryAction } from '@/app/admin/actions/media';
import { parseList } from '@/lib/utils';

export const metadata: Metadata = { title: 'Edit project' };
export const dynamic = 'force-dynamic';

const CATEGORIES = ['Business Intelligence', 'Data Analytics', 'Data Research', 'Web Development', 'Automation', 'Other'];

export default async function ProjectEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === 'new';
  const project = isNew ? null : await db.project.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: 'asc' } } } });
  if (!isNew && !project) notFound();

  return (
    <div>
      <Link href="/admin/projects" className="mb-4 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted hover:text-[rgb(var(--accent))]">
        <ArrowLeft className="h-3.5 w-3.5" /> All projects
      </Link>

      <AdminPageHeader
        title={isNew ? 'New project' : project!.title}
        description={isNew ? 'Start as a draft, publish when the case study is honest and complete.' : `Public URL: /projects/${project!.slug}`}
        action={
          project ? (
            <div className="flex items-center gap-2">
              {project.status === 'PUBLISHED' && (
                <Link href={`/projects/${project.slug}`} target="_blank" className="btn btn-ghost !min-h-9 !px-3 !py-1.5 !text-[12.5px]">
                  View live <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
              <form action={deleteProjectAction}>
                <input type="hidden" name="id" value={project.id} />
                <DeleteButton label="Delete project" confirmText={`Delete "${project.title}"?`} />
              </form>
            </div>
          ) : undefined
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="card p-4">
          <AdminForm action={saveProjectAction} submitLabel={isNew ? 'Create project' : 'Save project'}>
            {project && <input type="hidden" name="id" value={project.id} />}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Title" name="title" required>
                <input id="title" name="title" defaultValue={project?.title ?? ''} className="input" required />
              </Field>
              <Field label="Slug" name="slug" hint="lowercase-with-dashes" required>
                <input id="slug" name="slug" defaultValue={project?.slug ?? ''} className="input" required />
              </Field>
            </div>
            <Field label="Tagline" name="tagline" hint="One line shown under the title.">
              <input id="tagline" name="tagline" defaultValue={project?.tagline ?? ''} className="input" />
            </Field>
            <Field label="Summary" name="summary">
              <textarea id="summary" name="summary" rows={3} defaultValue={project?.summary ?? ''} className="textarea" />
            </Field>
            <Field label="Problem statement" name="problem">
              <textarea id="problem" name="problem" rows={3} defaultValue={project?.problem ?? ''} className="textarea" />
            </Field>
            <Field label="Objectives" name="objectives" hint="One per line.">
              <textarea id="objectives" name="objectives" rows={4} defaultValue={project ? parseList(project.objectives).join('\n') : ''} className="textarea" />
            </Field>
            <Field label="Methodology" name="methodology">
              <textarea id="methodology" name="methodology" rows={4} defaultValue={project?.methodology ?? ''} className="textarea" />
            </Field>
            <Field label="Key findings" name="keyFindings" hint="One per line. Leave blank until verified.">
              <textarea id="keyFindings" name="keyFindings" rows={3} defaultValue={project ? parseList(project.keyFindings).join('\n') : ''} className="textarea" />
            </Field>
            <Field label="Results" name="results" hint="Only verifiable outcomes — no invented statistics.">
              <textarea id="results" name="results" rows={3} defaultValue={project?.results ?? ''} className="textarea" />
            </Field>
            <Field label="Tools & technologies" name="tools" hint="Comma separated.">
              <input id="tools" name="tools" defaultValue={project?.tools ?? ''} className="input" placeholder="Excel, Power Query, Power BI" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Repository URL" name="repoUrl">
                <input id="repoUrl" name="repoUrl" type="url" defaultValue={project?.repoUrl ?? ''} className="input" placeholder="https://github.com/…" />
              </Field>
              <Field label="Live URL" name="liveUrl">
                <input id="liveUrl" name="liveUrl" type="url" defaultValue={project?.liveUrl ?? ''} className="input" placeholder="https://…" />
              </Field>
              <Field label="Docs URL" name="docUrl">
                <input id="docUrl" name="docUrl" type="url" defaultValue={project?.docUrl ?? ''} className="input" placeholder="https://…" />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <Field label="Category" name="category">
                <select id="category" name="category" defaultValue={project?.category ?? 'Business Intelligence'} className="select">
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Status" name="status">
                <select id="status" name="status" defaultValue={project?.status ?? 'DRAFT'} className="select">
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                </select>
              </Field>
              <Field label="Order" name="sortOrder">
                <input id="sortOrder" name="sortOrder" type="number" min={0} defaultValue={project?.sortOrder ?? 0} className="input" />
              </Field>
              <Field label="Featured" name="featured">
                <label className="flex h-[42px] items-center gap-2 text-[12.5px]">
                  <input id="featured" type="checkbox" name="featured" defaultChecked={project?.featured ?? false} className="h-4 w-4 accent-[rgb(var(--accent))]" /> pin first
                </label>
              </Field>
            </div>
            <input type="hidden" name="coverImage" value={project?.coverImage ?? ''} />
          </AdminForm>
        </div>

        <div className="space-y-4">
          <div className="card p-4">
            <h2 className="text-[14px] font-semibold">Cover image</h2>
            <div className="mt-3 aspect-[16/9] w-full overflow-hidden rounded-lg border" style={{ borderColor: 'rgb(var(--line))', background: 'rgb(var(--elevated))' }}>
              {project?.coverImage ? (
                <Image src={project.coverImage} alt="Current cover" width={640} height={360} className="h-full w-full object-cover" />
              ) : (
                <p className="grid h-full place-items-center font-mono text-[10.5px] uppercase tracking-wider text-muted">no cover yet</p>
              )}
            </div>
            {project ? (
              <div className="mt-3">
                <AdminForm action={uploadProjectCoverAction} submitLabel="Upload cover">
                  <input type="hidden" name="projectId" value={project.id} />
                  <Field label="Image file" name="cover" hint="PNG, JPG or WEBP · max 8 MB">
                    <input id="cover" name="file" type="file" accept="image/png,image/jpeg,image/webp" className="input !py-2" required />
                  </Field>
                </AdminForm>
              </div>
            ) : (
              <p className="mt-3 text-[12px] text-muted">Save the project first, then upload a cover.</p>
            )}
          </div>

          {project && (
            <div className="card p-4">
              <h2 className="text-[14px] font-semibold">Screenshots</h2>
              <ul className="mt-3 space-y-2">
                {project.images.map((image) => (
                  <li key={image.id} className="flex items-center gap-2 rounded-lg border p-2" style={{ borderColor: 'rgb(var(--line))' }}>
                    <Image src={image.url} alt={image.alt || 'screenshot'} width={64} height={40} className="h-10 w-16 rounded object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px]">{image.caption || image.alt || 'Untitled screenshot'}</p>
                    </div>
                    <form action={deleteProjectImageAction}>
                      <input type="hidden" name="id" value={image.id} />
                      <button type="submit" aria-label="Delete screenshot" className="grid h-7 w-7 place-items-center rounded text-rose-500 hover:bg-rose-500/10">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </li>
                ))}
                {project.images.length === 0 && <li className="text-[12.5px] text-muted">No screenshots yet.</li>}
              </ul>

              <div className="mt-3 border-t pt-3" style={{ borderColor: 'rgb(var(--line))' }}>
                <AdminForm action={uploadProjectGalleryAction} submitLabel="Add screenshot">
                  <input type="hidden" name="projectId" value={project.id} />
                  <Field label="Image file" name="gallery" hint="PNG, JPG or WEBP">
                    <input id="gallery" name="file" type="file" accept="image/png,image/jpeg,image/webp" className="input !py-2" required />
                  </Field>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Alt text" name="alt">
                      <input id="alt" name="alt" className="input" placeholder="Sales dashboard overview" />
                    </Field>
                    <Field label="Caption" name="caption">
                      <input id="caption" name="caption" className="input" placeholder="Optional caption" />
                    </Field>
                  </div>
                </AdminForm>
              </div>
            </div>
          )}

          <div className="card p-4">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold">
              <Upload className="h-4 w-4" /> Publishing rules
            </h2>
            <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-muted">
              <li>· Draft projects never appear in navigation, sitemap or project lists.</li>
              <li>· Key findings and results render only when you fill them in — empty means “not published”, not zero.</li>
              <li>· Cover images are validated by file signature, not file extension.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
