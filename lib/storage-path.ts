import path from 'node:path';

/** Resolve a stored path inside the storage root, or null when it escapes. */
export function resolveStoragePath(root: string, storedPath: string): string | null {
  if (storedPath.startsWith('/') || /^[a-zA-Z]:/.test(storedPath)) return null;
  const normalized = path.posix.normalize(storedPath);
  if (normalized.includes('..')) return null;
  const abs = path.join(root, normalized);
  if (!abs.startsWith(root + path.sep)) return null;
  return abs;
}
