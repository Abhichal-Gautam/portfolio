import Link from 'next/link';
import { ArrowLeft, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-items-center px-6">
      <div className="max-w-lg text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-muted">Error 404</p>
        <h1 className="mt-4 text-display text-[clamp(2.5rem,8vw,4.5rem)] font-semibold">
          Query returned <em className="italic" style={{ color: 'rgb(var(--accent))' }}>zero rows</em>.
        </h1>
        <p className="mt-4 text-[14.5px] leading-relaxed text-muted">
          The page you asked for is not in the dataset. It may have moved, or the link may be mistyped.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="btn btn-primary">
            <ArrowLeft className="h-4 w-4" /> Back home
          </Link>
          <Link href="/projects" className="btn btn-ghost">
            <Search className="h-4 w-4" /> Browse projects
          </Link>
        </div>
      </div>
    </main>
  );
}
