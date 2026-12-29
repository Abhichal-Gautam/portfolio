import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { db } from '@/lib/db';
import { AdminPageHeader } from '@/components/admin/shell';
import { StatusBadge } from '@/components/ui/status-badge';
import { deleteProjectAction } from '@/app/admin/actions/content';
import { formatDateTime } from '@/lib/utils';
import { DeleteButton } from '@/components/admin/form';

export const metadata: Metadata = { title: 'Projects' };
export const dynamic = 'force-dynamic';

export default async function AdminProjectsPage() {
  const projects = await db.project.findMany({
    orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }],
    include: { _count: { select: { images: true } } },
  });

  return (
    <div>
      <AdminPageHeader
        title="Projects"
        description="Unlimited case studies. Drafts stay invisible on the public site until published."
        action={
          <Link href="/admin/projects/new" className="btn btn-primary !min-h-9 !px-3 !py-1.5 !text-[12.5px]">
            <Plus className="h-3.5 w-3.5" /> New project
          </Link>
        }
      />

      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Title</th>
              <th>Status</th>
              <th>Views</th>
              <th>Images</th>
              <th>Updated</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.id}>
                <td>
                  <Link href={`/admin/projects/${project.id}`} className="font-medium hover:text-[rgb(var(--accent))]">
                    {project.title}
                  </Link>
                  <p className="font-mono text-[10.5px] text-muted">/{project.slug}</p>
                </td>
                <td>
                  <StatusBadge tone={project.status === 'PUBLISHED' ? 'success' : 'warning'}>
                    {project.status}
                    {project.featured ? ' · featured' : ''}
                  </StatusBadge>
                </td>
                <td className="font-mono text-[12px]">{project.viewCount}</td>
                <td className="font-mono text-[12px]">{project._count.images}</td>
                <td className="font-mono text-[11px] text-muted">{formatDateTime(project.updatedAt)}</td>
                <td>
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/admin/projects/${project.id}`} aria-label={`Edit ${project.title}`} className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-elevated">
                      <Pencil className="h-3.5 w-3.5" />
                    </Link>
                    {project.status === 'PUBLISHED' && (
                      <Link href={`/projects/${project.slug}`} target="_blank" aria-label="View public page" className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-elevated">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    )}
                    <form action={deleteProjectAction}>
                      <input type="hidden" name="id" value={project.id} />
                      <DeleteButton label="" confirmText={`Delete "${project.title}"? This also removes its images.`} />
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {projects.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[13px] text-muted">
                  No projects yet. <Link href="/admin/projects/new" className="underline">Create the first one</Link>.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-muted">
        <Trash2 className="h-3 w-3" /> Deleting a project also deletes its uploaded images and its per-project view records.
      </p>
    </div>
  );
}
