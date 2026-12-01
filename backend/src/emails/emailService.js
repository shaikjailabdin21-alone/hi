import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const testOutbox = [];

let cachedTransporter = null;
let cachedTransportKey = '';

export function normalizeSmtpHost(rawHost = '') {
  const cleaned = String(rawHost || '')
    .trim()
    .replace(/^(smtps?|https?):\/\//i, '')
    .replace(/\/.*$/, '')
    .trim();

  if (!cleaned) return '';

  if (cleaned.includes('@')) {
    const suggested = cleaned.replace(/@/g, '.');
    throw new AppError(
      `Invalid SMTP_HOST "${cleaned}": hostnames must not contain "@". Did you mean "${suggested}"?`,
      502,
      'SMTP_CONFIG_ERROR'
    );
  }

  if (/\s/.test(cleaned) || !/^[a-zA-Z0-9.-]+$/.test(cleaned)) {
    throw new AppError(
      `Invalid SMTP_HOST "${cleaned}". Please configure a valid SMTP server hostname (e.g. smtp.gmail.com).`,
      502,
      'SMTP_CONFIG_ERROR'
    );
  }

  return cleaned;
}

export function resetTransporterCache() {
  cachedTransporter = null;
  cachedTransportKey = '';
}

function getSmtpConfig() {
  const host = normalizeSmtpHost(
    process.env.SMTP_HOST !== undefined ? process.env.SMTP_HOST : env.smtp.host
  );
  const port = Number(
    process.env.SMTP_PORT !== undefined ? process.env.SMTP_PORT || 587 : env.smtp.port
  );
  const rawSecure = process.env.SMTP_SECURE;
  const secure =
    rawSecure !== undefined && rawSecure !== ''
      ? rawSecure === 'true'
      : port === 465 || env.smtp.secure;
  const user = (
    process.env.SMTP_USER !== undefined ? process.env.SMTP_USER : env.smtp.user
  ).trim();
  const pass = (
    process.env.SMTP_PASS !== undefined ? process.env.SMTP_PASS : env.smtp.pass
  ).trim();
  const from = (
    process.env.SMTP_FROM !== undefined ? process.env.SMTP_FROM : env.smtp.from
  ).trim();

  return { host, port, secure, user, pass, from };
}

function isTestOutboxMode() {
  return (
    (env.isTest || process.env.VITEST === 'true' || process.env.NODE_ENV === 'test') &&
    process.env.ENABLE_TEST_SMTP !== 'true'
  );
}

function getTransporter() {
  if (isTestOutboxMode()) {
    return {
      transporter: nodemailer.createTransport({ jsonTransport: true }),
      cfg: { host: '', from: env.smtp.from },
    };
  }

  const cfg = getSmtpConfig();
  const key = `${cfg.host}:${cfg.port}:${cfg.secure}:${cfg.user}`;

  if (cachedTransporter && cachedTransportKey === key) {
    return { transporter: cachedTransporter, cfg };
  }

  if (cfg.host && cfg.user && cfg.pass) {
    cachedTransporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
    });
    cachedTransportKey = key;
    return { transporter: cachedTransporter, cfg };
  }

  // Fallback JSON transport in non-SMTP dev/test environments
  cachedTransporter = nodemailer.createTransport({
    jsonTransport: true,
  });
  cachedTransportKey = 'json';
  return { transporter: cachedTransporter, cfg };
}

export function getTestOutbox() {
  return testOutbox;
}

export function clearTestOutbox() {
  testOutbox.length = 0;
}

export async function sendOtpEmail({ to, name, otp, purpose }) {
  const isReset = purpose === 'password_reset';
  const subject = isReset
    ? 'Fullness Labs — Password Reset Verification Code'
    : 'Fullness Labs — Verify Your Email Address';

  const heading = isReset ? 'Reset your password' : 'Verify your email address';
  const description = isReset
    ? 'Use the 6-digit verification code below to reset your Fullness Labs account password.'
    : 'Welcome to Fullness Labs! Enter the 6-digit verification code below to activate your account.';

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; background: #080D1B; color: #F8FAFC; padding: 32px; border-radius: 12px; max-width: 520px; margin: 0 auto;">
      <div style="margin-bottom: 20px;">
        <span style="color: #20D9F2; font-weight: 700; font-size: 18px;">Fullness Labs</span>
        <span style="color: #94A3B8; font-size: 13px; margin-left: 8px;">AI Resume Builder</span>
      </div>
      <h2 style="margin: 0 0 12px; color: #FFFFFF; font-size: 22px;">${heading}</h2>
      <p style="margin: 0 0 24px; color: #CBD5E1; line-height: 1.6;">Hi ${name || 'there'},<br/>${description}</p>
      <div style="background: #151D32; border: 1px solid #7548F5; border-radius: 10px; padding: 18px; text-align: center; margin-bottom: 24px;">
        <span style="font-family: monospace; font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #20D9F2;">${otp}</span>
      </div>
      <p style="margin: 0; color: #94A3B8; font-size: 13px;">
        This code expires in ${env.otpExpiresMinutes} minutes. If you did not request this, you can safely ignore this email.
      </p>
    </div>
  `;

  const text = `${heading}\n\nYour Fullness Labs verification code is: ${otp}\nThis code expires in ${env.otpExpiresMinutes} minutes.`;

  const { transporter, cfg } = getTransporter();

  let info;
  try {
    info = await transporter.sendMail({
      from: cfg.from,
      to,
      subject,
      text,
      html,
    });
  } catch (err) {
    if (err?.isOperational) throw err;
    throw new AppError(
      env.isProduction
        ? 'Unable to deliver verification email right now. Please try again shortly.'
        : `Email delivery failed (${err.code || 'SMTP_ERROR'}: ${err.message}). Verify SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS in backend/.env.`,
      502,
      'EMAIL_DELIVERY_FAILED'
    );
  }

  if (!cfg.host) {
    if (env.isTest || process.env.VITEST === 'true') {
      testOutbox.push({ to, subject, otp, purpose, sentAt: new Date() });
    } else if (!env.isProduction) {
      // Development preview log only when SMTP is not configured
      console.info(`[Fullness Labs Dev Email] To: ${to} | Subject: ${subject} | OTP: ${otp}`);
    }
  }

  return info;
}
