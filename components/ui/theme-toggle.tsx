'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun, Palette, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const ACCENTS: { key: string; label: string; swatch: string }[] = [
  { key: 'teal', label: 'Signal Teal', swatch: '#12D6A3' },
  { key: 'indigo', label: 'Deep Indigo', swatch: '#8B94FF' },
  { key: 'amber', label: 'Amber', swatch: '#F5B23D' },
  { key: 'rose', label: 'Coral Rose', swatch: '#FF7498' },
  { key: 'lime', label: 'Chartreuse', swatch: '#C4E342' },
];

export function ThemeToggle({
  allowTheme = true,
  allowAccent = true,
  defaultAccent = 'teal',
  className,
}: {
  allowTheme?: boolean;
  allowAccent?: boolean;
  defaultAccent?: string;
  className?: string;
}) {
  const [dark, setDark] = useState(true);
  const [accent, setAccent] = useState(defaultAccent);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    setDark(root.classList.contains('dark'));
    setAccent(root.dataset.accent ?? defaultAccent);
  }, [defaultAccent]);

  function toggleTheme() {
    const root = document.documentElement;
    const nextDark = !root.classList.contains('dark');
    root.classList.toggle('dark', nextDark);
    try {
      localStorage.setItem('pf-theme', nextDark ? 'dark' : 'light');
    } catch {}
    setDark(nextDark);
  }

  function pickAccent(key: string) {
    const root = document.documentElement;
    root.dataset.accent = key;
    try {
      localStorage.setItem('pf-accent', key);
    } catch {}
    setAccent(key);
    setOpen(false);
  }

  if (!allowTheme && !allowAccent) return null;

  return (
    <div className={cn('flex items-center gap-1', className)}>
      {allowTheme && (
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-pressed={dark}
          className="grid h-9 w-9 place-items-center rounded-full border text-muted transition-colors hover:text-[rgb(var(--accent))]"
          style={{ borderColor: 'rgb(var(--line))' }}
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      )}

      {allowAccent && (
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Choose accent colour"
            aria-expanded={open}
            aria-haspopup="true"
            className="grid h-9 w-9 place-items-center rounded-full border text-muted transition-colors hover:text-[rgb(var(--accent))]"
            style={{ borderColor: 'rgb(var(--line))' }}
          >
            <Palette className="h-4 w-4" />
          </button>
          {open && (
            <>
              <button
                type="button"
                aria-label="Close accent picker"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setOpen(false)}
                tabIndex={-1}
              />
              <div
                role="menu"
                aria-label="Accent colour"
                className="absolute right-0 z-50 mt-2 w-52 rounded-2xl border bg-surface p-1.5 shadow-card"
                style={{ borderColor: 'rgb(var(--line))' }}
              >
                <p className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">Accent</p>
                {ACCENTS.map((option) => (
                  <button
                    key={option.key}
                    role="menuitemradio"
                    aria-checked={accent === option.key}
                    onClick={() => pickAccent(option.key)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors hover:bg-elevated"
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-black/10"
                      style={{ background: option.swatch }}
                    />
                    <span className="flex-1">{option.label}</span>
                    {accent === option.key && <Check className="h-3.5 w-3.5" style={{ color: 'rgb(var(--accent))' }} />}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
