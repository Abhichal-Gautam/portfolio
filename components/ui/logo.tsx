import Image from 'next/image';
import { cn } from '@/lib/utils';

/**
 * Identity mark = the portrait. No initials badge, no monogram — the photo is the logo.
 * The name is rendered next to it (and the image is decorative for screen readers,
 * since the text label already carries the name).
 */
export function Logo({ className, label = 'Abhichal Gautam' }: { className?: string; label?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        aria-hidden="true"
        className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full"
        style={{ boxShadow: '0 0 0 1px rgb(var(--accent) / 0.45), 0 0 0 3px rgb(var(--accent) / 0.08)' }}
      >
        <Image
          src="/avatar-96.jpg"
          alt=""
          width={36}
          height={36}
          priority
          className="h-full w-full object-cover"
          sizes="36px"
        />
      </span>
      <span className="text-[15px] font-semibold tracking-tight">{label}</span>
    </span>
  );
}
