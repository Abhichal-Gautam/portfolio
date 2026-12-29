import { Reveal } from '@/components/ui/reveal';
import { parseList, dateRange } from '@/lib/utils';
import type { Experience } from '@prisma/client';

export function ExperienceTimeline({ items }: { items: Experience[] }) {
  if (!items.length) return null;

  return (
    <ol className="mt-10 space-y-0">
      {items.map((item, i) => {
        const highlights = parseList(item.highlights);
        const range = dateRange(item.startDate, item.endDate, item.isCurrent);
        return (
          <Reveal key={item.id} as="li" delay={i * 60}>
            <div className="group relative grid gap-4 border-t py-7 md:grid-cols-[132px_1fr] md:gap-8" style={{ borderColor: 'rgb(var(--line))' }}>
              <div className="flex items-start gap-3">
                <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="space-y-1">
                  {range ? (
                    <p className="font-mono text-[11.5px] text-muted">{range}</p>
                  ) : (
                    <p className="font-mono text-[11.5px] text-muted">dates pending</p>
                  )}
                  {item.employment && <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted/80">{item.employment}</p>}
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className="text-h3 font-semibold">{item.role}</h3>
                  <span className="text-[14px] text-muted">· {item.company}</span>
                  {item.isCurrent && (
                    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider" style={{ background: 'rgb(var(--accent) / 0.14)', color: 'rgb(var(--accent))' }}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" /> current
                    </span>
                  )}
                </div>
                {item.location && <p className="mt-1 font-mono text-[11px] text-muted">{item.location}</p>}
                {item.summary && <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-muted">{item.summary}</p>}
                {highlights.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {highlights.map((h) => (
                      <li key={h} className="flex gap-2 text-[13.5px] leading-relaxed text-muted">
                        <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[rgb(var(--accent))]" aria-hidden="true" />
                        {h}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </Reveal>
        );
      })}
    </ol>
  );
}
