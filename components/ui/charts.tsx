import { cn } from '@/lib/utils';

/** Dependency-free SVG sparkline (no external chart lib = small bundle). */
export function Sparkline({
  data,
  className,
  height = 48,
  showArea = true,
  label = 'Trend',
}: {
  data: number[];
  className?: string;
  height?: number;
  showArea?: boolean;
  label?: string;
}) {
  const points = data.length > 1 ? data : [0, 0];
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const span = max - min || 1;
  const width = 100;
  const step = width / (points.length - 1);

  const coords = points.map((value, i) => {
    const x = i * step;
    const y = height - ((value - min) / span) * (height - 4) - 2;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={cn('w-full', className)}
      style={{ height }}
      role="img"
      aria-label={`${label}: ${points.join(', ')}`}
    >
      <defs>
        <linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgb(var(--accent))" stopOpacity="0.32" />
          <stop offset="100%" stopColor="rgb(var(--accent))" stopOpacity="0" />
        </linearGradient>
      </defs>
      {showArea && (
        <polygon points={`0,${height} ${coords.join(' ')} ${width},${height}`} fill="url(#spark-fill)" />
      )}
      <polyline
        points={coords.join(' ')}
        fill="none"
        stroke="rgb(var(--accent))"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function BarSeries({
  data,
  className,
  height = 64,
  label = 'Activity',
}: {
  data: { date: string; value: number }[];
  className?: string;
  height?: number;
  label?: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div
      className={cn('flex items-end gap-[3px]', className)}
      style={{ height }}
      role="img"
      aria-label={`${label} over ${data.length} days`}
    >
      {data.map((d) => (
        <div
          key={d.date}
          title={`${d.date}: ${d.value}`}
          className="flex-1 rounded-t-[2px] bg-[rgb(var(--accent))] transition-all duration-300 hover:opacity-100"
          style={{
            height: `${Math.max((d.value / max) * 100, d.value > 0 ? 6 : 2)}%`,
            opacity: d.value > 0 ? 0.85 : 0.16,
          }}
        />
      ))}
    </div>
  );
}
