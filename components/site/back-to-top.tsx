'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function BackToTop() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 900);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!show) return null;
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className="fixed bottom-6 right-5 z-40 grid h-11 w-11 place-items-center rounded-full border bg-surface/90 text-muted shadow-card backdrop-blur transition-colors hover:text-[rgb(var(--accent))]"
      style={{ borderColor: 'rgb(var(--line))' }}
    >
      <ArrowUp className="h-4 w-4" />
    </button>
  );
}
