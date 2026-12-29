import { Reveal } from '@/components/ui/reveal';

export function SectionHeading({
  index,
  eyebrow,
  title,
  description,
  align = 'left',
}: {
  index?: string;
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  align?: 'left' | 'center';
}) {
  return (
    <Reveal className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-3xl'}>
      <div className={`flex items-center gap-3 ${align === 'center' ? 'justify-center' : ''}`}>
        {index && <span className="font-mono text-[11px] tracking-[0.2em] text-muted">{index}</span>}
        <span className="h-px w-8" style={{ background: 'rgb(var(--accent))' }} aria-hidden="true" />
        <span className="eyebrow">{eyebrow}</span>
      </div>
      <h2 className="mt-4 text-h2 font-semibold">{title}</h2>
      {description && <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{description}</p>}
    </Reveal>
  );
}
