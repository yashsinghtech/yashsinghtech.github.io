-- NOVAMART production schema migration 002: Row Level Security policies.

alter table public.profiles enable row level security;
alter table public.admin_roles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.inventory enable row level security;
alter table public.inventory_history enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- Profiles: users read/update only their own profile; admins can read customer profiles for order support
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id or public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Admin roles: users can check only their own row; admins can view roster; NO client write policies
drop policy if exists "admin_roles_select_own_or_admin" on public.admin_roles;
create policy "admin_roles_select_own_or_admin" on public.admin_roles
  for select to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

-- Categories: public reads active only; admin manages all
drop policy if exists "categories_select_public_or_admin" on public.categories;
create policy "categories_select_public_or_admin" on public.categories
  for select to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "categories_insert_admin" on public.categories;
create policy "categories_insert_admin" on public.categories
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "categories_update_admin" on public.categories;
create policy "categories_update_admin" on public.categories
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "categories_delete_admin" on public.categories;
create policy "categories_delete_admin" on public.categories
  for delete to authenticated
  using (public.is_admin());

-- Products: public reads active products in active categories; admin manages all
drop policy if exists "products_select_public_or_admin" on public.products;
create policy "products_select_public_or_admin" on public.products
  for select to anon, authenticated
  using (
    (is_active = true and exists (
      select 1 from public.categories c where c.id = category_id and c.is_active = true
    )) or public.is_admin()
  );

drop policy if exists "products_insert_admin" on public.products;
create policy "products_insert_admin" on public.products
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "products_update_admin" on public.products;
create policy "products_update_admin" on public.products
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products_delete_admin" on public.products;
create policy "products_delete_admin" on public.products
  for delete to authenticated
  using (public.is_admin());

-- Product images
drop policy if exists "product_images_select_public_or_admin" on public.product_images;
create policy "product_images_select_public_or_admin" on public.product_images
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      join public.categories c on c.id = p.category_id
      where p.id = product_id and p.is_active = true and c.is_active = true
    ) or public.is_admin()
  );

drop policy if exists "product_images_insert_admin" on public.product_images;
create policy "product_images_insert_admin" on public.product_images
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "product_images_update_admin" on public.product_images;
create policy "product_images_update_admin" on public.product_images
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "product_images_delete_admin" on public.product_images;
create policy "product_images_delete_admin" on public.product_images
  for delete to authenticated
  using (public.is_admin());

-- Product variants
drop policy if exists "product_variants_select_public_or_admin" on public.product_variants;
create policy "product_variants_select_public_or_admin" on public.product_variants
  for select to anon, authenticated
  using (
    (is_active = true and exists (
      select 1 from public.products p
      join public.categories c on c.id = p.category_id
      where p.id = product_id and p.is_active = true and c.is_active = true
    )) or public.is_admin()
  );

drop policy if exists "product_variants_insert_admin" on public.product_variants;
create policy "product_variants_insert_admin" on public.product_variants
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "product_variants_update_admin" on public.product_variants;
create policy "product_variants_update_admin" on public.product_variants
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "product_variants_delete_admin" on public.product_variants;
create policy "product_variants_delete_admin" on public.product_variants
  for delete to authenticated
  using (public.is_admin());

-- Inventory & inventory history: admin read-only/admin-managed via RPCs
drop policy if exists "inventory_select_admin" on public.inventory;
create policy "inventory_select_admin" on public.inventory
  for select to authenticated
  using (public.is_admin());

drop policy if exists "inventory_history_select_admin" on public.inventory_history;
create policy "inventory_history_select_admin" on public.inventory_history
  for select to authenticated
  using (public.is_admin());

-- Carts & cart items: strictly isolated per user
drop policy if exists "carts_own" on public.carts;
create policy "carts_own" on public.carts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "cart_items_own" on public.cart_items;
create policy "cart_items_own" on public.cart_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Wishlists & wishlist items: strictly isolated per user
drop policy if exists "wishlists_own" on public.wishlists;
create policy "wishlists_own" on public.wishlists
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "wishlist_items_own" on public.wishlist_items;
create policy "wishlist_items_own" on public.wishlist_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Addresses: strictly isolated per user
drop policy if exists "addresses_own" on public.addresses;
create policy "addresses_own" on public.addresses
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Orders, order items, and status history: read own or admin; NO direct client insert/update/delete
drop policy if exists "orders_select_own_or_admin" on public.orders;
create policy "orders_select_own_or_admin" on public.orders
  for select to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

drop policy if exists "order_items_select_own_or_admin" on public.order_items;
create policy "order_items_select_own_or_admin" on public.order_items
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_admin())
    )
  );

drop policy if exists "order_status_history_select_own_or_admin" on public.order_status_history;
create policy "order_status_history_select_own_or_admin" on public.order_status_history
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_admin())
    )
  );

-- Newsletter subscribers: public insert (email validated by table CHECK constraint), admin select/delete only
drop policy if exists "newsletter_insert_any" on public.newsletter_subscribers;
create policy "newsletter_insert_any" on public.newsletter_subscribers
  for insert to anon, authenticated
  with check (email ~* '^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$');

drop policy if exists "newsletter_select_admin" on public.newsletter_subscribers;
create policy "newsletter_select_admin" on public.newsletter_subscribers
  for select to authenticated
  using (public.is_admin());

drop policy if exists "newsletter_delete_admin" on public.newsletter_subscribers;
create policy "newsletter_delete_admin" on public.newsletter_subscribers
  for delete to authenticated
  using (public.is_admin());
