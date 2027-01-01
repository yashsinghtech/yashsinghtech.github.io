const ALLOWED_SERVICES = new Set([
  'Web Development',
  'Android App Development',
  'UI/UX & Graphic Design',
  'Photo & Video Editing',
  'Data Analytics & AI',
  'Cybersecurity & Digital Marketing',
  'Other',
]);

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function cleanSingleLine(value, maxLen) {
  return String(value ?? '')
    .replace(/[\r\n\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function cleanMessage(value, maxLen) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isAllowedOrigin(origin, configuredOrigin) {
  if (!origin) return false;
  if (origin === (configuredOrigin || 'https://yashsinghtech.github.io')) return true;
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d{2,5})?$/.test(origin);
}

function corsHeaders(origin, allowed) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };
  if (allowed && origin) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
    headers['Access-Control-Max-Age'] = '86400';
  }
  return headers;
}

async function sha256Hex(input) {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function validateContactPayload(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Invalid request payload.' };
  }

  // Honeypot field must stay empty for real visitors
  if (String(body.company || body.website || '').trim() !== '') {
    return { spam: true, error: 'Submission blocked by spam filter.' };
  }

  const name = cleanSingleLine(body.name, 80);
  const email = cleanSingleLine(body.email, 120).toLowerCase();
  const subject = cleanSingleLine(body.subject, 140);
  const service = cleanSingleLine(body.service, 80);
  const message = cleanMessage(body.message, 2500);

  if (name.length < 2) {
    return { error: 'Please enter your full name (at least 2 characters).' };
  }
  if (!EMAIL_RE.test(email)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (subject.length < 2) {
    return { error: 'Please enter a brief subject (at least 2 characters).' };
  }
  if (!ALLOWED_SERVICES.has(service)) {
    return { error: 'Please select a valid service or project type.' };
  }
  if (message.length < 10) {
    return { error: 'Please write a message of at least 10 characters.' };
  }

  return { data: { name, email, subject, service, message } };
}

async function sendViaResend(env, payload) {
  const from = env.EMAIL_FROM || 'Yash Singh Portfolio <onboarding@resend.dev>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [env.CONTACT_TO_EMAIL],
      reply_to: payload.email,
      subject: `[Portfolio · ${payload.service}] ${payload.subject}`,
      text:
        `New portfolio inquiry\n\n` +
        `Name: ${payload.name}\n` +
        `Email: ${payload.email}\n` +
        `Service: ${payload.service}\n` +
        `Subject: ${payload.subject}\n\n` +
        `Message:\n${payload.message}\n`,
      html:
        `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827">` +
        `<h2 style="margin-bottom:12px">New Portfolio Inquiry</h2>` +
        `<p><strong>Name:</strong> ${escapeHtml(payload.name)}<br>` +
        `<strong>Email:</strong> ${escapeHtml(payload.email)}<br>` +
        `<strong>Service / Project Type:</strong> ${escapeHtml(payload.service)}<br>` +
        `<strong>Subject:</strong> ${escapeHtml(payload.subject)}</p>` +
        `<hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0">` +
        `<p style="white-space:pre-line">${escapeHtml(payload.message)}</p>` +
        `</div>`,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Resend error (${res.status}): ${errText.slice(0, 200)}`);
  }
  return 'resend';
}

async function sendViaBrevo(env, payload) {
  const senderEmail = env.EMAIL_FROM || env.CONTACT_TO_EMAIL;
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': env.BREVO_API_KEY,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'Yash Singh Portfolio', email: senderEmail },
      to: [{ email: env.CONTACT_TO_EMAIL, name: 'Yash Singh' }],
      replyTo: { email: payload.email, name: payload.name },
      subject: `[Portfolio · ${payload.service}] ${payload.subject}`,
      textContent:
        `New portfolio inquiry\n\n` +
        `Name: ${payload.name}\n` +
        `Email: ${payload.email}\n` +
        `Service: ${payload.service}\n` +
        `Subject: ${payload.subject}\n\n` +
        `Message:\n${payload.message}\n`,
      htmlContent:
        `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827">` +
        `<h2 style="margin-bottom:12px">New Portfolio Inquiry</h2>` +
        `<p><strong>Name:</strong> ${escapeHtml(payload.name)}<br>` +
        `<strong>Email:</strong> ${escapeHtml(payload.email)}<br>` +
        `<strong>Service / Project Type:</strong> ${escapeHtml(payload.service)}<br>` +
        `<strong>Subject:</strong> ${escapeHtml(payload.subject)}</p>` +
        `<hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0">` +
        `<p style="white-space:pre-line">${escapeHtml(payload.message)}</p>` +
        `</div>`,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Brevo error (${res.status}): ${errText.slice(0, 200)}`);
  }
  return 'brevo';
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const allowed = isAllowedOrigin(origin, env.ALLOWED_ORIGIN);
    const headers = corsHeaders(origin, allowed);

    if (request.method === 'OPTIONS') {
      if (!allowed) {
        return new Response(JSON.stringify({ ok: false, message: 'Origin not allowed.' }), {
          status: 403,
          headers,
        });
      }
      return new Response(null, { status: 204, headers });
    }

    if (request.method === 'GET' && url.pathname === '/api/health') {
      const hasRecipient = Boolean(env.CONTACT_TO_EMAIL);
      const provider = env.RESEND_API_KEY
        ? 'resend'
        : env.BREVO_API_KEY
          ? 'brevo'
          : 'none';
      return new Response(
        JSON.stringify({
          ok: true,
          emailConfigured: hasRecipient && provider !== 'none',
          dbConfigured: Boolean(env.DB),
          provider,
        }),
        { status: 200, headers },
      );
    }

    if (request.method !== 'POST' || url.pathname !== '/api/contact') {
      return new Response(JSON.stringify({ ok: false, message: 'Not found.' }), {
        status: 404,
        headers,
      });
    }

    if (origin && !allowed) {
      return new Response(JSON.stringify({ ok: false, message: 'Origin not permitted.' }), {
        status: 403,
        headers,
      });
    }

    const contentLength = Number(request.headers.get('Content-Length') || 0);
    if (contentLength > 16384) {
      return new Response(JSON.stringify({ ok: false, message: 'Request payload is too large.' }), {
        status: 413,
        headers,
      });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ ok: false, message: 'Invalid JSON request body.' }), {
        status: 400,
        headers,
      });
    }

    const validated = validateContactPayload(body);
    if (validated.error) {
      return new Response(
        JSON.stringify({ ok: false, message: validated.error }),
        { status: 400, headers },
      );
    }

    const { data } = validated;
    const now = Date.now();

    if (env.DB) {
      const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
      const ipHash = await sha256Hex(`${clientIp}|${env.RATE_LIMIT_SALT || 'portfolio-v1'}`);
      const existingRate = await env.DB.prepare(
        'SELECT window_start, count FROM rate_limits WHERE ip_hash = ?',
      )
        .bind(ipHash)
        .first();

      if (existingRate && now - existingRate.window_start < RATE_LIMIT_WINDOW_MS) {
        if (existingRate.count >= RATE_LIMIT_MAX) {
          return new Response(
            JSON.stringify({
              ok: false,
              message: 'Too many messages sent from this network. Please try again in 15 minutes.',
            }),
            {
              status: 429,
              headers: { ...headers, 'Retry-After': '900' },
            },
          );
        }
        await env.DB.prepare('UPDATE rate_limits SET count = count + 1 WHERE ip_hash = ?')
          .bind(ipHash)
          .run();
      } else {
        await env.DB.prepare(
          'INSERT INTO rate_limits (ip_hash, window_start, count) VALUES (?, ?, 1) ' +
            'ON CONFLICT(ip_hash) DO UPDATE SET window_start = excluded.window_start, count = 1',
        )
          .bind(ipHash, now)
          .run();
      }

      const fingerprint = await sha256Hex(`${data.email}|${data.subject}|${data.message}`);
      const dup = await env.DB.prepare(
        'SELECT id FROM contact_submissions WHERE fingerprint = ? AND created_at > ? LIMIT 1',
      )
        .bind(fingerprint, now - DUPLICATE_WINDOW_MS)
        .first();

      if (dup) {
        return new Response(
          JSON.stringify({
            ok: false,
            message: 'This message was already submitted recently. Please wait before resending.',
          }),
          { status: 409, headers },
        );
      }
    }

    const hasRecipient = Boolean(env.CONTACT_TO_EMAIL);
    const hasProvider = Boolean(env.RESEND_API_KEY || env.BREVO_API_KEY);

    if (!hasRecipient || !hasProvider) {
      return new Response(
        JSON.stringify({
          ok: false,
          delivered: false,
          code: 'EMAIL_PROVIDER_NOT_CONFIGURED',
          message:
            'Contact API verified your message, but server-side email delivery credentials are not configured yet.',
        }),
        { status: 503, headers },
      );
    }

    try {
      let providerUsed = 'none';
      if (env.RESEND_API_KEY) {
        providerUsed = await sendViaResend(env, data);
      } else if (env.BREVO_API_KEY) {
        providerUsed = await sendViaBrevo(env, data);
      }

      const submissionId = crypto.randomUUID();
      if (env.DB) {
        const fingerprint = await sha256Hex(`${data.email}|${data.subject}|${data.message}`);
        await env.DB.prepare(
          'INSERT INTO contact_submissions (id, fingerprint, name, sender_email, service, subject, message, delivery_status, provider, created_at) ' +
            'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
          .bind(
            submissionId,
            fingerprint,
            data.name,
            data.email,
            data.service,
            data.subject,
            data.message,
            'sent',
            providerUsed,
            now,
          )
          .run();
      }

      return new Response(
        JSON.stringify({
          ok: true,
          delivered: true,
          id: submissionId,
          message: 'Thank you! Your message has been sent successfully.',
        }),
        { status: 200, headers },
      );
    } catch (err) {
      console.error('Contact delivery failure:', err instanceof Error ? err.message : String(err));
      return new Response(
        JSON.stringify({
          ok: false,
          delivered: false,
          message: 'Unable to deliver your message right now. Please try again shortly.',
        }),
        { status: 502, headers },
      );
    }
  },
};
