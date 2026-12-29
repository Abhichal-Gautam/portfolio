'use client';

import { useActionState } from 'react';
import { ActionMessage, SubmitButton } from '@/components/admin/form';
import { Field } from '@/components/admin/form';
import { changePasswordAction } from '@/app/admin/actions/auth';
import type { ActionState } from '@/lib/admin';

export function PasswordForm() {
  const [state, action] = useActionState<ActionState, FormData>(changePasswordAction, null);

  return (
    <form action={action} className="space-y-3">
      <Field label="Current password" name="currentPassword" required>
        <input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" className="input" required />
      </Field>
      <Field label="New password" name="newPassword" hint="10+ characters with upper, lower and a number." required>
        <input id="newPassword" name="newPassword" type="password" autoComplete="new-password" className="input" required />
      </Field>
      <Field label="Confirm new password" name="confirmPassword" required>
        <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" className="input" required />
      </Field>
      <ActionMessage state={state} />
      <SubmitButton>Update password</SubmitButton>
    </form>
  );
}
