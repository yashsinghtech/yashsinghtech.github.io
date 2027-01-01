-- NOVAMART production schema migration 007: RLS policies for store settings, coupons, audit logs, and contact messages.

alter table public.store_settings enable row level security;
alter table public.coupons enable row level security;
alter table public.coupon_redemptions enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.contact_messages enable row level security;

-- Store settings: public reads non-secret operational settings; admin updates only
drop policy if exists "store_settings_select_public" on public.store_settings;
create policy "store_settings_select_public" on public.store_settings
  for select to anon, authenticated
  using (true);

drop policy if exists "store_settings_update_admin" on public.store_settings;
create policy "store_settings_update_admin" on public.store_settings
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Coupons: admin full CRUD; customers validate through validate_coupon() RPC
drop policy if exists "coupons_admin_all" on public.coupons;
create policy "coupons_admin_all" on public.coupons
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "coupon_redemptions_select_own_or_admin" on public.coupon_redemptions;
create policy "coupon_redemptions_select_own_or_admin" on public.coupon_redemptions
  for select to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

-- Admin audit logs: admin read only (written strictly by server-side SECURITY DEFINER RPCs)
drop policy if exists "admin_audit_logs_select_admin" on public.admin_audit_logs;
create policy "admin_audit_logs_select_admin" on public.admin_audit_logs
  for select to authenticated
  using (public.is_admin());

drop policy if exists "admin_audit_logs_insert_admin" on public.admin_audit_logs;

-- Contact messages: public/authenticated insert; admin reads and updates status
drop policy if exists "contact_messages_insert_any" on public.contact_messages;
create policy "contact_messages_insert_any" on public.contact_messages
  for insert to anon, authenticated
  with check (
    (user_id is null or user_id = (select auth.uid()))
    and email ~* '^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$'
    and char_length(btrim(message)) >= 10
  );

drop policy if exists "contact_messages_select_admin" on public.contact_messages;
create policy "contact_messages_select_admin" on public.contact_messages
  for select to authenticated
  using (public.is_admin());

drop policy if exists "contact_messages_update_admin" on public.contact_messages;
create policy "contact_messages_update_admin" on public.contact_messages
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
