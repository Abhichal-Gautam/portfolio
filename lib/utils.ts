import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Safely parse a JSON string array column into string[]. */
export function parseList(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map((v) => String(v)).filter(Boolean);
  } catch {
    // fall back to newline splitting (admin textarea input)
  }
  return raw
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function toListJson(raw: string): string {
  const items = raw
    .split('\n')
    .map((s) => s.replace(/^\s*[-•*]\s*/, '').trim())
    .filter(Boolean);
  return JSON.stringify(items);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Deterministic "Mon YYYY" formatting from a stored YYYY-MM / YYYY string.
 * Fixed month abbreviations (instead of toLocaleDateString) so output cannot
 * drift between ICU versions or hosting environments.
 */
export function formatMonth(value: string): string {
  if (!value) return '';
  const [year, month] = value.split('-');
  if (!month) return year ?? value;
  const index = Number(month) - 1;
  if (!Number.isInteger(index) || index < 0 || index > 11) return value;
  return `${MONTHS[index]} ${year}`;
}

export function dateRange(start: string, end: string, isCurrent: boolean): string {
  const s = formatMonth(start);
  const e = isCurrent ? 'Present' : formatMonth(end);
  if (!s && !e) return '';
  if (!s) return e;
  if (!e) return s;
  return `${s} — ${e}`;
}

export function formatDateTime(d: Date | string): string {
  const date = typeof d === 'string' ? new Date(d) : d;
  return date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

/** Escape user text before embedding in JSON-LD or other non-JSX contexts. */
export function safeJsonLd(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}
