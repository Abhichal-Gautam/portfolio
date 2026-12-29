import { Reveal } from '@/components/ui/reveal';
import type { Skill, SkillCategory } from '@prisma/client';

type CategoryWithSkills = SkillCategory & { skills: Skill[] };

export function SkillsGrid({ categories }: { categories: CategoryWithSkills[] }) {
  const populated = categories.filter((c) => c.skills.length > 0);
  if (!populated.length) return null;

  return (
    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {populated.map((category, i) => (
        <Reveal key={category.id} delay={i * 60} as="article">
          <div className="card card-hover h-full p-5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-[15px] font-semibold tracking-tight">{category.name}</h3>
              <span className="font-mono text-[10px] text-muted">{String(i + 1).padStart(2, '0')}</span>
            </div>
            {category.description && (
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{category.description}</p>
            )}
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {category.skills.map((skill) => (
                <li key={skill.id}>
                  <span className="chip normal-case tracking-normal">{skill.name}</span>
                </li>
              ))}
            </ul>

            {/* Proficiency bars render ONLY when the owner has explicitly configured a value. */}
            {category.skills.some((s) => typeof s.proficiency === 'number') && (
              <ul className="mt-5 space-y-3">
                {category.skills
                  .filter((s) => typeof s.proficiency === 'number')
                  .map((skill) => (
                    <li key={`${skill.id}-bar`}>
                      <div className="flex items-baseline justify-between gap-2 text-[12px]">
                        <span className="text-muted">{skill.name}</span>
                        <span className="font-mono text-[10.5px] text-muted">
                          {skill.levelLabel || `${skill.proficiency}%`}
                        </span>
                      </div>
                      <div className="mt-1 h-1 overflow-hidden rounded-full" style={{ background: 'rgb(var(--line))' }}>
                        <div
                          className="h-full rounded-full bg-[rgb(var(--accent))]"
                          style={{ width: `${Math.min(Math.max(skill.proficiency ?? 0, 0), 100)}%` }}
                        />
                      </div>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </Reveal>
      ))}
    </div>
  );
}
