import assert from 'node:assert/strict';
import test from 'node:test';
import worker, { cleanSingleLine, escapeHtml, isAllowedOrigin, validateContactPayload } from './worker.js';

test('CORS allows GitHub Pages and localhost origins and blocks arbitrary domains', () => {
  assert.equal(isAllowedOrigin('https://yashsinghtech.github.io'), true);
  assert.equal(isAllowedOrigin('http://127.0.0.1:5173'), true);
  assert.equal(isAllowedOrigin('https://evil.example'), false);
});

test('Sanitizer strips CRLF and escapes HTML safely', () => {
  assert.equal(cleanSingleLine('Hello\r\nBcc: evil@test.com', 100), 'Hello Bcc: evil@test.com');
  assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
});

test('Validation blocks honeypot spam and incomplete payloads', () => {
  const spam = validateContactPayload({
    name: 'Bot',
    email: 'bot@example.com',
    subject: 'Hi',
    service: 'Web Development',
    message: 'This is spam content.',
    company: 'SpamCorp',
  });
  assert.equal(spam.spam, true);

  const badEmail = validateContactPayload({
    name: 'Aarav',
    email: 'invalid-email',
    subject: 'Project Inquiry',
    service: 'Web Development',
    message: 'Need a modern landing page.',
  });
  assert.ok(badEmail.error);
});

test('POST /api/contact returns 503 honestly when email provider secrets are missing', async () => {
  const req = new Request('https://example.workers.dev/api/contact', {
    method: 'POST',
    headers: {
      Origin: 'https://yashsinghtech.github.io',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: 'Riya Sharma',
      email: 'riya@example.com',
      subject: 'Android App Collaboration',
      service: 'Android App Development',
      message: 'Would like to discuss a utility app concept.',
    }),
  });
  const res = await worker.fetch(req, { ALLOWED_ORIGIN: 'https://yashsinghtech.github.io' });
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.ok, false);
  assert.equal(body.delivered, false);
  assert.equal(body.code, 'EMAIL_PROVIDER_NOT_CONFIGURED');
});

test('GET /api/health reports DB and provider state without exposing destination email', async () => {
  const req = new Request('https://example.workers.dev/api/health', { method: 'GET' });
  const res = await worker.fetch(req, { CONTACT_TO_EMAIL: 'secret@example.com' });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.emailConfigured, false);
  assert.equal(body.dbConfigured, false);
  assert.equal(JSON.stringify(body).includes('secret@example.com'), false);
});

test('POST /api/contact sends through configured provider without leaking recipient email', async () => {
  const originalFetch = globalThis.fetch;
  let capturedBody = null;
  globalThis.fetch = async (_url, init) => {
    capturedBody = JSON.parse(init.body);
    return new Response(JSON.stringify({ messageId: 'msg_123' }), { status: 201 });
  };
  try {
    const req = new Request('https://example.workers.dev/api/contact', {
      method: 'POST',
      headers: {
        Origin: 'https://yashsinghtech.github.io',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Kabir Verma',
        email: 'kabir@example.com',
        subject: 'Website Redesign',
        service: 'Web Development',
        message: 'Looking to collaborate on a responsive storefront.',
      }),
    });
    const res = await worker.fetch(req, {
      ALLOWED_ORIGIN: 'https://yashsinghtech.github.io',
      CONTACT_TO_EMAIL: 'private-dest@example.com',
      BREVO_API_KEY: 'test-brevo-key',
    });
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(json.delivered, true);
    assert.equal(JSON.stringify(json).includes('private-dest@example.com'), false);
    assert.equal(capturedBody.to[0].email, 'private-dest@example.com');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
