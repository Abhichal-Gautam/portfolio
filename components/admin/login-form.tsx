'use client';

import { useActionState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, Loader2, LogIn } from 'lucide-react';
import { loginAction } from '@/app/admin/actions/auth';
import type { ActionState } from '@/lib/admin';

export function LoginForm() {
  const params = useSearchParams();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(loginAction, null);
  const next = params.get('next') ?? '/admin';

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className="input" placeholder="you@example.com" />
        {state?.fieldErrors?.email && <p className="field-error">{state.fieldErrors.email}</p>}
      </div>
      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" placeholder="••••••••••" />
        {state?.fieldErrors?.password && <p className="field-error">{state.fieldErrors.password}</p>}
      </div>

      {state?.message && !state.ok && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[13px] text-rose-500" style={{ borderColor: 'rgb(244 63 94 / 0.35)', background: 'rgb(244 63 94 / 0.07)' }}>
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      )}

      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
        {pending ? 'Verifying…' : 'Sign in'}
      </button>

      <p className="text-center text-[11.5px] leading-relaxed text-muted">
        First sign-in credentials were printed once by <code className="font-mono">npm run db:seed</code> and saved to
        <code className="font-mono"> ADMIN-CREDENTIALS.txt</code>.
      </p>
    </form>
  );
}
