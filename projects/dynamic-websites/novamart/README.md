# NOVAMART

NOVAMART is a fictional multi-category e-commerce storefront and operations platform built with React, TypeScript, Vite, Tailwind CSS, and Supabase PostgreSQL.

## Local Development

Install Node.js 22.12 or newer, then run:

```bash
npm ci
npm run dev
npm test
npm run build
```

Open `http://localhost:5173/projects/dynamic-websites/novamart/app.html` during development for hot reload. `npm run build` typechecks with `tsc --noEmit`, builds Vite output to `dist/`, and copies assets to `bundles/` + `index.html` for the portfolio subpath.

## Implemented Capabilities

- **Customer Storefront**: Responsive navigation & mobile menu, hero & promo strip, categories, featured / best-selling / latest sections, catalogue search (name, SKU, description), category/price/stock filters, sorting, pagination, product galleries & variants, related products, and Supabase-backed newsletter signup.
- **Authentication & Customer Account**: Supabase email/password registration, login, logout, persistent sessions, password recovery, protected routes, profile management, saved addresses CRUD with single default enforcement, wishlist persistence, and order history/detail with self-service cancellation.
- **Cart & Transactional Checkout**: LocalStorage guest cart with stock clamping, server-persisted customer carts, safe guest-to-user merge on login, integer-paise pricing & shipping (`₹79` below `₹999`, free at `₹999+`), idempotent transactional `place_order` RPC, and clearly labeled **Demo / Manual Order** checkout (no card numbers, UPI PINs, or banking passwords collected).
- **Admin Dashboard (`/admin`)**: Protected by database-verified `admin_roles` and `is_admin()` RLS/RPC checks. Includes real database KPIs & charts, product/variant CRUD, Supabase Storage (`product-images` bucket) uploads, category management, order fulfillment transitions with status history, and audited inventory adjustments.

## Database & Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for:

- Environment variables (`.env.local` / `.env.example`)
- Applying `supabase/migrations/202701010001..0004` and `supabase/seed.sql`
- Provisioning your first administrator in `public.admin_roles`
- Auth redirect URLs and the production security checklist

## Photography

Images in `images/` are illustrative Unsplash photography used for fictional demonstration products:

| File | Unsplash photo ID |
| --- | --- |
| headphones.jpg | 1505740420928-5e560c06d30e |
| camera.jpg | 1516035069371-29a1b244cc32 |
| watch.jpg | 1523275335684-37898b6baf30 |
| sneakers.jpg | 1542291026-7eec264c27ff |
| lamp.jpg | 1507473885765-e6ed057f782c |
| skincare.jpg | 1608248543803-ba4f8c70ae0b |
| bag.jpg | 1548036328-c9fa89d128fa |
| fitness.jpg | 1517836357463-d25dfeac3438 |

Inter and Plus Jakarta Sans are distributed with their license files in `fonts/`.
