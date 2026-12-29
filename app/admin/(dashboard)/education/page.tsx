import type { Metadata } from 'next';
import { Plus } from 'lucide-react';
import { db } from '@/lib/db';
import { AdminPageHeader } from '@/components/admin/shell';
import { AdminForm } from '@/components/admin/action-form';
import { DeleteButton, Field } from '@/components/admin/form';
import { deleteEducationAction, saveEducationAction } from '@/app/admin/actions/content';

export const metadata: Metadata = { title: 'Education' };
export const dynamic = 'force-dynamic';

type EducationRow = Awaited<ReturnType<typeof db.education.findFirst>>;

function EducationFields({ item }: { item?: EducationRow }) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Institution" name="institution" required>
          <input id="institution" name="institution" defaultValue={item?.institution ?? ''} className="input" required />
        </Field>
        <Field label="Degree" name="degree" required>
          <input id="degree" name="degree" defaultValue={item?.degree ?? ''} className="input" placeholder="Bachelor of Computer Applications (BCA)" required />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="Field" name="field">
          <input id="field" name="field" defaultValue={item?.field ?? ''} className="input" />
        </Field>
        <Field label="Start year" name="startYear" hint="YYYY">
          <input id="startYear" name="startYear" defaultValue={item?.startYear ?? ''} className="input" placeholder="2023" />
        </Field>
        <Field label="End year" name="endYear" hint="YYYY">
          <input id="endYear" name="endYear" defaultValue={item?.endYear ?? ''} className="input" placeholder="2026" />
        </Field>
        <Field label="Grade" name="grade">
          <input id="grade" name="grade" defaultValue={item?.grade ?? ''} className="input" />
        </Field>
      </div>
      <Field label="Description" name="description">
        <textarea id="description" name="description" rows={2} defaultValue={item?.description ?? ''} className="textarea" />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Order" name="sortOrder">
          <input id="sortOrder" name="sortOrder" type="number" min={0} defaultValue={item?.sortOrder ?? 0} className="input" />
        </Field>
        <Field label="In progress" name="isCurrent">
          <label className="flex h-[42px] items-center gap-2 text-[12.5px]">
            <input id="isCurrent" type="checkbox" name="isCurrent" defaultChecked={item?.isCurrent ?? false} className="h-4 w-4 accent-[rgb(var(--accent))]" /> yes
          </label>
        </Field>
        <Field label="Visible" name="isVisible">
          <label className="flex h-[42px] items-center gap-2 text-[12.5px]">
            <input id="isVisible" type="checkbox" name="isVisible" defaultChecked={item?.isVisible ?? true} className="h-4 w-4 accent-[rgb(var(--accent))]" /> published
          </label>
        </Field>
      </div>
    </>
  );
}

export default async function AdminEducationPage() {
  const items = await db.education.findMany({ orderBy: { sortOrder: 'asc' } });

  return (
    <div>
      <AdminPageHeader title="Education" description="Academic qualifications shown on the homepage and in the education section." />
      <div className="space-y-3">
        {items.map((item) => (
          <section key={item.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-[14.5px] font-semibold">{item.degree}</h2>
                <p className="font-mono text-[10.5px] text-muted">
                  {item.institution} · {item.startYear || '—'}–{item.isCurrent ? 'present' : item.endYear || '—'} · {item.isVisible ? 'published' : 'hidden'}
                </p>
              </div>
              <form action={deleteEducationAction}>
                <input type="hidden" name="id" value={item.id} />
                <DeleteButton label="Delete" confirmText={`Delete "${item.degree}"?`} />
              </form>
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer font-mono text-[10.5px] uppercase tracking-wider text-muted">edit entry</summary>
              <div className="mt-3">
                <AdminForm action={saveEducationAction} submitLabel="Save entry">
                  <input type="hidden" name="id" value={item.id} />
                  <EducationFields item={item} />
                </AdminForm>
              </div>
            </details>
          </section>
        ))}
        {items.length === 0 && <p className="text-[13px] text-muted">No education entries yet.</p>}
      </div>

      <section className="card mt-5 border-dashed p-4">
        <h2 className="flex items-center gap-2 text-[14px] font-semibold">
          <Plus className="h-4 w-4" /> Add education
        </h2>
        <div className="mt-3">
          <AdminForm action={saveEducationAction} submitLabel="Add entry" resetOnSuccess>
            <EducationFields />
          </AdminForm>
        </div>
      </section>
    </div>
  );
}
