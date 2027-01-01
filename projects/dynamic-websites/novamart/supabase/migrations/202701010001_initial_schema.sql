-- NOVAMART production schema migration 001: Core tables, constraints, indexes, and sync triggers.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Customer profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  phone text check (phone is null or phone ~ '^[6-9][0-9]{9}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Secure administrator role table (never client-writable)
create table if not exists public.admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('admin', 'super_admin')),
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Non-recursive helper to check admin status safely inside RLS policies and RPCs
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.admin_roles ar where ar.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null default '',
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_categories_active_sort on public.categories(is_active, sort_order, name);

drop trigger if exists set_categories_updated_at on public.categories;
create trigger set_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- Products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  sku text not null unique check (char_length(btrim(sku)) between 1 and 64),
  name text not null check (char_length(btrim(name)) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null check (char_length(btrim(description)) >= 1),
  price_paise bigint not null check (price_paise >= 0),
  compare_at_price_paise bigint check (compare_at_price_paise is null or compare_at_price_paise >= price_paise),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  image_url text,
  image_urls text[] not null default '{}',
  is_active boolean not null default false,
  is_featured boolean not null default false,
  sales_count integer not null default 0 check (sales_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category_active on public.products(category_id, is_active);
create index if not exists idx_products_active_created on public.products(is_active, created_at desc);
create index if not exists idx_products_active_price on public.products(is_active, price_paise);
create index if not exists idx_products_active_sales on public.products(is_active, sales_count desc);
create index if not exists idx_products_featured on public.products(is_active, is_featured) where is_featured = true;

drop trigger if exists set_products_updated_at on public.products;
create trigger set_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- Product images gallery table
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text,
  image_url text not null check (char_length(btrim(image_url)) >= 1),
  alt_text text not null default '',
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product on public.product_images(product_id, sort_order, created_at);

-- Product variants
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique check (char_length(btrim(sku)) between 1 and 64),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  option_values jsonb not null default '{}'::jsonb,
  price_paise bigint not null check (price_paise >= 0),
  compare_at_price_paise bigint check (compare_at_price_paise is null or compare_at_price_paise >= price_paise),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_product_variants_product on public.product_variants(product_id, is_active);

drop trigger if exists set_product_variants_updated_at on public.product_variants;
create trigger set_product_variants_updated_at
  before update on public.product_variants
  for each row execute function public.set_updated_at();

-- Inventory ledger (authoritative stock per product or variant)
create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete cascade,
  quantity_available integer not null default 0 check (quantity_available >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_inventory_product_root
  on public.inventory(product_id) where variant_id is null;
create unique index if not exists idx_inventory_variant
  on public.inventory(variant_id) where variant_id is not null;
create index if not exists idx_inventory_low_stock
  on public.inventory(quantity_available, low_stock_threshold);

drop trigger if exists set_inventory_updated_at on public.inventory;
create trigger set_inventory_updated_at
  before update on public.inventory
  for each row execute function public.set_updated_at();

-- Keep inventory rows initialized and synchronized with product/variant stock_quantity
create or replace function public.ensure_product_inventory()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.inventory(product_id, variant_id, quantity_available)
  values (new.id, null, new.stock_quantity)
  on conflict (product_id) where variant_id is null do nothing;
  return new;
end;
$$;

drop trigger if exists trg_products_ensure_inventory on public.products;
create trigger trg_products_ensure_inventory
  after insert on public.products
  for each row execute function public.ensure_product_inventory();

create or replace function public.ensure_variant_inventory()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.inventory(product_id, variant_id, quantity_available)
  values (new.product_id, new.id, new.stock_quantity)
  on conflict (variant_id) where variant_id is not null do nothing;
  return new;
end;
$$;

drop trigger if exists trg_variants_ensure_inventory on public.product_variants;
create trigger trg_variants_ensure_inventory
  after insert on public.product_variants
  for each row execute function public.ensure_variant_inventory();

create or replace function public.sync_inventory_to_catalog()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_variant_sum integer;
begin
  if new.variant_id is null then
    update public.products
      set stock_quantity = new.quantity_available
      where id = new.product_id
        and stock_quantity is distinct from new.quantity_available;
  else
    update public.product_variants
      set stock_quantity = new.quantity_available
      where id = new.variant_id
        and stock_quantity is distinct from new.quantity_available;

    select coalesce(sum(pv.stock_quantity), 0) into v_variant_sum
      from public.product_variants pv
      where pv.product_id = new.product_id and pv.is_active = true;

    update public.products
      set stock_quantity = v_variant_sum
      where id = new.product_id
        and exists (select 1 from public.product_variants pv where pv.product_id = new.product_id and pv.is_active = true)
        and stock_quantity is distinct from v_variant_sum;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_inventory_sync_catalog on public.inventory;
create trigger trg_inventory_sync_catalog
  after insert or update of quantity_available on public.inventory
  for each row execute function public.sync_inventory_to_catalog();

-- Carts and cart items
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_carts_updated_at on public.carts;
create trigger set_carts_updated_at
  before update on public.carts
  for each row execute function public.set_updated_at();

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete cascade,
  quantity integer not null check (quantity > 0 and quantity <= 99),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_cart_items_unique_line
  on public.cart_items(cart_id, product_id, coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index if not exists idx_cart_items_user on public.cart_items(user_id);

drop trigger if exists set_cart_items_updated_at on public.cart_items;
create trigger set_cart_items_updated_at
  before update on public.cart_items
  for each row execute function public.set_updated_at();

create or replace function public.verify_cart_item_owner()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if not exists (select 1 from public.carts c where c.id = new.cart_id and c.user_id = new.user_id) then
    raise exception 'Cart does not belong to user.' using errcode = '42501';
  end if;
  if new.variant_id is not null and not exists (
    select 1 from public.product_variants pv where pv.id = new.variant_id and pv.product_id = new.product_id
  ) then
    raise exception 'Variant does not belong to product.' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_cart_items_verify_owner on public.cart_items;
create trigger trg_cart_items_verify_owner
  before insert or update on public.cart_items
  for each row execute function public.verify_cart_item_owner();

-- Wishlists and wishlist items
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_wishlists_updated_at on public.wishlists;
create trigger set_wishlists_updated_at
  before update on public.wishlists
  for each row execute function public.set_updated_at();

create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  wishlist_id uuid not null references public.wishlists(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (wishlist_id, product_id)
);

create index if not exists idx_wishlist_items_user on public.wishlist_items(user_id);

create or replace function public.verify_wishlist_item_owner()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if not exists (select 1 from public.wishlists w where w.id = new.wishlist_id and w.user_id = new.user_id) then
    raise exception 'Wishlist does not belong to user.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_wishlist_items_verify_owner on public.wishlist_items;
create trigger trg_wishlist_items_verify_owner
  before insert or update on public.wishlist_items
  for each row execute function public.verify_wishlist_item_owner();

-- Customer addresses
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 60),
  recipient_name text not null check (char_length(btrim(recipient_name)) between 2 and 120),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  line1 text not null check (char_length(btrim(line1)) between 3 and 240),
  line2 text not null default '',
  city text not null check (char_length(btrim(city)) between 2 and 100),
  state text not null check (char_length(btrim(state)) between 2 and 100),
  postal_code text not null check (postal_code ~ '^[1-9][0-9]{5}$'),
  country text not null default 'India',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_addresses_user on public.addresses(user_id, created_at);
create unique index if not exists idx_addresses_one_default_per_user
  on public.addresses(user_id) where is_default = true;

drop trigger if exists set_addresses_updated_at on public.addresses;
create trigger set_addresses_updated_at
  before update on public.addresses
  for each row execute function public.set_updated_at();

create or replace function public.handle_default_address()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.is_default then
    update public.addresses
      set is_default = false
      where user_id = new.user_id and id <> new.id and is_default = true;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_addresses_default on public.addresses;
create trigger trg_addresses_default
  before insert or update of is_default on public.addresses
  for each row execute function public.handle_default_address();

-- Orders and order line snapshots
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  order_number text not null unique,
  status text not null default 'pending' check (status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  payment_method text not null default 'demo_manual' check (payment_method in ('demo_manual')),
  payment_status text not null default 'demo_pending' check (payment_status in ('demo_pending', 'demo_confirmed')),
  subtotal_paise bigint not null check (subtotal_paise >= 0),
  shipping_paise bigint not null default 0 check (shipping_paise >= 0),
  total_paise bigint not null check (total_paise = subtotal_paise + shipping_paise),
  customer_name text not null check (char_length(btrim(customer_name)) >= 2),
  customer_email text not null,
  customer_phone text not null,
  delivery_address jsonb not null,
  notes text not null default '',
  idempotency_key text not null,
  cancelled_at timestamptz,
  stock_restored_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create index if not exists idx_orders_user_created on public.orders(user_id, created_at desc);
create index if not exists idx_orders_status_created on public.orders(status, created_at desc);

drop trigger if exists set_orders_updated_at on public.orders;
create trigger set_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name_snapshot text not null,
  variant_name_snapshot text,
  product_sku_snapshot text not null,
  unit_price_paise bigint not null check (unit_price_paise >= 0),
  quantity integer not null check (quantity > 0),
  line_total_paise bigint not null check (line_total_paise = unit_price_paise * quantity),
  created_at timestamptz not null default now()
);

create index if not exists idx_order_items_order on public.order_items(order_id);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status text check (from_status is null or from_status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  to_status text not null check (to_status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  changed_by uuid references auth.users(id) on delete set null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_order_status_history_order on public.order_status_history(order_id, created_at);

-- Inventory audit history
create table if not exists public.inventory_history (
  id uuid primary key default gen_random_uuid(),
  inventory_id uuid not null references public.inventory(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  change_quantity integer not null check (change_quantity <> 0),
  quantity_before integer not null check (quantity_before >= 0),
  quantity_after integer not null check (quantity_after >= 0),
  reason text not null check (char_length(btrim(reason)) >= 1),
  created_at timestamptz not null default now()
);

create index if not exists idx_inventory_history_product on public.inventory_history(product_id, created_at desc);

-- Newsletter subscribers
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email ~* '^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$'),
  created_at timestamptz not null default now()
);

-- Provision profile, cart, and wishlist whenever a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles(id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(nullif(btrim(new.raw_user_meta_data->>'full_name'), ''), '')
  )
  on conflict (id) do update
    set email = excluded.email;

  insert into public.carts(user_id) values (new.id) on conflict (user_id) do nothing;
  insert into public.wishlists(user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
