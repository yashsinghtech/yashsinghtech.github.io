# NOVAMART

NOVAMART is a fictional portfolio project. This checkout contains a **partial development preview**. It is not a deployed or complete commerce backend.

## Run the preview

Install Node.js 22.12 or newer, then run:

    npm ci
    npm run dev
    npm test
    npm run build

Open `http://localhost:5173/projects/dynamic-websites/novamart/app.html` during development for the Vite source entry and hot reload. The build writes the static entry to `index.html` and compiled assets to `bundles/` for the portfolio subdirectory. Hash routing supports refreshing routes on GitHub Pages. Rebuild after changing source or build configuration.

The cart includes stock-limited quantities, estimated totals and notifications. The demo checkout can validate and review fictional delivery details locally. It does not submit orders or store those details.

## Database configuration

Copy `.env.example` to `.env.local` and set the Supabase project URL and publishable key for a separately configured project. These values are read at build time. The preview fetches categories and products from PostgreSQL through the Supabase SDK. Without configuration it displays an unavailable state. The guest cart uses local storage only for temporary selections.

For a future GitHub Pages build, supply `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as build environment variables from repository variables. Never add private keys to source or frontend builds. This repository does not contain a configured Supabase project.

## Database drafts

The two files in `supabase/drafts/` are a temporary catalog data-model rehearsal. Run them together in one PostgreSQL session to examine the model and repeatable sample data. The final rollback discards the temporary tables. They are deliberately not production migrations.

`supabase/seed.sql` contains the 24 fictional products and six categories for a future production catalog. It preserves existing rows with matching slugs. It requires the completed catalog schema and has not been applied remotely.

`src/repositories.ts` adds typed Supabase data adapters for catalog changes, profiles, carts, wishlists, addresses, order reads and inventory history. These adapters are not wired into the interface. Their table and column contracts require a completed database schema. No remote writes have been tested.

## Remaining work

The supplied project URL is `https://yicncaleajwpikjmqvjp.supabase.co`. A read-only catalog request reached the endpoint and returned HTTP 404 / `PGRST205` for `public.products`. The catalog is not ready. Local Vite configuration now loads both variables from `.env.local` after removing a UTF-8 BOM and filling the empty URL.

Product details support an optional `image_urls` array alongside `image_url` and show related products from the catalog. These views require a populated catalog to verify end to end.

The application still needs a separately completed backend, authentication, account and admin authorization, persistent orders and inventory operations, storage integration, production migrations, and real Supabase integration testing. Checkout submission and administrative operations are unavailable. No real payments or fulfilment are supported. The preview has not been deployed to GitHub Pages.

## Photography

Images are from Unsplash and are used as illustrative photography for fictional products. Sources are the following photo identifiers.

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
