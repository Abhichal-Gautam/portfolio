import { cn } from '@/lib/utils';

/**
 * Deterministic, data-flavoured cover placeholder for projects without an upload.
 * Uses the slug as a seed so each project keeps the same artwork between renders.
 * Clearly labelled as a placeholder — it never implies real results.
 */
export function CoverPlaceholder({
  seed,
  label,
  category,
  className,
}: {
  seed: string;
  label: string;
  category?: string;
  className?: string;
}) {
  const hash = [...seed].reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) % 100000, 7);
  const bars = Array.from({ length: 14 }, (_, i) => {
    const value = ((hash >> i % 12) % 61) + 22;
    return value;
  });

  return (
    <div className={cn('relative grid h-full w-full place-items-center overflow-hidden', className)}>
      <div className="grid-bg absolute inset-0 opacity-50" aria-hidden="true" />
      <svg
        viewBox="0 0 320 160"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-2/3 w-full opacity-60"
        aria-hidden="true"
      >
        {bars.map((value, index) => {
          const width = 320 / bars.length;
          const height = (value / 100) * 160;
          return (
            <rect
              key={index}
              x={index * width + width * 0.18}
              y={160 - height}
              width={width * 0.64}
              height={height}
              rx={2}
              fill="rgb(var(--accent))"
              opacity={0.14 + (index / bars.length) * 0.5}
            />
          );
        })}
      </svg>
      <div className="relative px-4 text-center">
        {category && <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-muted">{category}</p>}
        <p className="mt-1.5 text-[14px] font-semibold tracking-tight">{label}</p>
        <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-muted">preview image pending</p>
      </div>
    </div>
  );
}
