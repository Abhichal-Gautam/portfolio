'use client';

import { useEffect, useState } from 'react';
import { Check, Database, Filter, ShieldCheck, Table2, BarChart3 } from 'lucide-react';

const STAGES = [
  { icon: Database, label: 'Extract', detail: 'raw export · csv/xlsx' },
  { icon: Filter, label: 'Clean', detail: 'Power Query steps' },
  { icon: ShieldCheck, label: 'Validate', detail: 'nulls · dupes · types' },
  { icon: Table2, label: 'Model', detail: 'pivot model · relationships' },
  { icon: BarChart3, label: 'Report', detail: 'Power BI · DAX measures' },
];

export function HeroVisual({ livePageViews }: { livePageViews: number }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setActive(STAGES.length - 1);
      return;
    }
    const id = setInterval(() => setActive((i) => (i + 1) % (STAGES.length + 1)), 1400);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="relative">
      <div aria-hidden="true" className="glow-orb pointer-events-none absolute -inset-10 -z-10" />

      <div className="card overflow-hidden">
        <div
          className="flex items-center justify-between border-b px-4 py-2.5"
          style={{ borderColor: 'rgb(var(--line))', background: 'rgb(var(--elevated))' }}
        >
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-rose-400/70" />
            <span className="h-2 w-2 rounded-full bg-amber-400/70" />
            <span className="h-2 w-2 rounded-full bg-emerald-400/70" />
          </div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted">data_pipeline.flow</p>
          <span className="font-mono text-[10px] text-muted">v1.0</span>
        </div>

        <div className="p-4 sm:p-5">
          <ol className="space-y-1.5">
            {STAGES.map((stage, i) => {
              const done = i < active;
              const running = i === active;
              const Icon = stage.icon;
              return (
                <li
                  key={stage.label}
                  className="flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-all duration-500"
                  style={{
                    borderColor: done || running ? 'rgb(var(--accent) / 0.4)' : 'rgb(var(--line))',
                    background: running ? 'rgb(var(--accent) / 0.08)' : 'transparent',
                    opacity: active >= i ? 1 : 0.45,
                  }}
                >
                  <span
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border"
                    style={{ borderColor: 'rgb(var(--line))', color: 'rgb(var(--accent))' }}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-mono text-[11px] uppercase tracking-[0.14em]">{stage.label}</span>
                    <span className="block truncate text-[11.5px] text-muted">{stage.detail}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-muted">
                    {done ? (
                      <Check className="h-3.5 w-3.5" style={{ color: 'rgb(var(--accent))' }} />
                    ) : running ? (
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-[rgb(var(--accent))] opacity-75 animate-pulse-ring" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-[rgb(var(--accent))]" />
                      </span>
                    ) : (
                      '·'
                    )}
                  </span>
                </li>
              );
            })}
          </ol>

          <div className="mt-4 rounded-xl border px-3 py-2.5" style={{ borderColor: 'rgb(var(--line))' }}>
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">live · this site</p>
              <p className="font-mono text-[10px] text-muted">first-party analytics</p>
            </div>
            <p className="mt-1 text-[13px] text-muted">
              <span className="font-mono text-lg font-semibold text-[rgb(var(--text))]">
                {livePageViews.toLocaleString('en-IN')}
              </span>{' '}
              page views recorded — no third-party trackers, no cookies sold.
            </p>
          </div>
        </div>
      </div>

      <div
        className="absolute -bottom-5 -left-4 hidden rounded-xl border bg-surface px-3 py-2 shadow-card sm:block"
        style={{ borderColor: 'rgb(var(--line))' }}
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">workflow</p>
        <p className="text-[12.5px] font-medium">Documented, repeatable, auditable</p>
      </div>
    </div>
  );
}
