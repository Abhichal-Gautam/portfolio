import type { Metadata } from 'next';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { db } from '@/lib/db';
import { AdminPageHeader } from '@/components/admin/shell';
import { AdminForm } from '@/components/admin/action-form';
import { DeleteButton, Field } from '@/components/admin/form';
import {
  deleteSkillAction,
  deleteSkillCategoryAction,
  moveSkillAction,
  moveSkillCategoryAction,
  saveSkillAction,
  saveSkillCategoryAction,
} from '@/app/admin/actions/content';
import { slugify } from '@/lib/utils';

export const metadata: Metadata = { title: 'Skills' };
export const dynamic = 'force-dynamic';

export default async function AdminSkillsPage() {
  const categories = await db.skillCategory.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: { skills: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] } },
  });

  return (
    <div>
      <AdminPageHeader
        title="Skills & expertise"
        description="Group skills by what they do. Proficiency is optional and never auto-generated — leave it blank and no progress bar is shown."
      />

      <div className="space-y-4">
        {categories.map((category, categoryIndex) => (
          <section key={category.id} className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-semibold">{category.name}</h2>
                <p className="font-mono text-[10.5px] text-muted">
                  /{category.slug} · {category.skills.length} skills · order {category.sortOrder}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <form action={moveSkillCategoryAction}>
                  <input type="hidden" name="id" value={category.id} />
                  <input type="hidden" name="direction" value="up" />
                  <button type="submit" aria-label="Move category up" disabled={categoryIndex === 0} className="grid h-7 w-7 place-items-center rounded-md border text-muted disabled:opacity-30" style={{ borderColor: 'rgb(var(--line))' }}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                </form>
                <form action={moveSkillCategoryAction}>
                  <input type="hidden" name="id" value={category.id} />
                  <input type="hidden" name="direction" value="down" />
                  <button type="submit" aria-label="Move category down" disabled={categoryIndex === categories.length - 1} className="grid h-7 w-7 place-items-center rounded-md border text-muted disabled:opacity-30" style={{ borderColor: 'rgb(var(--line))' }}>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </form>
                <form action={deleteSkillCategoryAction}>
                  <input type="hidden" name="id" value={category.id} />
                  <DeleteButton label="Category" confirmText={`Delete "${category.name}"? Only possible when it has no skills.`} />
                </form>
              </div>
            </div>

            <details className="mt-3 rounded-lg border p-3" style={{ borderColor: 'rgb(var(--line))' }}>
              <summary className="cursor-pointer text-[12.5px] font-medium text-muted">Edit category / add skill</summary>
              <div className="mt-3 grid gap-4 lg:grid-cols-2">
                <AdminForm action={saveSkillCategoryAction} submitLabel="Update category">
                  <input type="hidden" name="id" value={category.id} />
                  <Field label="Name" name={`cat-${category.id}-name`} required>
                    <input id={`cat-${category.id}-name`} name="name" defaultValue={category.name} className="input" required />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Slug" name={`cat-${category.id}-slug`} required>
                      <input id={`cat-${category.id}-slug`} name="slug" defaultValue={category.slug} className="input" required />
                    </Field>
                    <Field label="Order" name={`cat-${category.id}-order`}>
                      <input id={`cat-${category.id}-order`} name="sortOrder" type="number" min={0} defaultValue={category.sortOrder} className="input" />
                    </Field>
                  </div>
                  <Field label="Description" name={`cat-${category.id}-desc`}>
                    <textarea id={`cat-${category.id}-desc`} name="description" rows={2} defaultValue={category.description} className="textarea" />
                  </Field>
                </AdminForm>

                <AdminForm action={saveSkillAction} submitLabel="Add skill">
                  <input type="hidden" name="categoryId" value={category.id} />
                  <input type="hidden" name="isVisible" value="on" />
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Skill name" name={`new-${category.id}-name`} required>
                      <input id={`new-${category.id}-name`} name="name" className="input" placeholder="Power Query" required />
                    </Field>
                    <Field label="Order" name={`new-${category.id}-order`}>
                      <input id={`new-${category.id}-order`} name="sortOrder" type="number" min={0} defaultValue={category.skills.length} className="input" />
                    </Field>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Level label" name={`new-${category.id}-level`} hint="Shown on hover, e.g. Working">
                      <input id={`new-${category.id}-level`} name="levelLabel" className="input" />
                    </Field>
                    <Field label="Proficiency %" name={`new-${category.id}-prof`} hint="Optional. Blank = no bar.">
                      <input id={`new-${category.id}-prof`} name="proficiency" type="number" min={0} max={100} className="input" placeholder="leave blank" />
                    </Field>
                  </div>
                </AdminForm>
              </div>
            </details>

            <ul className="mt-3 divide-y" style={{ borderColor: 'rgb(var(--line))' }}>
              {category.skills.map((skill, skillIndex) => (
                <li key={skill.id} className="py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-medium">
                        {skill.name}
                        {!skill.isVisible && <span className="ml-2 font-mono text-[10px] uppercase text-amber-500">hidden</span>}
                      </p>
                      <p className="font-mono text-[10.5px] text-muted">
                        {skill.proficiency === null ? 'no proficiency set' : `${skill.proficiency}%${skill.levelLabel ? ` · ${skill.levelLabel}` : ''}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <form action={moveSkillAction}>
                        <input type="hidden" name="id" value={skill.id} />
                        <input type="hidden" name="direction" value="up" />
                        <button type="submit" aria-label="Move skill up" disabled={skillIndex === 0} className="grid h-7 w-7 place-items-center rounded-md border text-muted disabled:opacity-30" style={{ borderColor: 'rgb(var(--line))' }}>
                          <ArrowUp className="h-3 w-3" />
                        </button>
                      </form>
                      <form action={moveSkillAction}>
                        <input type="hidden" name="id" value={skill.id} />
                        <input type="hidden" name="direction" value="down" />
                        <button type="submit" aria-label="Move skill down" disabled={skillIndex === category.skills.length - 1} className="grid h-7 w-7 place-items-center rounded-md border text-muted disabled:opacity-30" style={{ borderColor: 'rgb(var(--line))' }}>
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      </form>
                      <form action={deleteSkillAction}>
                        <input type="hidden" name="id" value={skill.id} />
                        <button type="submit" aria-label={`Delete ${skill.name}`} className="grid h-7 w-7 place-items-center rounded-md text-rose-500 hover:bg-rose-500/10">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </form>
                    </div>
                  </div>
                  <details className="mt-1.5">
                    <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-wider text-muted">edit</summary>
                    <div className="mt-2 rounded-lg border p-3" style={{ borderColor: 'rgb(var(--line))' }}>
                      <AdminForm action={saveSkillAction} submitLabel="Save skill" inline>
                        <input type="hidden" name="id" value={skill.id} />
                        <input type="hidden" name="categoryId" value={category.id} />
                        <div className="grid w-full gap-2 sm:grid-cols-5">
                          <Field label="Name" name={`s-${skill.id}-name`}>
                            <input id={`s-${skill.id}-name`} name="name" defaultValue={skill.name} className="input" />
                          </Field>
                          <Field label="Level" name={`s-${skill.id}-level`}>
                            <input id={`s-${skill.id}-level`} name="levelLabel" defaultValue={skill.levelLabel} className="input" />
                          </Field>
                          <Field label="Proficiency %" name={`s-${skill.id}-prof`}>
                            <input id={`s-${skill.id}-prof`} name="proficiency" type="number" min={0} max={100} defaultValue={skill.proficiency ?? ''} className="input" />
                          </Field>
                          <Field label="Order" name={`s-${skill.id}-order`}>
                            <input id={`s-${skill.id}-order`} name="sortOrder" type="number" defaultValue={skill.sortOrder} className="input" />
                          </Field>
                          <Field label="Visible" name={`s-${skill.id}-vis`}>
                            <label className="flex h-[42px] items-center gap-2 text-[12.5px]">
                              <input id={`s-${skill.id}-vis`} type="checkbox" name="isVisible" defaultChecked={skill.isVisible} className="h-4 w-4 accent-[rgb(var(--accent))]" />
                              shown
                            </label>
                          </Field>
                        </div>
                      </AdminForm>
                    </div>
                  </details>
                </li>
              ))}
              {category.skills.length === 0 && <li className="py-2 text-[13px] text-muted">No skills yet — add one above.</li>}
            </ul>
          </section>
        ))}

        <section className="card border-dashed p-4">
          <h2 className="flex items-center gap-2 text-[14px] font-semibold">
            <Plus className="h-4 w-4" /> New category
          </h2>
          <div className="mt-3">
            <AdminForm action={saveSkillCategoryAction} submitLabel="Create category">
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Name" name="newCategoryName" required>
                  <input id="newCategoryName" name="name" className="input" placeholder="SQL & Databases" required />
                </Field>
                <Field label="Slug" name="newCategorySlug" hint="lowercase-with-dashes">
                  <input id="newCategorySlug" name="slug" className="input" placeholder="sql-databases" />
                </Field>
                <Field label="Order" name="newCategoryOrder">
                  <input id="newCategoryOrder" name="sortOrder" type="number" min={0} defaultValue={categories.length} className="input" />
                </Field>
              </div>
              <Field label="Description" name="newCategoryDesc">
                <input id="newCategoryDesc" name="description" className="input" placeholder="What this group of skills is for" />
              </Field>
              <p className="hint">Leave the slug blank and it is generated from the name.</p>
            </AdminForm>
          </div>
        </section>
      </div>

      <p className="mt-4 text-[11.5px] text-muted">
        Tip: slugs are generated from names when omitted — {slugify('SQL & Databases')} is the shape used.
      </p>
    </div>
  );
}
