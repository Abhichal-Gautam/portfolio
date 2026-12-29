'use client';

import { useEffect } from 'react';
import { RefreshCw, Home } from 'lucide-react';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[app-error]', error.message, error.digest);
  }, [error]);

  return (
    <main className="grid min-h-[70vh] place-items-center px-6">
      <div className="max-w-lg text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-muted">Error 500</p>
        <h1 className="mt-4 text-h2 font-semibold">Something broke on my side.</h1>
        <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
          The error has been logged. Try again — if it keeps happening, email me and I will fix it.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={reset} className="btn btn-primary">
            <RefreshCw className="h-4 w-4" /> Try again
          </button>
          <a href="/" className="btn btn-ghost">
            <Home className="h-4 w-4" /> Home
          </a>
        </div>
      </div>
    </main>
  );
}
