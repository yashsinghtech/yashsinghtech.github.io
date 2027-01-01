-- NOVAMART production schema migration 006: COD & Order Request checkout, order lifecycle, coupons, store settings, customer summaries, and audit logs.
-- Zero paid payment gateway or messaging integrations. Additive migration preserving 0001-0005.

-- 1. Rich product attributes (brand, short description, SEO, tags, shipping dimensions)
alter table public.products
  add column if not exists short_description text not null default '',
  add column if not exists brand text not null default '',
  add column if not exists seo_title text not null default '',
  add column if not exists seo_description text not null default '',
  add column if not exists tags text[] not null default '{}',
  add column if not exists weight_grams integer check (weight_grams is null or weight_grams >= 0),
  add column if not exists dimensions_cm text not null default '';

-- 2. Store settings (public-safe operational config; COD & Order Request only)
create table if not exists public.store_settings (
  id boolean primary key default true check (id = true),
  store_name text not null default 'NOVAMART',
  store_logo_url text not null default 'mark.svg',
  store_email text not null default 'support@novamart.example',
  business_phone text not null default '',
  currency text not null default 'INR' check (currency = 'INR'),
  shipping_fee_paise bigint not null default 7900 check (shipping_fee_paise >= 0),
  free_shipping_threshold_paise bigint not null default 99900 check (free_shipping_threshold_paise >= 0),
  tax_rate_bps integer not null default 0 check (tax_rate_bps >= 0 and tax_rate_bps <= 5000),
  order_number_prefix text not null default 'NM' check (order_number_prefix ~ '^[A-Z0-9]{2,8}$'),
  cod_enabled boolean not null default true,
  order_request_enabled boolean not null default true,
  social_links jsonb not null default '{"instagram":"","facebook":"","x":"","youtube":""}'::jsonb,
  policy_content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists set_store_settings_updated_at on public.store_settings;
create trigger set_store_settings_updated_at
  before update on public.store_settings
  for each row execute function public.set_updated_at();

insert into public.store_settings (id) values (true) on conflict (id) do nothing;

-- 3. Coupons and redemptions
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(btrim(code)) and code ~ '^[A-Z0-9_-]{3,32}$'),
  description text not null default '',
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value integer not null check (discount_value > 0),
  min_order_paise bigint not null default 0 check (min_order_paise >= 0),
  max_discount_paise bigint check (max_discount_paise is null or max_discount_paise >= 0),
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  per_customer_limit integer not null default 1 check (per_customer_limit > 0),
  times_used integer not null default 0 check (times_used >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint coupons_percent_max check (discount_type <> 'percent' or discount_value <= 100)
);

drop trigger if exists set_coupons_updated_at on public.coupons;
create trigger set_coupons_updated_at
  before update on public.coupons
  for each row execute function public.set_updated_at();

create index if not exists idx_coupons_active_dates on public.coupons(is_active, starts_at, expires_at);

-- 4. Expand orders lifecycle (pending, confirmed, processing, packed, shipped, out_for_delivery, delivered, rejected, cancelled)
--    and payment labels (cod, order_request; cod_pending, cod_collected, payment_not_required, demo_pending, demo_confirmed)
alter table public.orders
  add column if not exists discount_paise bigint not null default 0 check (discount_paise >= 0),
  add column if not exists tax_paise bigint not null default 0 check (tax_paise >= 0),
  add column if not exists coupon_code text,
  add column if not exists billing_address jsonb,
  add column if not exists tracking_number text not null default '',
  add column if not exists shipping_provider text not null default '',
  add column if not exists internal_notes text not null default '';

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'rejected', 'cancelled'));

alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check
  check (payment_method in ('cod', 'order_request', 'demo_manual'));

alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders add constraint orders_payment_status_check
  check (payment_status in ('cod_pending', 'cod_collected', 'payment_not_required', 'demo_pending', 'demo_confirmed'));

alter table public.orders drop constraint if exists orders_check;
alter table public.orders add constraint orders_total_consistency_check
  check (total_paise = greatest(0, subtotal_paise - discount_paise + shipping_paise + tax_paise));

create index if not exists idx_orders_payment_status on public.orders(payment_status, created_at desc);

alter table public.order_status_history drop constraint if exists order_status_history_from_status_check;
alter table public.order_status_history add constraint order_status_history_from_status_check
  check (from_status is null or from_status in ('pending', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'rejected', 'cancelled'));

alter table public.order_status_history drop constraint if exists order_status_history_to_status_check;
alter table public.order_status_history add constraint order_status_history_to_status_check
  check (to_status in ('pending', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'rejected', 'cancelled'));

-- Coupon redemptions
create table if not exists public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  discount_paise bigint not null check (discount_paise >= 0),
  created_at timestamptz not null default now(),
  unique (order_id, coupon_id)
);

create index if not exists idx_coupon_redemptions_coupon_user on public.coupon_redemptions(coupon_id, user_id);
create index if not exists idx_coupon_redemptions_user on public.coupon_redemptions(user_id);

-- 5. Admin audit trail & customer contact inquiries
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text not null default '',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created on public.admin_audit_logs(created_at desc);
create index if not exists idx_admin_audit_logs_actor on public.admin_audit_logs(actor_id);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null check (char_length(btrim(name)) between 2 and 120),
  email text not null check (email ~* '^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$'),
  subject text not null check (char_length(btrim(subject)) between 2 and 160),
  message text not null check (char_length(btrim(message)) between 10 and 3000),
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved')),
  created_at timestamptz not null default now()
);

create index if not exists idx_contact_messages_created on public.contact_messages(created_at desc);
create index if not exists idx_contact_messages_user on public.contact_messages(user_id);

-- 6. Server-side coupon calculation and validation
create or replace function public._compute_coupon_discount(
  p_coupon public.coupons,
  p_subtotal_paise bigint
)
returns bigint
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_discount bigint := 0;
begin
  if p_subtotal_paise <= 0 then
    return 0;
  end if;
  if p_coupon.discount_type = 'percent' then
    v_discount := (p_subtotal_paise * p_coupon.discount_value) / 100;
    if p_coupon.max_discount_paise is not null then
      v_discount := least(v_discount, p_coupon.max_discount_paise);
    end if;
  else
    v_discount := p_coupon.discount_value;
  end if;
  return least(greatest(v_discount, 0), p_subtotal_paise);
end;
$$;

revoke all on function public._compute_coupon_discount(public.coupons, bigint) from public, anon, authenticated;

create or replace function public.validate_coupon(p_code text, p_subtotal_paise bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_coupon public.coupons;
  v_user_uses integer := 0;
  v_discount bigint := 0;
begin
  if v_user_id is null then
    raise exception 'Sign in to apply coupon codes.' using errcode = '42501';
  end if;
  if p_subtotal_paise is null or p_subtotal_paise < 0 then
    raise exception 'Invalid order subtotal.' using errcode = '22023';
  end if;
  if v_code = '' then
    raise exception 'Enter a coupon code.' using errcode = '22023';
  end if;

  select * into v_coupon from public.coupons where code = v_code and is_active = true;
  if not found then
    raise exception 'Coupon code "%" is invalid or inactive.', v_code using errcode = 'P0002';
  end if;

  if v_coupon.starts_at > now() then
    raise exception 'This coupon is not active yet.' using errcode = '22023';
  end if;

  if v_coupon.expires_at is not null and v_coupon.expires_at <= now() then
    raise exception 'This coupon has expired.' using errcode = '22023';
  end if;

  if v_coupon.usage_limit is not null and v_coupon.times_used >= v_coupon.usage_limit then
    raise exception 'This coupon usage limit has been reached.' using errcode = '22023';
  end if;

  if p_subtotal_paise < v_coupon.min_order_paise then
    raise exception 'Minimum order subtotal of Rs % required for this coupon.', round(v_coupon.min_order_paise / 100.0, 2) using errcode = '22023';
  end if;

  select count(*) into v_user_uses
    from public.coupon_redemptions cr
    where cr.coupon_id = v_coupon.id and cr.user_id = v_user_id;

  if v_user_uses >= v_coupon.per_customer_limit then
    raise exception 'You have already used this coupon the maximum number of times.' using errcode = '22023';
  end if;

  v_discount := public._compute_coupon_discount(v_coupon, p_subtotal_paise);

  return jsonb_build_object(
    'coupon_id', v_coupon.id,
    'code', v_coupon.code,
    'description', v_coupon.description,
    'discount_type', v_coupon.discount_type,
    'discount_value', v_coupon.discount_value,
    'discount_paise', v_discount
  );
end;
$$;

revoke all on function public.validate_coupon(text, bigint) from public, anon;
grant execute on function public.validate_coupon(text, bigint) to authenticated;

-- 7. Extended transactional place_order (COD and Order Request only; server-authoritative totals & coupons)
drop function if exists public.place_order(jsonb, text, text, text, jsonb, text, text, boolean);

create or replace function public.place_order(
  p_items jsonb,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_delivery_address jsonb,
  p_idempotency_key text,
  p_notes text default '',
  p_clear_cart boolean default true,
  p_payment_method text default 'cod',
  p_coupon_code text default null,
  p_billing_address jsonb default null
)
returns public.orders
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_key text := btrim(coalesce(p_idempotency_key, ''));
  v_name text := btrim(coalesce(p_customer_name, ''));
  v_email text := btrim(coalesce(p_customer_email, ''));
  v_phone text := btrim(coalesce(p_customer_phone, ''));
  v_notes text := btrim(coalesce(p_notes, ''));
  v_pay_method text := lower(btrim(coalesce(p_payment_method, 'cod')));
  v_coupon_code text := upper(btrim(coalesce(p_coupon_code, '')));
  v_settings public.store_settings;
  v_coupon public.coupons;
  v_existing public.orders;
  v_order public.orders;
  v_order_number text;
  v_subtotal_paise bigint := 0;
  v_discount_paise bigint := 0;
  v_shipping_paise bigint := 0;
  v_tax_paise bigint := 0;
  v_total_paise bigint := 0;
  v_payment_status text;
  v_user_uses integer := 0;
  v_req record;
  v_product public.products;
  v_variant public.product_variants;
  v_inv public.inventory;
  v_unit_price bigint;
  v_sku text;
  v_variant_name text;
  v_line_total bigint;
  v_has_variants boolean;
  v_item_count integer := 0;
begin
  if v_user_id is null then
    raise exception 'Authentication required to place an order.' using errcode = '42501';
  end if;

  if v_pay_method not in ('cod', 'order_request') then
    raise exception 'Only Cash on Delivery and Order Request checkout are supported.' using errcode = '22023';
  end if;

  if char_length(v_key) < 8 or char_length(v_key) > 120 then
    raise exception 'Invalid idempotency key.' using errcode = '22023';
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'Enter a customer name between 2 and 120 characters.' using errcode = '22023';
  end if;

  if v_email !~* '^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$' then
    raise exception 'Enter a valid customer email address.' using errcode = '22023';
  end if;

  if v_phone !~ '^[6-9][0-9]{9}$' then
    raise exception 'Enter a valid 10-digit Indian mobile number.' using errcode = '22023';
  end if;

  if p_delivery_address is null
     or jsonb_typeof(p_delivery_address) <> 'object'
     or char_length(btrim(coalesce(p_delivery_address->>'line1', ''))) < 3
     or char_length(btrim(coalesce(p_delivery_address->>'city', ''))) < 2
     or char_length(btrim(coalesce(p_delivery_address->>'state', ''))) < 2
     or coalesce(p_delivery_address->>'postal_code', '') !~ '^[1-9][0-9]{5}$' then
    raise exception 'Complete shipping address with a valid 6-digit PIN code is required.' using errcode = '22023';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'The order must contain at least one item.' using errcode = '22023';
  end if;

  select * into v_settings from public.store_settings where id = true;
  if not found then
    insert into public.store_settings(id) values (true) returning * into v_settings;
  end if;

  if v_pay_method = 'cod' and not v_settings.cod_enabled then
    raise exception 'Cash on Delivery is currently disabled.' using errcode = '22023';
  end if;

  if v_pay_method = 'order_request' and not v_settings.order_request_enabled then
    raise exception 'Order Request checkout is currently disabled.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_user_id::text || ':' || v_key));

  select * into v_existing
    from public.orders
    where user_id = v_user_id and idempotency_key = v_key;
  if found then
    return v_existing;
  end if;

  insert into public.profiles(id, email, full_name, phone)
  values (v_user_id, v_email, v_name, v_phone)
  on conflict (id) do nothing;

  create temporary table if not exists tmp_order_lines (
    product_id uuid not null,
    variant_id uuid,
    product_name_snapshot text not null,
    variant_name_snapshot text,
    product_sku_snapshot text not null,
    unit_price_paise bigint not null,
    quantity integer not null,
    line_total_paise bigint not null,
    inventory_id uuid not null,
    qty_before integer not null,
    qty_after integer not null
  ) on commit drop;
  truncate table tmp_order_lines;

  for v_req in
    with raw_lines as (
      select
        (elem->>'product_id')::uuid as product_id,
        nullif(elem->>'variant_id', '')::uuid as variant_id,
        (elem->>'quantity')::integer as quantity
      from jsonb_array_elements(p_items) as elem
    ),
    grouped as (
      select product_id, variant_id, sum(quantity)::integer as quantity
      from raw_lines
      group by product_id, variant_id
      order by product_id, variant_id nulls first
    )
    select * from grouped
  loop
    v_item_count := v_item_count + 1;
    if v_req.quantity is null or v_req.quantity <= 0 or v_req.quantity > 99 then
      raise exception 'Requested item quantity must be between 1 and 99.' using errcode = '22023';
    end if;

    select p.* into v_product
      from public.products p
      join public.categories c on c.id = p.category_id
      where p.id = v_req.product_id
        and p.is_active = true
        and c.is_active = true
      for update of p;

    if not found then
      raise exception 'A requested product is unavailable.' using errcode = 'P0001';
    end if;

    select exists(
      select 1 from public.product_variants pv
      where pv.product_id = v_product.id and pv.is_active = true
    ) into v_has_variants;

    if v_req.variant_id is not null then
      select pv.* into v_variant
        from public.product_variants pv
        where pv.id = v_req.variant_id
          and pv.product_id = v_product.id
          and pv.is_active = true
        for update of pv;

      if not found then
        raise exception 'Selected variant for % is unavailable.', v_product.name using errcode = 'P0001';
      end if;

      select * into v_inv
        from public.inventory
        where variant_id = v_variant.id
        for update;

      if not found then
        insert into public.inventory(product_id, variant_id, quantity_available)
        values (v_product.id, v_variant.id, v_variant.stock_quantity)
        returning * into v_inv;
      end if;

      v_unit_price := v_variant.price_paise;
      v_sku := v_variant.sku;
      v_variant_name := v_variant.name;
    else
      if v_has_variants then
        raise exception 'Please select an option for %.', v_product.name using errcode = '22023';
      end if;

      select * into v_inv
        from public.inventory
        where product_id = v_product.id and variant_id is null
        for update;

      if not found then
        insert into public.inventory(product_id, variant_id, quantity_available)
        values (v_product.id, null, v_product.stock_quantity)
        returning * into v_inv;
      end if;

      v_unit_price := v_product.price_paise;
      v_sku := v_product.sku;
      v_variant_name := null;
    end if;

    if v_inv.quantity_available < v_req.quantity then
      raise exception 'Insufficient stock for %. Available: %.', v_product.name, v_inv.quantity_available using errcode = 'P0001';
    end if;

    v_line_total := v_unit_price * v_req.quantity;
    v_subtotal_paise := v_subtotal_paise + v_line_total;

    insert into tmp_order_lines values (
      v_product.id,
      v_req.variant_id,
      v_product.name,
      v_variant_name,
      v_sku,
      v_unit_price,
      v_req.quantity,
      v_line_total,
      v_inv.id,
      v_inv.quantity_available,
      v_inv.quantity_available - v_req.quantity
    );
  end loop;

  if v_item_count = 0 then
    raise exception 'The order must contain at least one item.' using errcode = '22023';
  end if;

  if v_coupon_code <> '' then
    select * into v_coupon
      from public.coupons
      where code = v_coupon_code and is_active = true
      for update;
    if not found then
      raise exception 'Coupon code "%" is invalid or inactive.', v_coupon_code using errcode = 'P0002';
    end if;
    if v_coupon.starts_at > now() or (v_coupon.expires_at is not null and v_coupon.expires_at <= now()) then
      raise exception 'Coupon code "%" is outside its valid dates.', v_coupon_code using errcode = '22023';
    end if;
    if v_coupon.usage_limit is not null and v_coupon.times_used >= v_coupon.usage_limit then
      raise exception 'Coupon code "%" has reached its usage limit.', v_coupon_code using errcode = '22023';
    end if;
    if v_subtotal_paise < v_coupon.min_order_paise then
      raise exception 'Order subtotal does not meet the minimum amount for coupon "%".', v_coupon_code using errcode = '22023';
    end if;
    select count(*) into v_user_uses
      from public.coupon_redemptions
      where coupon_id = v_coupon.id and user_id = v_user_id;
    if v_user_uses >= v_coupon.per_customer_limit then
      raise exception 'You have already redeemed coupon "%" the maximum number of times.', v_coupon_code using errcode = '22023';
    end if;
    v_discount_paise := public._compute_coupon_discount(v_coupon, v_subtotal_paise);
  end if;

  v_shipping_paise := case
    when (v_subtotal_paise - v_discount_paise) >= v_settings.free_shipping_threshold_paise then 0
    else v_settings.shipping_fee_paise
  end;
  v_tax_paise := ((v_subtotal_paise - v_discount_paise) * v_settings.tax_rate_bps) / 10000;
  v_total_paise := greatest(0, v_subtotal_paise - v_discount_paise + v_shipping_paise + v_tax_paise);

  v_payment_status := case v_pay_method
    when 'cod' then 'cod_pending'
    when 'order_request' then 'payment_not_required'
    else 'demo_pending'
  end;

  v_order_number := v_settings.order_number_prefix || '-' || to_char(now() at time zone 'UTC', 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.orders (
    user_id, order_number, status, payment_method, payment_status,
    subtotal_paise, discount_paise, shipping_paise, tax_paise, total_paise,
    coupon_code, customer_name, customer_email, customer_phone,
    delivery_address, billing_address, notes, idempotency_key
  ) values (
    v_user_id, v_order_number, 'pending', v_pay_method, v_payment_status,
    v_subtotal_paise, v_discount_paise, v_shipping_paise, v_tax_paise, v_total_paise,
    nullif(v_coupon_code, ''), v_name, v_email, v_phone,
    p_delivery_address, coalesce(p_billing_address, p_delivery_address), v_notes, v_key
  )
  returning * into v_order;

  insert into public.order_items (
    order_id, product_id, variant_id,
    product_name_snapshot, variant_name_snapshot, product_sku_snapshot,
    unit_price_paise, quantity, line_total_paise
  )
  select
    v_order.id, product_id, variant_id,
    product_name_snapshot, variant_name_snapshot, product_sku_snapshot,
    unit_price_paise, quantity, line_total_paise
  from tmp_order_lines;

  insert into public.order_status_history (order_id, from_status, to_status, changed_by, note)
  values (
    v_order.id,
    null,
    'pending',
    v_user_id,
    case v_pay_method
      when 'cod' then 'Order placed with Cash on Delivery (pay on delivery)'
      when 'order_request' then 'Order request submitted (no online payment required)'
      else 'Order placed via demo/manual request'
    end
  );

  if v_coupon.id is not null then
    insert into public.coupon_redemptions (coupon_id, user_id, order_id, discount_paise)
    values (v_coupon.id, v_user_id, v_order.id, v_discount_paise);

    update public.coupons
      set times_used = times_used + 1
      where id = v_coupon.id;
  end if;

  update public.inventory inv
    set quantity_available = tol.qty_after
    from tmp_order_lines tol
    where inv.id = tol.inventory_id;

  update public.products p
    set sales_count = p.sales_count + agg.qty
    from (
      select product_id, sum(quantity)::integer as qty
      from tmp_order_lines
      group by product_id
    ) agg
    where p.id = agg.product_id;

  insert into public.inventory_history (
    inventory_id, product_id, variant_id, order_id, actor_id,
    change_quantity, quantity_before, quantity_after, reason
  )
  select
    inventory_id, product_id, variant_id, v_order.id, v_user_id,
    -quantity, qty_before, qty_after, 'order_placed:' || v_order.order_number
  from tmp_order_lines;

  if p_clear_cart then
    delete from public.cart_items where user_id = v_user_id;
  end if;

  return v_order;
end;
$$;

revoke all on function public.place_order(jsonb, text, text, text, jsonb, text, text, boolean, text, text, jsonb) from public, anon;
grant execute on function public.place_order(jsonb, text, text, text, jsonb, text, text, boolean, text, text, jsonb) to authenticated;

-- 8. Cancel / Reject order with atomic single stock restoration
create or replace function public.cancel_order(p_order_id uuid, p_reason text default 'Cancelled by customer')
returns public.orders
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_is_admin boolean := public.is_admin();
  v_order public.orders;
  v_prev_status text;
  v_note text := coalesce(nullif(btrim(p_reason), ''), 'Order cancelled');
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;

  if not v_is_admin and v_order.user_id <> v_user_id then
    raise exception 'You do not have permission to cancel this order.' using errcode = '42501';
  end if;

  if v_order.status in ('cancelled', 'rejected') then
    return v_order;
  end if;

  if v_order.status not in ('pending', 'confirmed', 'processing', 'packed') then
    raise exception 'Orders that have already been % cannot be cancelled.', v_order.status using errcode = '22023';
  end if;

  v_prev_status := v_order.status;

  update public.orders
    set status = 'cancelled',
        cancelled_at = coalesce(cancelled_at, now())
    where id = v_order.id
    returning * into v_order;

  perform public._restore_order_stock(v_order, v_user_id, 'order_cancelled:' || v_order.order_number);

  insert into public.order_status_history (order_id, from_status, to_status, changed_by, note)
  values (v_order.id, v_prev_status, 'cancelled', v_user_id, v_note);

  if v_is_admin then
    insert into public.admin_audit_logs (actor_id, action, entity_type, entity_id, details)
    values (v_user_id, 'order_cancelled', 'order', v_order.id::text, jsonb_build_object('order_number', v_order.order_number, 'reason', v_note));
  end if;

  select * into v_order from public.orders where id = p_order_id;
  return v_order;
end;
$$;

revoke all on function public.cancel_order(uuid, text) from public, anon;
grant execute on function public.cancel_order(uuid, text) to authenticated;

-- 9. Admin order lifecycle transitions (Accept -> confirmed, Reject -> rejected with stock restoration, Process, Pack, Ship, Deliver, Cancel)
create or replace function public.admin_update_order_status(
  p_order_id uuid,
  p_next_status text,
  p_note text default '',
  p_payment_status text default null
)
returns public.orders
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_order public.orders;
  v_prev_status text;
  v_allowed boolean := false;
  v_next_pay_status text := nullif(btrim(coalesce(p_payment_status, '')), '');
  v_note text := btrim(coalesce(p_note, ''));
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required.' using errcode = '42501';
  end if;

  if p_next_status not in ('pending', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'rejected', 'cancelled') then
    raise exception 'Invalid order status.' using errcode = '22023';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;

  if v_next_pay_status is not null then
    if v_order.payment_method = 'cod' and v_next_pay_status not in ('cod_pending', 'cod_collected') then
      raise exception 'Invalid COD payment status.' using errcode = '22023';
    end if;
    if v_order.payment_method = 'order_request' and v_next_pay_status <> 'payment_not_required' then
      raise exception 'Order Request orders cannot be marked as paid online.' using errcode = '22023';
    end if;
    if v_order.payment_method = 'demo_manual' and v_next_pay_status not in ('demo_pending', 'demo_confirmed') then
      raise exception 'Invalid demo payment status.' using errcode = '22023';
    end if;
  end if;

  v_prev_status := v_order.status;

  if p_next_status = v_prev_status then
    if v_next_pay_status is not null then
      update public.orders set payment_status = v_next_pay_status where id = v_order.id returning * into v_order;
      insert into public.admin_audit_logs (actor_id, action, entity_type, entity_id, details)
      values (v_user_id, 'order_payment_status_updated', 'order', v_order.id::text, jsonb_build_object('payment_status', v_next_pay_status));
    end if;
    return v_order;
  end if;

  v_allowed := (v_prev_status = 'pending' and p_next_status in ('confirmed', 'processing', 'rejected', 'cancelled'))
            or (v_prev_status = 'confirmed' and p_next_status in ('processing', 'packed', 'rejected', 'cancelled'))
            or (v_prev_status = 'processing' and p_next_status in ('packed', 'shipped', 'cancelled'))
            or (v_prev_status = 'packed' and p_next_status in ('shipped', 'cancelled'))
            or (v_prev_status = 'shipped' and p_next_status in ('out_for_delivery', 'delivered'))
            or (v_prev_status = 'out_for_delivery' and p_next_status = 'delivered');

  if not v_allowed then
    raise exception 'Cannot transition order from % to %.', v_prev_status, p_next_status using errcode = '22023';
  end if;

  if p_next_status = 'cancelled' then
    return public.cancel_order(p_order_id, coalesce(nullif(v_note, ''), 'Cancelled by admin'));
  end if;

  if p_next_status = 'rejected' then
    update public.orders
      set status = 'rejected',
          cancelled_at = coalesce(cancelled_at, now())
      where id = v_order.id
      returning * into v_order;

    perform public._restore_order_stock(v_order, v_user_id, 'order_rejected:' || v_order.order_number);

    insert into public.order_status_history (order_id, from_status, to_status, changed_by, note)
    values (v_order.id, v_prev_status, 'rejected', v_user_id, coalesce(nullif(v_note, ''), 'Order rejected by store administrator'));

    insert into public.admin_audit_logs (actor_id, action, entity_type, entity_id, details)
    values (v_user_id, 'order_rejected', 'order', v_order.id::text, jsonb_build_object('order_number', v_order.order_number, 'reason', v_note));

    select * into v_order from public.orders where id = p_order_id;
    return v_order;
  end if;

  update public.orders
    set status = p_next_status,
        payment_status = coalesce(v_next_pay_status, payment_status)
    where id = v_order.id
    returning * into v_order;

  insert into public.order_status_history (order_id, from_status, to_status, changed_by, note)
  values (v_order.id, v_prev_status, p_next_status, v_user_id, v_note);

  insert into public.admin_audit_logs (actor_id, action, entity_type, entity_id, details)
  values (
    v_user_id,
    'order_status_updated',
    'order',
    v_order.id::text,
    jsonb_build_object('from', v_prev_status, 'to', p_next_status, 'note', v_note)
  );

  return v_order;
end;
$$;

revoke all on function public.admin_update_order_status(uuid, text, text, text) from public, anon;
grant execute on function public.admin_update_order_status(uuid, text, text, text) to authenticated;

-- 10. Admin fulfillment metadata update
create or replace function public.admin_update_order_fulfillment(
  p_order_id uuid,
  p_tracking_number text default '',
  p_shipping_provider text default '',
  p_internal_notes text default ''
)
returns public.orders
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_order public.orders;
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required.' using errcode = '42501';
  end if;

  update public.orders
    set tracking_number = btrim(coalesce(p_tracking_number, '')),
        shipping_provider = btrim(coalesce(p_shipping_provider, '')),
        internal_notes = btrim(coalesce(p_internal_notes, ''))
    where id = p_order_id
    returning * into v_order;

  if not found then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;

  insert into public.admin_audit_logs (actor_id, action, entity_type, entity_id, details)
  values (
    v_user_id,
    'order_fulfillment_updated',
    'order',
    v_order.id::text,
    jsonb_build_object('tracking_number', v_order.tracking_number, 'shipping_provider', v_order.shipping_provider)
  );

  return v_order;
end;
$$;

revoke all on function public.admin_update_order_fulfillment(uuid, text, text, text) from public, anon;
grant execute on function public.admin_update_order_fulfillment(uuid, text, text, text) to authenticated;

-- 11. Expanded admin_dashboard_summary & customer summaries
create or replace function public.admin_dashboard_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_total_orders bigint;
  v_today_orders bigint;
  v_pending_orders bigint;
  v_processing_orders bigint;
  v_shipped_orders bigint;
  v_delivered_orders bigint;
  v_cancelled_orders bigint;
  v_rejected_orders bigint;
  v_total_products bigint;
  v_active_products bigint;
  v_out_of_stock_products bigint;
  v_total_customers bigint;
  v_total_revenue_paise bigint;
  v_today_revenue_paise bigint;
  v_monthly_revenue_paise bigint;
  v_low_stock_count bigint;
  v_today_start timestamptz := date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
  v_month_start timestamptz := date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required.' using errcode = '42501';
  end if;

  select
    count(*),
    count(*) filter (where created_at >= v_today_start),
    count(*) filter (where status = 'pending'),
    count(*) filter (where status in ('confirmed', 'processing', 'packed')),
    count(*) filter (where status in ('shipped', 'out_for_delivery')),
    count(*) filter (where status = 'delivered'),
    count(*) filter (where status = 'cancelled'),
    count(*) filter (where status = 'rejected'),
    coalesce(sum(total_paise) filter (where status not in ('cancelled', 'rejected')), 0),
    coalesce(sum(total_paise) filter (where status not in ('cancelled', 'rejected') and created_at >= v_today_start), 0),
    coalesce(sum(total_paise) filter (where status not in ('cancelled', 'rejected') and created_at >= v_month_start), 0)
  into
    v_total_orders, v_today_orders, v_pending_orders, v_processing_orders,
    v_shipped_orders, v_delivered_orders, v_cancelled_orders, v_rejected_orders,
    v_total_revenue_paise, v_today_revenue_paise, v_monthly_revenue_paise
  from public.orders;

  select
    count(*),
    count(*) filter (where is_active = true),
    count(*) filter (where stock_quantity = 0)
  into v_total_products, v_active_products, v_out_of_stock_products
  from public.products;

  select count(*) into v_total_customers from public.profiles;

  select count(*) into v_low_stock_count
    from public.inventory
    where quantity_available <= low_stock_threshold;

  return jsonb_build_object(
    'total_orders', v_total_orders,
    'today_orders', v_today_orders,
    'pending_orders', v_pending_orders,
    'processing_orders', v_processing_orders,
    'shipped_orders', v_shipped_orders,
    'delivered_orders', v_delivered_orders,
    'cancelled_orders', v_cancelled_orders,
    'rejected_orders', v_rejected_orders,
    'total_products', v_total_products,
    'active_products', v_active_products,
    'out_of_stock_products', v_out_of_stock_products,
    'total_customers', v_total_customers,
    'total_revenue_paise', v_total_revenue_paise,
    'today_revenue_paise', v_today_revenue_paise,
    'monthly_revenue_paise', v_monthly_revenue_paise,
    'low_stock_count', v_low_stock_count
  );
end;
$$;

revoke all on function public.admin_dashboard_summary() from public, anon;
grant execute on function public.admin_dashboard_summary() to authenticated;

create or replace function public.admin_customer_summaries()
returns table (
  id uuid,
  email text,
  full_name text,
  phone text,
  created_at timestamptz,
  total_orders bigint,
  total_spent_paise bigint,
  last_order_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required.' using errcode = '42501';
  end if;

  return query
  select
    p.id,
    p.email,
    p.full_name,
    p.phone,
    p.created_at,
    count(o.id) as total_orders,
    coalesce(sum(o.total_paise) filter (where o.status not in ('cancelled', 'rejected')), 0)::bigint as total_spent_paise,
    max(o.created_at) as last_order_at
  from public.profiles p
  left join public.orders o on o.user_id = p.id
  group by p.id, p.email, p.full_name, p.phone, p.created_at
  order by p.created_at desc;
end;
$$;

revoke all on function public.admin_customer_summaries() from public, anon;
grant execute on function public.admin_customer_summaries() to authenticated;
