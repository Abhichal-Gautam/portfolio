import type { Metadata } from 'next';
import { Plus } from 'lucide-react';
import { db } from '@/lib/db';
import { AdminPageHeader } from '@/components/admin/shell';
import { AdminForm } from '@/components/admin/action-form';
import { DeleteButton, Field } from '@/components/admin/form';
import { deleteExperienceAction, saveExperienceAction } from '@/app/admin/actions/content';
import { dateRange, parseList } from '@/lib/utils';

export const metadata: Metadata = { title: 'Experience' };
export const dynamic = 'force-dynamic';

function ExperienceFields({ item }: { item?: Awaited<ReturnType<typeof db.experience.findFirst>> }) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Company" name="company" required>
          <input id="company" name="company" defaultValue={item?.company ?? ''} className="input" required />
        </Field>
        <Field label="Role / designation" name="role" required>
          <input id="role" name="role" defaultValue={item?.role ?? ''} className="input" required />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="Type" name="employment">
          <input id="employment" name="employment" defaultValue={item?.employment ?? 'Internship'} className="input" />
        </Field>
        <Field label="Location" name="location">
          <input id="location" name="location" defaultValue={item?.location ?? ''} className="input" placeholder="Agra, India" />
        </Field>
        <Field label="Start" name="startDate" hint="YYYY-MM" error={undefined}>
          <input id="startDate" name="startDate" defaultValue={item?.startDate ?? ''} className="input" placeholder="2025-06" />
        </Field>
        <Field label="End" name="endDate" hint="YYYY-MM or blank">
          <input id="endDate" name="endDate" defaultValue={item?.endDate ?? ''} className="input" placeholder="2025-09" />
        </Field>
      </div>
      <Field label="Summary" name="summary" hint="Only verified responsibilities — leave blank until confirmed.">
        <textarea id="summary" name="summary" rows={3} defaultValue={item?.summary ?? ''} className="textarea" />
      </Field>
      <Field label="Highlights" name="highlights" hint="One per line. These render as bullets.">
        <textarea id="highlights" name="highlights" rows={3} defaultValue={item ? parseList(item.highlights).join('\n') : ''} className="textarea" />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Order" name="sortOrder">
          <input id="sortOrder" name="sortOrder" type="number" min={0} defaultValue={item?.sortOrder ?? 0} className="input" />
        </Field>
        <Field label="Currently here" name="isCurrent">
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

export default async function AdminExperiencePage() {
  const items = await db.experience.findMany({ orderBy: [{ sortOrder: 'asc' }, { startDate: 'desc' }] });

  return (
    <div>
      <AdminPageHeader
        title="Experience"
        description="Each entry is a timeline row on the homepage. Dates are optional — an empty date shows 'dates pending' rather than a guess."
      />

      <div className="space-y-3">
        {items.map((item) => (
          <section key={item.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-[14.5px] font-semibold">
                  {item.role} · <span className="text-muted">{item.company}</span>
                </h2>
                <p className="font-mono text-[10.5px] text-muted">
                  {dateRange(item.startDate, item.endDate, item.isCurrent) || 'dates pending'} · {item.isVisible ? 'published' : 'hidden'} · order {item.sortOrder}
                </p>
              </div>
              <form action={deleteExperienceAction}>
                <input type="hidden" name="id" value={item.id} />
                <DeleteButton label="Delete" confirmText={`Delete the ${item.role} entry at ${item.company}?`} />
              </form>
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer font-mono text-[10.5px] uppercase tracking-wider text-muted">edit entry</summary>
              <div className="mt-3">
                <AdminForm action={saveExperienceAction} submitLabel="Save entry">
                  <input type="hidden" name="id" value={item.id} />
                  <ExperienceFields item={item} />
                </AdminForm>
              </div>
            </details>
          </section>
        ))}
        {items.length === 0 && <p className="text-[13px] text-muted">No experience entries yet.</p>}
      </div>

      <section className="card mt-5 border-dashed p-4">
        <h2 className="flex items-center gap-2 text-[14px] font-semibold">
          <Plus className="h-4 w-4" /> Add experience
        </h2>
        <div className="mt-3">
          <AdminForm action={saveExperienceAction} submitLabel="Add entry" resetOnSuccess>
            <ExperienceFields />
          </AdminForm>
        </div>
      </section>
    </div>
  );
}
