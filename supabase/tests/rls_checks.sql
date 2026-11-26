-- =============================================================================
-- Phase 1 verification: permissions and business rules.
--
-- Run after the seed (SQL editor or psql). Everything happens inside one
-- transaction that is rolled back at the end, so the data is left untouched.
-- It impersonates users the same way PostgREST does: by setting the request
-- JWT claims and switching to the `anon` / `authenticated` role.
-- A failed check aborts with a clear message. Success prints "ALL CHECKS PASSED".
-- =============================================================================

begin;

do $$
declare
  admin_id constant uuid := 'a0000000-0000-4000-8000-000000000001';
  staff_id constant uuid := 'a0000000-0000-4000-8000-000000000002';
  v_count     integer;
  v_expected  integer;
  v_order     uuid;
  v_product   uuid;
  v_qty       integer;
  v_before    integer;
  v_after     integer;
  v_customer  uuid;
begin
  -- Sanity: the seed has run.
  assert (select count(*) from public.products) = 40, 'seed missing: expected 40 products';

  ---------------------------------------------------------------------------
  -- anon (storefront)
  ---------------------------------------------------------------------------
  select count(*) into v_expected from public.products where is_active;

  set local role anon;
  select count(*) into v_count from public.products;
  assert v_count = v_expected,
    format('anon should see %s active products, saw %s', v_expected, v_count);
  assert not exists (select 1 from public.products where not is_active),
    'anon can see inactive products';
  assert (select count(*) from public.categories) = 6, 'anon should see all 6 categories';

  begin
    perform 1 from public.orders limit 1;
    raise exception 'CHECK FAILED: anon can read orders';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.customers limit 1;
    raise exception 'CHECK FAILED: anon can read customers';
  exception when insufficient_privilege then null;
  end;
  reset role;
  raise notice 'ok  anon sees only active products and the catalog';

  ---------------------------------------------------------------------------
  -- staff
  ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims',
    json_build_object('sub', staff_id, 'role', 'authenticated')::text, true);
  set local role authenticated;

  assert public.current_app_role() = 'staff', 'staff user should have the staff role';

  -- Can't delete products (RLS filters the row out, so 0 rows are affected).
  delete from public.products where sku = 'STR-MSK-001';
  get diagnostics v_count = row_count;
  assert v_count = 0, 'staff deleted a product';
  raise notice 'ok  staff cannot delete products';

  -- Can't delete orders, customers or categories.
  delete from public.orders where id = (select id from public.orders limit 1);
  get diagnostics v_count = row_count;
  assert v_count = 0, 'staff deleted an order';
  delete from public.customers where id = (select id from public.customers limit 1);
  get diagnostics v_count = row_count;
  assert v_count = 0, 'staff deleted a customer';
  update public.categories set name_en = 'Hacked' where slug = 'oud';
  get diagnostics v_count = row_count;
  assert v_count = 0, 'staff edited a category';
  raise notice 'ok  staff cannot delete orders/customers or edit categories';

  -- Can't promote themselves.
  begin
    update public.profiles set role = 'admin' where id = staff_id;
    raise exception 'CHECK FAILED: staff changed their own role';
  exception when insufficient_privilege then
    if sqlerrm <> 'role_change_forbidden' then raise; end if;
  end;
  raise notice 'ok  staff cannot change roles';

  -- Can edit their own name.
  update public.profiles set full_name = 'Noura (edited)' where id = staff_id;
  get diagnostics v_count = row_count;
  assert v_count = 1, 'staff could not edit own name';

  -- Invalid status transition is rejected.
  select id into v_order from public.orders where status = 'delivered' limit 1;
  begin
    update public.orders set status = 'pending' where id = v_order;
    raise exception 'CHECK FAILED: delivered → pending was allowed';
  exception when raise_exception then
    if sqlerrm <> 'invalid_status_transition' then raise; end if;
  end;
  select id into v_order from public.orders where status = 'pending' limit 1;
  begin
    update public.orders set status = 'shipped' where id = v_order;
    raise exception 'CHECK FAILED: pending → shipped (skipping processing) was allowed';
  exception when raise_exception then
    if sqlerrm <> 'invalid_status_transition' then raise; end if;
  end;
  raise notice 'ok  invalid status transitions fail';

  -- Valid transition writes history with who changed it.
  update public.orders set status = 'processing' where id = v_order;
  assert exists (
    select 1 from public.order_status_history
    where order_id = v_order and from_status = 'pending' and to_status = 'processing' and changed_by = staff_id
  ), 'status change did not write history';
  raise notice 'ok  valid transition writes history (changed_by = staff)';

  -- Cancelling restores stock.
  select i.product_id, sum(i.quantity)::integer into v_product, v_qty
  from public.order_items as i where i.order_id = v_order
  group by i.product_id limit 1;
  select stock into v_before from public.products where id = v_product;
  update public.orders set status = 'cancelled' where id = v_order;
  select stock into v_after from public.products where id = v_product;
  assert v_after = v_before + v_qty,
    format('cancel should restore stock: before %s + %s, got %s', v_before, v_qty, v_after);
  raise notice 'ok  cancelling restores stock (% → %)', v_before, v_after;

  -- create_order: decrements stock and computes totals.
  select id into v_customer from public.customers limit 1;
  select id, stock into v_product, v_before from public.products where sku = 'STR-MSK-001';
  perform public.create_order(
    v_customer,
    jsonb_build_array(jsonb_build_object('product_id', v_product, 'quantity', 2)),
    'Riyadh', '1 Test St'
  );
  select stock into v_after from public.products where id = v_product;
  assert v_after = v_before - 2, 'create_order did not decrement stock';
  assert exists (
    select 1 from public.orders
    where customer_id = v_customer and subtotal = 178 and shipping_fee = 25 and total = 203
      and created_at >= now() - interval '1 minute'
  ), 'create_order totals are wrong (2 × 89 + 25 shipping)';
  raise notice 'ok  create_order decrements stock and computes totals';

  -- create_order: out of stock and inactive products are rejected.
  begin
    perform public.create_order(
      v_customer,
      jsonb_build_array(jsonb_build_object('product_id',
        (select id from public.products where sku = 'STR-MSK-005'), 'quantity', 1)),
      'Riyadh', '1 Test St'
    );
    raise exception 'CHECK FAILED: ordered an out-of-stock product';
  exception when raise_exception then
    if sqlerrm <> 'insufficient_stock' then raise; end if;
  end;
  begin
    perform public.create_order(
      v_customer,
      jsonb_build_array(jsonb_build_object('product_id',
        (select id from public.products where sku = 'STR-OUD-008'), 'quantity', 1)),
      'Riyadh', '1 Test St'
    );
    raise exception 'CHECK FAILED: ordered an inactive product';
  exception when raise_exception then
    if sqlerrm <> 'product_inactive' then raise; end if;
  end;
  raise notice 'ok  create_order rejects out-of-stock and inactive products';

  reset role;

  ---------------------------------------------------------------------------
  -- admin
  ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims',
    json_build_object('sub', admin_id, 'role', 'authenticated')::text, true);
  set local role authenticated;

  assert public.is_admin(), 'admin user should be admin';

  -- The only admin can't demote themselves.
  begin
    update public.profiles set role = 'staff' where id = admin_id;
    raise exception 'CHECK FAILED: the last admin was demoted';
  exception when raise_exception then
    if sqlerrm <> 'last_admin' then raise; end if;
  end;
  raise notice 'ok  the last admin cannot be demoted';

  -- Admin can delete an order and edit categories.
  delete from public.orders where id = (select id from public.orders where status = 'delivered' limit 1);
  get diagnostics v_count = row_count;
  assert v_count = 1, 'admin could not delete an order';
  update public.categories set name_en = 'Oud' where slug = 'oud';
  get diagnostics v_count = row_count;
  assert v_count = 1, 'admin could not edit a category';
  raise notice 'ok  admin can delete orders and edit categories';

  -- Analytics functions run for a signed-in user.
  assert (select revenue from public.get_dashboard_stats(now() - interval '30 days', now())) > 0,
    'dashboard revenue should be > 0';
  assert (select count(*) from public.get_sales_by_day(now() - interval '30 days', now())) between 30 and 31,
    'sales_by_day should return one row per day';
  assert (select count(*) from public.get_orders_by_status(now() - interval '30 days', now())) = 5,
    'orders_by_status should return all 5 statuses';
  raise notice 'ok  analytics functions return data';

  reset role;
  raise notice 'ALL CHECKS PASSED';
end;
$$;

rollback;
