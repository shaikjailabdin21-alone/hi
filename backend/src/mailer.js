import nodemailer from 'nodemailer';

const DEFAULT_RESEND_BASE_URL = 'https://api.resend.com';

function mailerError(diagnostic, cause) {
  console.error(`[MAILER] ${diagnostic}`);
  const err = new Error('Failed to send OTP. Please try again.', { cause });
  err.status = 502;
  err.expose = true;
  return err;
}

function messageFor(code, purpose) {
  const isVerify = purpose === 'verify-email';
  const actionLabel = isVerify ? 'verify your email' : 'reset your password';
  const subject = `Your Fullness Labs ${isVerify ? 'verification' : 'password reset'} code`;
  const text = `Fullness Labs OTP: ${code}. Use this code to ${actionLabel}. Valid for 3 minutes. Do not share this code with anyone.`;
  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:420px;margin:0 auto;padding:24px;background:#0b1326;color:#eef2ff;border-radius:12px;border:1px solid #1e2d4d"><p style="margin:0 0 8px;font-size:12px;letter-spacing:1px;color:#b5a6ff;font-weight:700">FULLNESS LABS OTP</p><p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#cbd5e1">Use this code to ${actionLabel}. It expires in 3 minutes.</p><div style="padding:14px 18px;background:#050811;border:1px solid #2b3d63;border-radius:8px;text-align:center;font-size:28px;font-weight:800;letter-spacing:8px;color:#ffffff">${code}</div><p style="margin:16px 0 0;font-size:12px;color:#94a3b8">Do not share this code with anyone.</p></div>`;
  return { subject, text, html };
}

function isResendSandboxSender(sender) {
  return /@resend\.dev\b/i.test(String(sender || ''));
}

function resolveSmtpFrom(smtpUser) {
  const explicit = process.env.EMAIL_FROM?.trim();
  if (explicit) return explicit;
  const mailFrom = process.env.MAIL_FROM?.trim();
  if (mailFrom && !isResendSandboxSender(mailFrom)) return mailFrom;
  if (smtpUser && smtpUser.includes('@')) return `Fullness Labs <${smtpUser}>`;
  return '';
}

function normalizeEmailAddress(value) {
  const text = String(value || '').trim().toLowerCase();
  const match = text.match(/<([^>]+)>/);
  return (match ? match[1] : text).trim();
}

export function getMailConfigWarning(env = process.env) {
  const smtpHost = env.SMTP_HOST?.trim();
  const smtpUser = env.SMTP_USER?.trim();
  const smtpPass = env.SMTP_PASS?.trim() || env.SMTP_PASSWORD?.trim();
  if (smtpHost || smtpUser || smtpPass) {
    const port = Number(env.SMTP_PORT || 587);
    const from =
      env.EMAIL_FROM?.trim() ||
      (env.MAIL_FROM?.trim() && !isResendSandboxSender(env.MAIL_FROM) ? env.MAIL_FROM.trim() : '') ||
      (smtpUser?.includes('@') ? smtpUser : '');
    if (!smtpHost || !smtpUser || !smtpPass || !from || !Number.isInteger(port) || port < 1 || port > 65535) {
      return 'SMTP configuration is incomplete (check SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM); OTP emails will fail.';
    }
    return null;
  }

  const apiKey = env.RESEND_API_KEY?.trim();
  const emailFrom = env.EMAIL_FROM?.trim() || env.MAIL_FROM?.trim();
  if (!apiKey || !emailFrom) {
    return 'No email provider configured (set SMTP_* or RESEND_API_KEY + EMAIL_FROM); OTP emails will fail.';
  }
  if (isResendSandboxSender(emailFrom)) {
    return 'Resend sandbox sender (onboarding@resend.dev) is active: OTP emails will only deliver to your own Resend account email until you verify a domain or configure SMTP.';
  }
  return null;
}

/** Sends an OTP through configured SMTP or the Resend API, and rejects on any provider failure. */
export async function sendCode(email, code, purpose) {
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim() || process.env.SMTP_PASSWORD?.trim();
  const emailFrom = process.env.EMAIL_FROM?.trim() || process.env.MAIL_FROM?.trim();

  if (smtpHost || smtpUser || smtpPass) {
    const port = Number(process.env.SMTP_PORT || 587);
    const smtpFrom = resolveSmtpFrom(smtpUser);
    if (!smtpHost || !smtpUser || !smtpPass || !smtpFrom || !Number.isInteger(port) || port < 1 || port > 65535) {
      throw mailerError('provider=smtp event=configuration_incomplete', new Error('Incomplete SMTP configuration'));
    }

    const secure = /^(true|1)$/i.test(String(process.env.SMTP_SECURE || '').trim()) || port === 465;
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port,
      secure,
      auth: { user: smtpUser, pass: smtpPass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    try {
      await transporter.verify();
      const result = await transporter.sendMail({ from: smtpFrom, to: email, ...messageFor(code, purpose) });
      const targetEmail = email.toLowerCase();
      if (!result.accepted?.some((recipient) => normalizeEmailAddress(recipient) === targetEmail)) {
        throw new Error('SMTP server did not accept the recipient');
      }
      return { id: result.messageId };
    } catch (err) {
      const smtpCode = /^[A-Z0-9_-]{1,32}$/.test(err?.code || '') ? err.code : 'UNKNOWN';
      const responseCode = Number.isInteger(err?.responseCode) ? err.responseCode : 'none';
      throw mailerError(`provider=smtp event=send_failed code=${smtpCode} response=${responseCode}`, err);
    } finally {
      transporter.close();
    }
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey || !emailFrom) throw mailerError('provider=none event=configuration_missing', new Error('Email provider is not configured'));

  const baseUrl = (process.env.RESEND_BASE_URL || DEFAULT_RESEND_BASE_URL).replace(/\/+$/, '');
  try {
    const response = await fetch(`${baseUrl}/emails`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: emailFrom, to: [email], ...messageFor(code, purpose) }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      const details = await response.json().catch(() => null);
      const rawCode = details?.name || details?.code || 'rejected';
      const providerCode = /^[a-z0-9_-]{1,48}$/i.test(rawCode) ? rawCode : 'rejected';
      const hint = response.status === 403 && isResendSandboxSender(emailFrom)
        ? ' hint=verify_sender_domain_or_configure_smtp'
        : '';
      throw Object.assign(new Error('Email provider rejected the request'), {
        diagnostic: `provider=resend event=rejected status=${response.status} code=${providerCode}${hint}`,
      });
    }
    const data = await response.json().catch(() => null);
    if (!data?.id) {
      throw Object.assign(new Error('Email provider did not confirm acceptance'), {
        diagnostic: 'provider=resend event=missing_acceptance_id',
      });
    }
    return { id: data.id };
  } catch (err) {
    // Provider errors can include recipient addresses, message content, or credentials. Never log them.
    throw mailerError(err?.diagnostic || 'provider=resend event=request_failed', err);
  }
}
