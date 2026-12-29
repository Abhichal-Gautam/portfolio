'use client';

import { useActionState } from 'react';
import { ActionMessage, SubmitButton } from '@/components/admin/form';
import type { ActionState } from '@/lib/admin';
import { cn } from '@/lib/utils';

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function AdminForm({
  action,
  children,
  submitLabel = 'Save changes',
  className,
  inline = false,
  variant = 'primary',
  resetOnSuccess = false,
}: {
  action: Action;
  children: React.ReactNode;
  submitLabel?: string;
  className?: string;
  inline?: boolean;
  variant?: 'primary' | 'ghost';
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, null);

  return (
    <form
      action={formAction}
      className={cn(inline ? 'flex flex-wrap items-end gap-2.5' : 'space-y-4', className)}
      key={resetOnSuccess && state?.ok ? 'reset' : 'form'}
    >
      {children}
      <div className={inline ? '' : 'pt-1'}>
        <SubmitButton variant={variant}>{submitLabel}</SubmitButton>
      </div>
      <div className={inline ? 'w-full' : ''}>
        <ActionMessage state={state} />
        {state?.fieldErrors && Object.keys(state.fieldErrors).length > 0 && (
          <ul className="mt-2 space-y-0.5 text-[12px] text-rose-500">
            {Object.entries(state.fieldErrors).map(([field, message]) => (
              <li key={field}>
                <span className="font-mono">{field}</span>: {message}
              </li>
            ))}
          </ul>
        )}
      </div>
    </form>
  );
}
