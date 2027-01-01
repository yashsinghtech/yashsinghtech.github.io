# NOVAMART Deployment & Supabase Setup Guide

## 1. Environment Variables

Copy `.env.example` to `.env.local` for local development (never commit `.env.local`):

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-publishable-or-anon-key>
```

Security rule: **Never** place `SUPABASE_SERVICE_ROLE_KEY` or database passwords in `VITE_*` variables or any browser bundle.

## 2. Applying Supabase Migrations

Migrations under `supabase/migrations/` in strict numeric order:

1. `202701010001_initial_schema.sql` — Core tables, constraints, indexes, and triggers.
2. `202701010002_rls_policies.sql` — Row Level Security policies on core tables.
3. `202701010003_transactional_rpcs.sql` — Atomic order, cancellation, inventory, and dashboard RPCs.
4. `202701010004_storage_bucket.sql` — `product-images` public-read bucket & admin write policies.
5. `202701010005_security_and_index_hardening.sql` — Function `REVOKE`/`GRANT` hardening and 11 foreign-key covering indexes.
6. `202701010006_orders_coupons_and_settings.sql` — COD & Order Request checkout, 9-state order lifecycle (including `rejected`), coupons, rich product fields, store settings, customer summaries, admin audit logs, and contact messages.
7. `202701010007_orders_coupons_rls.sql` — RLS policies for store settings, coupons, redemptions, audit logs, and contact messages.

Then run `supabase/seed.sql` (safe & repeatable with `ON CONFLICT DO NOTHING`).

## 3. First Admin User

Admin privileges are enforced strictly in PostgreSQL via `public.admin_roles`. Self-promotion from the browser is blocked by RLS.

```sql
insert into public.admin_roles (user_id, role)
values ('<USER-UUID>', 'super_admin')
on conflict (user_id) do nothing;
```

## 4. Supabase Auth Redirect URLs

In **Supabase Dashboard -> Authentication -> URL Configuration**, add your Site URL and Redirect URLs:
- Live Cloudflare Pages production URL: `https://novamart-6px.pages.dev/` (and `https://novamart-6px.pages.dev/**` in Redirect URLs)
- Production GitHub Pages URL: `https://yashsinghtech.github.io/projects/dynamic-websites/novamart/`
- Local Vite dev: `http://localhost:5173/projects/dynamic-websites/novamart/app.html` (or `http://127.0.0.1:5174/projects/dynamic-websites/novamart/`)

## 5. Free Commercial-Friendly Deployment Options

### Option A: Cloudflare Pages Free (Recommended for Commercial E-Commerce)
Cloudflare Pages Free permits commercial e-commerce storefronts with unlimited static bandwidth and requests, automatic HTTPS on `*.pages.dev`, 500 builds/month, and zero recurring cost:
- **Root Directory**: `projects/dynamic-websites/novamart` (if deploying from the portfolio repo) or `.`
- **Build Command**: `VITE_BASE_PATH=/ npm run build`
- **Build Output Directory**: `dist`
- **Environment Variables**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
- **SPA Routing**: Configured via `dist/_redirects` (`/* /index.html 200`).
- **Direct CLI deploy**: `npx wrangler pages deploy dist --project-name novamart`

> Note: Vercel Hobby prohibits commercial e-commerce use under its fair-use terms. Netlify Free permits commercial use with a 300 credits/month cap.

### Option B: GitHub Pages (Portfolio Subpath)
`npm run build` (with default `VITE_BASE_PATH=/projects/dynamic-websites/novamart/`) outputs static assets to `bundles/` and `index.html`, using `HashRouter` so refreshing any route works cleanly.

## 6. SEO & Search Console
- `robots.txt` and `sitemap.xml` are included in `dist/` and at the project root.
- Private routes (`/account`, `/wishlist`, `/orders`, `/checkout`, `/admin`, `/login`, `/register`, `/forgot-password`, `/reset-password`) dynamically set `<meta name="robots" content="noindex, nofollow">`.
- Product pages emit `Product` and `BreadcrumbList` JSON-LD structured data.
