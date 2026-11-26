-- =============================================================================
-- Order business logic (PRD §5.5)
--   * allowed status transitions
--   * status history (timeline)
--   * stock restore on cancel
--   * create_order(): atomic order placement with stock checks
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Transition rules. Mirrored in the UI by getNextStatus / canTransition, but
-- this function is the source of truth.
--   pending → processing → shipped → delivered
--   pending | processing → cancelled
-- -----------------------------------------------------------------------------
create function public.can_transition(p_from public.order_status, p_to public.order_status)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select (p_from, p_to) in (
    ('pending'::public.order_status,    'processing'::public.order_status),
    ('processing'::public.order_status, 'shipped'::public.order_status),
    ('shipped'::public.order_status,    'delivered'::public.order_status),
    ('pending'::public.order_status,    'cancelled'::public.order_status),
    ('processing'::public.order_status, 'cancelled'::public.order_status)
  );
$$;

revoke execute on function public.can_transition(public.order_status, public.order_status) from public, anon;
grant execute on function public.can_transition(public.order_status, public.order_status) to authenticated;

-- BEFORE UPDATE: reject invalid transitions.
create function public.validate_order_status_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status
     and not public.can_transition(old.status, new.status) then
    raise exception using
      errcode = 'P0001',
      message = 'invalid_status_transition',
      detail = format('Cannot change order status from %s to %s.', old.status, new.status);
  end if;
  return new;
end;
$$;

revoke execute on function public.validate_order_status_change() from public, anon, authenticated;

create trigger orders_validate_status_change
  before update of status on public.orders
  for each row execute function public.validate_order_status_change();

-- -----------------------------------------------------------------------------
-- AFTER INSERT / UPDATE: write the timeline and restore stock on cancel.
-- SECURITY DEFINER because clients have no INSERT grant on
-- order_status_history; the trigger is the only writer. It can't be called
-- directly (trigger functions aren't exposed over the API).
-- -----------------------------------------------------------------------------
create function public.record_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history (order_id, from_status, to_status, changed_by, created_at)
    values (new.id, null, new.status, (select auth.uid()), new.created_at);
    return new;
  end if;

  if new.status is distinct from old.status then
    insert into public.order_status_history (order_id, from_status, to_status, changed_by)
    values (new.id, old.status, new.status, (select auth.uid()));

    if new.status = 'cancelled' then
      update public.products as p
      set stock = p.stock + i.qty
      from (
        select product_id, sum(quantity)::integer as qty
        from public.order_items
        where order_id = new.id
        group by product_id
      ) as i
      where p.id = i.product_id;
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function public.record_order_status_change() from public, anon, authenticated;

create trigger orders_record_status_on_insert
  after insert on public.orders
  for each row execute function public.record_order_status_change();

create trigger orders_record_status_on_update
  after update of status on public.orders
  for each row execute function public.record_order_status_change();

-- -----------------------------------------------------------------------------
-- create_order(): place an order atomically.
--   p_items: [{ "product_id": "<uuid>", "quantity": 2 }, ...]
-- Locks product rows in a fixed order (by id) to avoid deadlocks, checks each
-- product is active with enough stock, decrements stock, snapshots names and
-- prices, and computes totals. Shipping is free over SAR 300, otherwise SAR 25.
--
-- SECURITY INVOKER: it runs with the caller's permissions, so RLS still
-- applies. Granted to `authenticated` only for now; the storefront project
-- will decide how anonymous checkout is exposed.
-- -----------------------------------------------------------------------------
create function public.create_order(
  p_customer_id      uuid,
  p_items            jsonb,
  p_shipping_city    text,
  p_shipping_address text,
  p_notes            text default null
)
returns public.orders
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_order     public.orders;
  v_subtotal  numeric(10, 2) := 0;
  v_shipping  numeric(10, 2);
  v_lines     jsonb;
  v_missing   uuid;
  v_line      record;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception using errcode = '22023', message = 'order_items_required';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_items) as e
    where (e ->> 'product_id') is null
       -- CASE guarantees the integer cast only runs on digit strings.
       or case when (e ->> 'quantity') ~ '^[0-9]{1,6}$'
               then (e ->> 'quantity')::integer <= 0
               else true
          end
  ) then
    raise exception using errcode = '22023', message = 'invalid_order_item';
  end if;

  if not exists (select 1 from public.customers where id = p_customer_id) then
    raise exception using errcode = 'P0002', message = 'customer_not_found';
  end if;

  -- Merge duplicate products into one line each.
  select coalesce(jsonb_agg(jsonb_build_object('product_id', product_id, 'quantity', quantity)), '[]'::jsonb)
  into v_lines
  from (
    select (e ->> 'product_id')::uuid as product_id,
           sum((e ->> 'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) as e
    group by 1
  ) as merged;

  select l.product_id into v_missing
  from jsonb_to_recordset(v_lines) as l (product_id uuid, quantity integer)
  where not exists (select 1 from public.products as p where p.id = l.product_id)
  limit 1;

  if v_missing is not null then
    raise exception using errcode = 'P0002', message = 'product_not_found', detail = v_missing::text;
  end if;

  -- Lock the product rows (in id order, to avoid deadlocks) and validate each.
  for v_line in
    select l.quantity, p.is_active, p.stock, p.price, p.name_en
    from jsonb_to_recordset(v_lines) as l (product_id uuid, quantity integer)
    join public.products as p on p.id = l.product_id
    order by p.id
    for update of p
  loop
    if not v_line.is_active then
      raise exception using errcode = 'P0001', message = 'product_inactive',
        detail = v_line.name_en;
    end if;
    if v_line.stock < v_line.quantity then
      raise exception using errcode = 'P0001', message = 'insufficient_stock',
        detail = format('%s: requested %s, available %s', v_line.name_en, v_line.quantity, v_line.stock);
    end if;
    v_subtotal := v_subtotal + v_line.price * v_line.quantity;
  end loop;

  v_shipping := case when v_subtotal > 300 then 0 else 25 end;

  insert into public.orders (customer_id, subtotal, shipping_fee, total, shipping_city, shipping_address, notes)
  values (p_customer_id, v_subtotal, v_shipping, v_subtotal + v_shipping, p_shipping_city, p_shipping_address, p_notes)
  returning * into v_order;

  insert into public.order_items (order_id, product_id, product_name_en, product_name_ar, unit_price, quantity)
  select v_order.id, p.id, p.name_en, p.name_ar, p.price, l.quantity
  from jsonb_to_recordset(v_lines) as l (product_id uuid, quantity integer)
  join public.products as p on p.id = l.product_id;

  update public.products as p
  set stock = p.stock - l.quantity
  from jsonb_to_recordset(v_lines) as l (product_id uuid, quantity integer)
  where p.id = l.product_id;

  return v_order;
end;
$$;

revoke execute on function public.create_order(uuid, jsonb, text, text, text) from public, anon;
grant execute on function public.create_order(uuid, jsonb, text, text, text) to authenticated;
