'use client';

import { useRef, useState } from 'react';
import { Loader2, Send, CheckCircle2, AlertCircle } from 'lucide-react';

type FieldErrors = Partial<Record<'name' | 'email' | 'subject' | 'message', string>>;

export function ContactForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const startedAt = useRef(Date.now());

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === 'sending') return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get('name') ?? '').trim(),
      email: String(data.get('email') ?? '').trim(),
      subject: String(data.get('subject') ?? '').trim(),
      message: String(data.get('message') ?? '').trim(),
      company: String(data.get('company') ?? ''),
      startedAt: startedAt.current,
    };

    const nextErrors: FieldErrors = {};
    if (payload.name.length < 2) nextErrors.name = 'Please share your name.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(payload.email)) nextErrors.email = 'Enter a valid email address.';
    if (payload.subject.length < 3) nextErrors.subject = 'Add a short subject.';
    if (payload.message.length < 20) nextErrors.message = 'At least 20 characters, please.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setState('sending');
    setFormError('');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        fieldErrors?: FieldErrors;
      };

      if (!response.ok || !result.ok) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        setFormError(
          result.error ??
            (response.status === 429
              ? 'Too many messages from this network. Please try again in a little while.'
              : 'Something went wrong. Please try again, or email me directly.'),
        );
        setState('error');
        return;
      }

      form.reset();
      startedAt.current = Date.now();
      setState('sent');
    } catch {
      setFormError('Network error — please check your connection and try again.');
      setState('error');
    }
  }

  if (state === 'sent') {
    return (
      <div className="card p-6 text-center" role="status" aria-live="polite">
        <CheckCircle2 className="mx-auto h-8 w-8" style={{ color: 'rgb(var(--accent))' }} />
        <p className="mt-3 text-[16px] font-semibold">Message received</p>
        <p className="mx-auto mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-muted">
          It is stored in my inbox and I usually reply within a day or two. Thanks for reaching out.
        </p>
        <button type="button" onClick={() => setState('idle')} className="btn btn-ghost mt-5">
          Send another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="card p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="cf-name">
            Full name <span aria-hidden="true" style={{ color: 'rgb(var(--accent))' }}>*</span>
          </label>
          <input
            id="cf-name"
            name="name"
            className="input"
            autoComplete="name"
            required
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'cf-name-error' : undefined}
          />
          {errors.name && (
            <p id="cf-name-error" className="field-error">
              {errors.name}
            </p>
          )}
        </div>
        <div>
          <label className="label" htmlFor="cf-email">
            Email <span aria-hidden="true" style={{ color: 'rgb(var(--accent))' }}>*</span>
          </label>
          <input
            id="cf-email"
            name="email"
            type="email"
            className="input"
            autoComplete="email"
            required
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'cf-email-error' : undefined}
          />
          {errors.email && (
            <p id="cf-email-error" className="field-error">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4">
        <label className="label" htmlFor="cf-subject">
          Subject <span aria-hidden="true" style={{ color: 'rgb(var(--accent))' }}>*</span>
        </label>
        <input
          id="cf-subject"
          name="subject"
          className="input"
          required
          placeholder="Role, project or question"
          aria-invalid={Boolean(errors.subject)}
          aria-describedby={errors.subject ? 'cf-subject-error' : undefined}
        />
        {errors.subject && (
          <p id="cf-subject-error" className="field-error">
            {errors.subject}
          </p>
        )}
      </div>

      <div className="mt-4">
        <label className="label" htmlFor="cf-message">
          Message <span aria-hidden="true" style={{ color: 'rgb(var(--accent))' }}>*</span>
        </label>
        <textarea
          id="cf-message"
          name="message"
          rows={5}
          className="textarea resize-y"
          required
          placeholder="A sentence about what you need and the timeline."
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? 'cf-message-error' : 'cf-message-hint'}
        />
        {errors.message ? (
          <p id="cf-message-error" className="field-error">
            {errors.message}
          </p>
        ) : (
          <p id="cf-message-hint" className="hint">
            Minimum 20 characters. Messages are stored securely and never shared.
          </p>
        )}
      </div>

      {/* Honeypot — hidden from users and assistive tech, tempting to bots. */}
      <div aria-hidden="true" className="absolute left-[-9999px] top-0 h-0 w-0 overflow-hidden">
        <label htmlFor="cf-company">Company</label>
        <input id="cf-company" name="company" tabIndex={-1} autoComplete="off" />
      </div>

      {formError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[13px] text-rose-500"
          style={{ borderColor: 'rgb(244 63 94 / 0.35)', background: 'rgb(244 63 94 / 0.07)' }}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={state === 'sending'}>
          {state === 'sending' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Sending…
            </>
          ) : (
            <>
              Send message <Send className="h-4 w-4" />
            </>
          )}
        </button>
        <p className="text-[12px] text-muted">Usually a reply within 24–48 hours.</p>
      </div>
    </form>
  );
}
