# Portfolio Contact API (Cloudflare Pages Functions + D1)

Serverless contact form endpoint for `https://yashsinghtech.github.io/`.

- Stores zero destination email addresses or API keys in Git or frontend code.
- Enforces strict CORS (`https://yashsinghtech.github.io`), honeypot spam filtering, CRLF & HTML sanitization, D1 IP rate limiting (5 requests / 15 min), and duplicate-submission detection.
- Supports **Brevo Free** (300 emails/day, no credit card) or **Resend Free** (100 emails/day) via Cloudflare Pages encrypted secrets.

## Required Secrets Setup

1. Create a free API key at [Brevo](https://www.brevo.com/) (`BREVO_API_KEY`) or [Resend](https://resend.com/) (`RESEND_API_KEY`).
2. Inside `contact-worker/`, set your secrets securely (never commit secrets or email addresses into source files):

```bash
npx wrangler pages secret put CONTACT_TO_EMAIL --project-name yashsinghtech-contact
# Enter your private destination inbox email

npx wrangler pages secret put BREVO_API_KEY --project-name yashsinghtech-contact
# Paste your Brevo API key (or set RESEND_API_KEY + optional EMAIL_FROM)

npx wrangler pages secret put RATE_LIMIT_SALT --project-name yashsinghtech-contact
# Enter any random passphrase for hashing rate-limit IPs
```
