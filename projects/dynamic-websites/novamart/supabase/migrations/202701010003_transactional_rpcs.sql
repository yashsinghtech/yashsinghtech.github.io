-- NOVAMART production schema migration 003: Transactional RPCs for orders, cancellation, inventory, and admin analytics.

-- Ensure caller has profile, cart, and wishlist rows (useful if user existed before trigger)
create or replace function public.ensure_customer_workspace()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_cart_id uuid;
  v_wishlist_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  insert into public.profiles(id, email)
  select u.id, u.email from auth.users u where u.id = v_user_id
  on conflict (id) do nothing;

  insert into public.carts(user_id) values (v_user_id)
  on conflict (user_id) do nothing;
  select id into v_cart_id from public.carts where user_id = v_user_id;

  insert into public.wishlists(user_id) values (v_user_id)
  on conflict (user_id) do nothing;
  select id into v_wishlist_id from public.wishlists where user_id = v_user_id;

  return jsonb_build_object('cart_id', v_cart_id, 'wishlist_id', v_wishlist_id);
end;
$$;

revoke all on function public.ensure_customer_workspace() from public;
grant execute on function public.ensure_customer_workspace() to authenticated;

-- Transactional, idempotent, server-authoritative order creation
create or replace function public.place_order(
  p_items jsonb,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_delivery_address jsonb,
  p_idempotency_key text,
  p_notes text default '',
  p_clear_cart boolean default true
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
  v_existing public.orders;
  v_order public.orders;
  v_order_number text;
  v_subtotal_paise bigint := 0;
  v_shipping_paise bigint := 0;
  v_total_paise bigint := 0;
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

  -- Serialize concurrent retries with the same idempotency key for this user
  perform pg_advisory_xact_lock(hashtext(v_user_id::text || ':' || v_key));

  select * into v_existing
    from public.orders
    where user_id = v_user_id and idempotency_key = v_key;
  if found then
    return v_existing;
  end if;

  -- Ensure profile exists for foreign/customer consistency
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

  -- Aggregate requested lines deterministically to avoid deadlocks and catch duplicate item rows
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

    -- Lock product and verify active category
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

  -- Free delivery at or above Rs. 999 (99900 paise), Rs. 79 (7900 paise) below
  v_shipping_paise := case when v_subtotal_paise >= 99900 then 0 else 7900 end;
  v_total_paise := v_subtotal_paise + v_shipping_paise;

  v_order_number := 'NM-' || to_char(now() at time zone 'UTC', 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.orders (
    user_id, order_number, status, payment_method, payment_status,
    subtotal_paise, shipping_paise, total_paise,
    customer_name, customer_email, customer_phone,
    delivery_address, notes, idempotency_key
  ) values (
    v_user_id, v_order_number, 'pending', 'demo_manual', 'demo_pending',
    v_subtotal_paise, v_shipping_paise, v_total_paise,
    v_name, v_email, v_phone,
    p_delivery_address, v_notes, v_key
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
  values (v_order.id, null, 'pending', v_user_id, 'Order placed using demo/manual checkout');

  -- Deduct inventory and record audit history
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

revoke all on function public.place_order(jsonb, text, text, text, jsonb, text, text, boolean) from public;
grant execute on function public.place_order(jsonb, text, text, text, jsonb, text, text, boolean) to authenticated;

-- Internal atomic stock restoration helper (prevents double restoration)
create or replace function public._restore_order_stock(p_order public.orders, p_actor_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_item record;
  v_inv public.inventory;
begin
  if p_order.stock_restored_at is not null then
    return;
  end if;

  for v_item in
    select oi.product_id, oi.variant_id, oi.quantity
    from public.order_items oi
    where oi.order_id = p_order.id
    order by oi.product_id, oi.variant_id nulls first
  loop
    if v_item.product_id is null then
      continue;
    end if;

    if v_item.variant_id is not null then
      select * into v_inv from public.inventory where variant_id = v_item.variant_id for update;
    else
      select * into v_inv from public.inventory where product_id = v_item.product_id and variant_id is null for update;
    end if;

    if found then
      update public.inventory
        set quantity_available = quantity_available + v_item.quantity
        where id = v_inv.id;

      insert into public.inventory_history (
        inventory_id, product_id, variant_id, order_id, actor_id,
        change_quantity, quantity_before, quantity_after, reason
      ) values (
        v_inv.id, v_item.product_id, v_item.variant_id, p_order.id, p_actor_id,
        v_item.quantity, v_inv.quantity_available, v_inv.quantity_available + v_item.quantity, p_reason
      );
    end if;

    update public.products
      set sales_count = greatest(0, sales_count - v_item.quantity)
      where id = v_item.product_id;
  end loop;

  update public.orders
    set stock_restored_at = now()
    where id = p_order.id and stock_restored_at is null;
end;
$$;

revoke all on function public._restore_order_stock(public.orders, uuid, text) from public;

-- Customer or admin order cancellation with idempotent stock restoration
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

  if v_order.status = 'cancelled' then
    return v_order;
  end if;

  if v_order.status not in ('pending', 'processing') then
    raise exception 'Orders that have already been % cannot be cancelled.', v_order.status using errcode = '22023';
  end if;

  update public.orders
    set status = 'cancelled',
        cancelled_at = coalesce(cancelled_at, now())
    where id = v_order.id
    returning * into v_order;

  perform public._restore_order_stock(v_order, v_user_id, 'order_cancelled:' || v_order.order_number);

  insert into public.order_status_history (order_id, from_status, to_status, changed_by, note)
  values (v_order.id, v_order.status, 'cancelled', v_user_id, v_note);

  select * into v_order from public.orders where id = p_order_id;
  return v_order;
end;
$$;

revoke all on function public.cancel_order(uuid, text) from public;
grant execute on function public.cancel_order(uuid, text) to authenticated;

-- Note: fix from_status capture in cancel_order by capturing prior status before update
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

  if v_order.status = 'cancelled' then
    return v_order;
  end if;

  if v_order.status not in ('pending', 'processing') then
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

  select * into v_order from public.orders where id = p_order_id;
  return v_order;
end;
$$;

-- Admin order status transition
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
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required.' using errcode = '42501';
  end if;

  if p_next_status not in ('pending', 'processing', 'shipped', 'delivered', 'cancelled') then
    raise exception 'Invalid order status.' using errcode = '22023';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;

  v_prev_status := v_order.status;

  if p_next_status = v_prev_status then
    if p_payment_status is not null and p_payment_status in ('demo_pending', 'demo_confirmed') then
      update public.orders set payment_status = p_payment_status where id = v_order.id returning * into v_order;
    end if;
    return v_order;
  end if;

  v_allowed := (v_prev_status = 'pending' and p_next_status in ('processing', 'cancelled'))
            or (v_prev_status = 'processing' and p_next_status in ('shipped', 'cancelled'))
            or (v_prev_status = 'shipped' and p_next_status = 'delivered');

  if not v_allowed then
    raise exception 'Cannot transition order from % to %.', v_prev_status, p_next_status using errcode = '22023';
  end if;

  if p_next_status = 'cancelled' then
    return public.cancel_order(p_order_id, coalesce(nullif(btrim(p_note), ''), 'Cancelled by admin'));
  end if;

  update public.orders
    set status = p_next_status,
        payment_status = coalesce(nullif(p_payment_status, ''), payment_status)
    where id = v_order.id
    returning * into v_order;

  insert into public.order_status_history (order_id, from_status, to_status, changed_by, note)
  values (v_order.id, v_prev_status, p_next_status, v_user_id, btrim(coalesce(p_note, '')));

  return v_order;
end;
$$;

revoke all on function public.admin_update_order_status(uuid, text, text, text) from public;
grant execute on function public.admin_update_order_status(uuid, text, text, text) to authenticated;

-- Admin inventory adjustment with audit history
create or replace function public.admin_adjust_inventory(
  p_product_id uuid,
  p_variant_id uuid,
  p_delta integer,
  p_reason text,
  p_low_stock_threshold integer default null
)
returns public.inventory
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_inv public.inventory;
  v_reason text := btrim(coalesce(p_reason, ''));
  v_before integer;
  v_after integer;
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required.' using errcode = '42501';
  end if;

  if char_length(v_reason) < 2 then
    raise exception 'Provide a reason for the inventory adjustment.' using errcode = '22023';
  end if;

  if p_low_stock_threshold is not null and p_low_stock_threshold < 0 then
    raise exception 'Low stock threshold cannot be negative.' using errcode = '22023';
  end if;

  if p_variant_id is not null then
    select * into v_inv from public.inventory where variant_id = p_variant_id for update;
    if not found then
      insert into public.inventory(product_id, variant_id, quantity_available)
      select pv.product_id, pv.id, pv.stock_quantity from public.product_variants pv where pv.id = p_variant_id
      returning * into v_inv;
    end if;
  else
    select * into v_inv from public.inventory where product_id = p_product_id and variant_id is null for update;
    if not found then
      insert into public.inventory(product_id, variant_id, quantity_available)
      select p.id, null, p.stock_quantity from public.products p where p.id = p_product_id
      returning * into v_inv;
    end if;
  end if;

  if not found then
    raise exception 'Target inventory record not found.' using errcode = 'P0002';
  end if;

  v_before := v_inv.quantity_available;
  v_after := v_before + coalesce(p_delta, 0);

  if v_after < 0 then
    raise exception 'Stock cannot become negative (current: %, change: %).', v_before, p_delta using errcode = '22023';
  end if;

  update public.inventory
    set quantity_available = v_after,
        low_stock_threshold = coalesce(p_low_stock_threshold, low_stock_threshold)
    where id = v_inv.id
    returning * into v_inv;

  if coalesce(p_delta, 0) <> 0 then
    insert into public.inventory_history (
      inventory_id, product_id, variant_id, actor_id,
      change_quantity, quantity_before, quantity_after, reason
    ) values (
      v_inv.id, v_inv.product_id, v_inv.variant_id, v_user_id,
      p_delta, v_before, v_after, v_reason
    );
  end if;

  return v_inv;
end;
$$;

revoke all on function public.admin_adjust_inventory(uuid, uuid, integer, text, integer) from public;
grant execute on function public.admin_adjust_inventory(uuid, uuid, integer, text, integer) to authenticated;

-- Admin overview KPIs computed directly from database records
create or replace function public.admin_dashboard_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_total_orders bigint;
  v_pending_orders bigint;
  v_total_products bigint;
  v_total_customers bigint;
  v_total_revenue_paise bigint;
  v_low_stock_count bigint;
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required.' using errcode = '42501';
  end if;

  select count(*),
         count(*) filter (where status = 'pending'),
         coalesce(sum(total_paise) filter (where status <> 'cancelled'), 0)
    into v_total_orders, v_pending_orders, v_total_revenue_paise
    from public.orders;

  select count(*) into v_total_products from public.products;
  select count(*) into v_total_customers from public.profiles;
  select count(*) into v_low_stock_count
    from public.inventory
    where quantity_available <= low_stock_threshold;

  return jsonb_build_object(
    'total_orders', v_total_orders,
    'pending_orders', v_pending_orders,
    'total_products', v_total_products,
    'total_customers', v_total_customers,
    'total_revenue_paise', v_total_revenue_paise,
    'low_stock_count', v_low_stock_count
  );
end;
$$;

revoke all on function public.admin_dashboard_summary() from public;
grant execute on function public.admin_dashboard_summary() to authenticated;
