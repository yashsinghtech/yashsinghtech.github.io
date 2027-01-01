-- NOVAMART production schema migration 005: Security privilege hardening & foreign-key covering indexes.

-- 1. Revoke EXECUTE from anon/authenticated on internal trigger and helper functions
-- (Triggers execute with table/function owner semantics; clients must never call trigger/internal functions via RPC.)
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.ensure_product_inventory() from public, anon, authenticated;
revoke all on function public.ensure_variant_inventory() from public, anon, authenticated;
revoke all on function public.sync_inventory_to_catalog() from public, anon, authenticated;
revoke all on function public._restore_order_stock(public.orders, uuid, text) from public, anon, authenticated;

-- 2. Revoke EXECUTE from anon on authenticated-only customer and admin RPCs
-- (Authenticated role retains EXECUTE; each function enforces auth.uid() and/or public.is_admin() internally.)
revoke execute on function public.ensure_customer_workspace() from public, anon;
grant execute on function public.ensure_customer_workspace() to authenticated;

revoke execute on function public.place_order(jsonb, text, text, text, jsonb, text, text, boolean) from public, anon;
grant execute on function public.place_order(jsonb, text, text, text, jsonb, text, text, boolean) to authenticated;

revoke execute on function public.cancel_order(uuid, text) from public, anon;
grant execute on function public.cancel_order(uuid, text) to authenticated;

revoke execute on function public.admin_update_order_status(uuid, text, text, text) from public, anon;
grant execute on function public.admin_update_order_status(uuid, text, text, text) to authenticated;

revoke execute on function public.admin_adjust_inventory(uuid, uuid, integer, text, integer) from public, anon;
grant execute on function public.admin_adjust_inventory(uuid, uuid, integer, text, integer) to authenticated;

revoke execute on function public.admin_dashboard_summary() from public, anon;
grant execute on function public.admin_dashboard_summary() to authenticated;

-- Note: public.is_admin() intentionally keeps EXECUTE for anon and authenticated because
-- public storefront RLS policies (categories, products, product_images, product_variants)
-- evaluate `(is_active = true) or public.is_admin()` for both anon and authenticated callers.

-- 3. Add covering indexes for the 11 foreign-key columns flagged by performance advisors
create index if not exists idx_admin_roles_granted_by on public.admin_roles(granted_by);
create index if not exists idx_cart_items_product_id on public.cart_items(product_id);
create index if not exists idx_cart_items_variant_id on public.cart_items(variant_id);
create index if not exists idx_inventory_history_actor_id on public.inventory_history(actor_id);
create index if not exists idx_inventory_history_inventory_id on public.inventory_history(inventory_id);
create index if not exists idx_inventory_history_order_id on public.inventory_history(order_id);
create index if not exists idx_inventory_history_variant_id on public.inventory_history(variant_id);
create index if not exists idx_order_items_product_id on public.order_items(product_id);
create index if not exists idx_order_items_variant_id on public.order_items(variant_id);
create index if not exists idx_order_status_history_changed_by on public.order_status_history(changed_by);
create index if not exists idx_wishlist_items_product_id on public.wishlist_items(product_id);
