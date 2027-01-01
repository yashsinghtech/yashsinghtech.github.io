-- Data-model rehearsal only. Run with 002_seed_rehearsal.sql in the same session.
-- Temporary tables disappear on rollback. This is not a deployable migration.
begin;
create temporary table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  image_url text,
  created_at timestamptz not null default now()
) on commit drop;
create temporary table products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references categories(id),
  name text not null,
  slug text not null unique,
  description text not null,
  price_paise bigint not null check (price_paise >= 0),
  compare_at_price_paise bigint check (compare_at_price_paise >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  image_url text,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
) on commit drop;
create index on products(category_id);
create index on products(created_at);
