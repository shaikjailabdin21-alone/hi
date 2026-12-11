import test from 'node:test';
import assert from 'node:assert/strict';
import { getMailConfigWarning, sendCode } from '../src/mailer.js';

test('sendCode uses configured Resend API and confirms recipient request acceptance', async () => {
  const previous = {
    NODE_ENV: process.env.NODE_ENV,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    MAIL_FROM: process.env.MAIL_FROM,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    fetch: globalThis.fetch,
  };
  const requests = [];
  try {
    process.env.NODE_ENV = 'production';
    process.env.RESEND_API_KEY = 're_test_key';
    process.env.EMAIL_FROM = 'Fullness Labs <no-reply@example.org>';
    process.env.MAIL_FROM = '';
    process.env.SMTP_HOST = '';
    process.env.SMTP_USER = '';
    process.env.SMTP_PASS = '';
    globalThis.fetch = async (url, options) => {
      requests.push({ url, options });
      return new Response(JSON.stringify({ id: 'email_123' }), { status: 200 });
    };

    const result = await sendCode('one@example.com', '654321', 'verify-email');
    assert.deepEqual(result, { id: 'email_123' });
    assert.equal(requests[0].url, 'https://api.resend.com/emails');
    const payload = JSON.parse(requests[0].options.body);
    assert.equal(payload.from, process.env.EMAIL_FROM);
    assert.deepEqual(payload.to, ['one@example.com']);
    assert.match(payload.text, /Valid for 3 minutes/);
    assert.match(payload.html, /654321/);
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (key === 'fetch') globalThis.fetch = value;
      else if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('sendCode never logs the OTP or treats provider errors as success', async () => {
  const previous = {
    NODE_ENV: process.env.NODE_ENV,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    MAIL_FROM: process.env.MAIL_FROM,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    fetch: globalThis.fetch,
    log: console.log,
    error: console.error,
  };
  const logs = [];
  try {
    process.env.NODE_ENV = 'development';
    process.env.RESEND_API_KEY = 're_test_key';
    process.env.EMAIL_FROM = 'Fullness Labs <no-reply@example.org>';
    process.env.MAIL_FROM = '';
    process.env.SMTP_HOST = '';
    process.env.SMTP_USER = '';
    process.env.SMTP_PASS = '';
    console.log = (...args) => logs.push(args.join(' '));
    console.error = (...args) => logs.push(args.join(' '));
    globalThis.fetch = async () => new Response('sandbox recipient rejected', { status: 403 });

    await assert.rejects(
      () => sendCode('two@example.com', '789012', 'verify-email'),
      (err) => err.status === 502 && err.message === 'Failed to send OTP. Please try again.'
    );
    assert.equal(logs.some((line) => line.includes('789012')), false);
    assert.ok(logs.some((line) => line.includes('provider=resend') && line.includes('status=403')));

    process.env.RESEND_API_KEY = '';
    await assert.rejects(
      () => sendCode('two@example.com', '111222', 'verify-email'),
      (err) => err.status === 502
    );
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (key === 'fetch') globalThis.fetch = value;
      else if (key === 'log') console.log = value;
      else if (key === 'error') console.error = value;
      else if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('getMailConfigWarning and Resend sandbox diagnostics highlight delivery blockers without leaking secrets', async () => {
  assert.match(
    getMailConfigWarning({ RESEND_API_KEY: 're_key', MAIL_FROM: 'Fullness Labs <onboarding@resend.dev>' }) || '',
    /sandbox/i
  );
  assert.equal(
    getMailConfigWarning({ RESEND_API_KEY: 're_key', EMAIL_FROM: 'Fullness Labs <no-reply@fullnesslabs.tech>' }),
    null
  );
  assert.equal(
    getMailConfigWarning({
      SMTP_HOST: 'smtp.gmail.com',
      SMTP_PORT: '465',
      SMTP_USER: 'owner@gmail.com',
      SMTP_PASS: 'secret',
      MAIL_FROM: 'Fullness Labs <onboarding@resend.dev>',
    }),
    null
  );

  const prevFetch = globalThis.fetch;
  const prevError = console.error;
  const prevKey = process.env.RESEND_API_KEY;
  const prevFrom = process.env.MAIL_FROM;
  const prevEmailFrom = process.env.EMAIL_FROM;
  const prevSmtp = process.env.SMTP_HOST;
  const logs = [];
  try {
    process.env.SMTP_HOST = '';
    process.env.EMAIL_FROM = '';
    process.env.RESEND_API_KEY = 're_test_key';
    process.env.MAIL_FROM = 'Fullness Labs <onboarding@resend.dev>';
    console.error = (...args) => logs.push(args.join(' '));
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ name: 'validation_error', message: 'sandbox' }), { status: 403 });

    await assert.rejects(() => sendCode('other@example.com', '246810', 'verify-email'), (err) => err.status === 502);
    assert.equal(logs.some((line) => line.includes('246810')), false);
    assert.ok(logs.some((line) => line.includes('hint=verify_sender_domain_or_configure_smtp')));
  } finally {
    globalThis.fetch = prevFetch;
    console.error = prevError;
    if (prevKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevKey;
    if (prevFrom === undefined) delete process.env.MAIL_FROM;
    else process.env.MAIL_FROM = prevFrom;
    if (prevEmailFrom === undefined) delete process.env.EMAIL_FROM;
    else process.env.EMAIL_FROM = prevEmailFrom;
    if (prevSmtp === undefined) delete process.env.SMTP_HOST;
    else process.env.SMTP_HOST = prevSmtp;
  }
});
