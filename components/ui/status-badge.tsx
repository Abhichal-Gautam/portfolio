import { cn } from '@/lib/utils';

const TONES = {
  neutral: 'text-muted',
  accent: 'text-[rgb(var(--accent))]',
  success: 'text-emerald-500',
  warning: 'text-amber-500',
  danger: 'text-rose-500',
} as const;

export function StatusBadge({
  children,
  tone = 'neutral',
  className,
  dot = true,
}: {
  children: React.ReactNode;
  tone?: keyof typeof TONES;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em]',
        TONES[tone],
        className,
      )}
      style={{ borderColor: 'rgb(var(--line))', background: 'rgb(var(--elevated))' }}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}
