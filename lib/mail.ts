import 'server-only';
import nodemailer from 'nodemailer';
import { db } from '@/lib/db';

/**
 * Admin notification for a new contact message.
 *
 * Delivery order, first match wins:
 *   1. Resend  — HTTP API, works on serverless hosts (Vercel blocks SMTP egress)
 *   2. SMTP    — self-hosted / VPS deployments via nodemailer
 *   3. none    — message stays in the admin inbox and is marked `notified: false`
 *
 * The message is always saved to the database first; this function only reports on the
 * notification. Nothing is faked: if no provider is configured the caller is told so and
 * the admin UI shows the message as "email not configured".
 */

export type NotifyResult = { sent: boolean; provider: 'resend' | 'smtp' | 'none'; reason?: string };

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export function mailProvider(): 'resend' | 'smtp' | 'none' {
  if (process.env.RESEND_API_KEY) return 'resend';
  if (process.env.SMTP_HOST) return 'smtp';
  return 'none';
}

function buildContent(payload: { name: string; email: string; subject: string; message: string }, to: string) {
  const adminUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/admin/messages`;
  const text = [
    `New message from your portfolio contact form`,
    '',
    `Name    : ${payload.name}`,
    `Email   : ${payload.email}`,
    `Subject : ${payload.subject}`,
    '',
    payload.message,
    '',
    `Reply directly to this email to answer ${payload.name}.`,
    `Admin inbox: ${adminUrl}`,
  ].join('\n');

  const html = `<!doctype html>
<html><body style="margin:0;background:#f4f5f7;padding:24px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#14181f">
  <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #e3e6ec">
    <tr><td style="padding:22px 24px 8px">
      <p style="margin:0;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#6b7280">Portfolio contact form</p>
      <h1 style="margin:8px 0 0;font-size:19px;line-height:1.35">${escapeHtml(payload.subject)}</h1>
    </td></tr>
    <tr><td style="padding:8px 24px 0">
      <p style="margin:0;font-size:13.5px;color:#374151">
        <strong>${escapeHtml(payload.name)}</strong>
        &lt;<a href="mailto:${encodeURI(payload.email)}" style="color:#0a7d63">${escapeHtml(payload.email)}</a>&gt;
      </p>
    </td></tr>
    <tr><td style="padding:16px 24px 22px">
      <div style="border-left:3px solid #12d6a3;padding:2px 0 2px 14px;font-size:14px;line-height:1.6;white-space:pre-wrap">${escapeHtml(payload.message)}</div>
    </td></tr>
    <tr><td style="padding:0 24px 22px">
      <a href="mailto:${encodeURI(payload.email)}?subject=${encodeURIComponent(`Re: ${payload.subject}`)}"
         style="display:inline-block;background:#0a7d63;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;padding:10px 16px;border-radius:8px">
        Reply to ${escapeHtml(payload.name.split(' ')[0] || payload.name)}
      </a>
      <a href="${adminUrl}" style="display:inline-block;margin-left:8px;color:#6b7280;font-size:12.5px;text-decoration:none;padding:10px 4px">Open admin inbox →</a>
    </td></tr>
    <tr><td style="padding:14px 24px;border-top:1px solid #eef0f4;font-size:11.5px;color:#9aa1ad">
      Sent to ${escapeHtml(to)} from ${escapeHtml(process.env.NEXT_PUBLIC_SITE_URL ?? 'your portfolio')}.
      The same message is stored in your admin inbox.
    </td></tr>
  </table>
</body></html>`;

  return { text, html };
}

async function sendViaResend(args: { to: string; payload: { name: string; email: string; subject: string; message: string } }) {
  const { to, payload } = args;
  const { text, html } = buildContent(payload, to);
  const base = process.env.RESEND_API_URL || 'https://api.resend.com';

  const response = await fetch(`${base}/emails`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || 'Portfolio <onboarding@resend.dev>',
      to: [to],
      reply_to: payload.email,
      subject: `New portfolio message: ${payload.subject}`,
      text,
      html,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Resend responded ${response.status}: ${detail.slice(0, 300)}`);
  }
}

async function sendViaSmtp(args: { to: string; payload: { name: string; email: string; subject: string; message: string } }) {
  const { to, payload } = args;
  const { text, html } = buildContent(payload, to);

  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD ?? '' } : undefined,
  });

  await transport.sendMail({
    from: process.env.MAIL_FROM || 'Portfolio <no-reply@localhost>',
    to,
    replyTo: payload.email,
    subject: `New portfolio message: ${payload.subject}`,
    text,
    html,
  });
}

export async function notifyNewMessage(payload: {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<NotifyResult> {
  const to = process.env.NOTIFY_EMAIL || process.env.ADMIN_EMAIL || '';
  const provider = mailProvider();

  if (provider === 'none' || !to) {
    return {
      sent: false,
      provider: 'none',
      reason: 'No mail provider configured — the message is stored in the admin inbox only.',
    };
  }

  try {
    if (provider === 'resend') await sendViaResend({ to, payload });
    else await sendViaSmtp({ to, payload });

    await db.contactMessage.update({ where: { id: payload.id }, data: { notified: true } }).catch(() => {});
    return { sent: true, provider };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`[mail] ${provider} notification failed:`, reason);
    return { sent: false, provider, reason: 'Delivery failed — the message is stored in the admin inbox.' };
  }
}
