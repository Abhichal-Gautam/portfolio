'use client';

import { useFormStatus } from 'react-dom';
import { AlertCircle, CheckCircle2, Loader2, Trash2 } from 'lucide-react';
import type { ActionState } from '@/lib/admin';
import { cn } from '@/lib/utils';

export function SubmitButton({
  children = 'Save changes',
  className,
  variant = 'primary',
}: {
  children?: React.ReactNode;
  className?: string;
  variant?: 'primary' | 'ghost' | 'danger';
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        variant === 'primary' ? 'btn btn-primary' : variant === 'danger' ? 'btn' : 'btn btn-ghost',
        variant === 'danger' && 'text-rose-500',
        '!min-h-10 !px-4 !py-2 !text-[13px]',
        className,
      )}
      style={variant === 'danger' ? { borderColor: 'rgb(244 63 94 / 0.4)' } : undefined}
      aria-busy={pending}
    >
      {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {children}
    </button>
  );
}

export function DeleteButton({ label = 'Delete', confirmText }: { label?: string; confirmText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(event) => {
        if (confirmText && !window.confirm(confirmText)) event.preventDefault();
      }}
      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12.5px] text-rose-500 transition-colors hover:bg-rose-500/10"
    >
      {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
      {label}
    </button>
  );
}

export function ActionMessage({ state }: { state: ActionState }) {
  if (!state?.message) return null;
  return (
    <div
      role={state.ok ? 'status' : 'alert'}
      aria-live="polite"
      className={cn(
        'flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[13px]',
        state.ok ? 'text-emerald-500' : 'text-rose-500',
      )}
      style={{
        borderColor: state.ok ? 'rgb(16 185 129 / 0.35)' : 'rgb(244 63 94 / 0.35)',
        background: state.ok ? 'rgb(16 185 129 / 0.07)' : 'rgb(244 63 94 / 0.07)',
      }}
    >
      {state.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
      <span>{state.message}</span>
    </div>
  );
}

export function Field({
  label,
  name,
  hint,
  error,
  children,
  required,
}: {
  label: string;
  name?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <div>
      <label className="label" htmlFor={name}>
        {label}
        {required && <span className="ml-1 text-rose-500">*</span>}
      </label>
      {children}
      {error ? <p className="field-error">{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}
