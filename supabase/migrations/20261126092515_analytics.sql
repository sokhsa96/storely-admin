-- =============================================================================
-- Analytics functions for the Overview page (PRD §5.5.3)
--   * SECURITY INVOKER: RLS on orders/customers still applies.
--   * Ranges are half-open: created_at >= p_from and created_at < p_to.
--   * Revenue and order counts exclude cancelled orders.
--   * Days are bucketed in the store's time zone (Asia/Riyadh).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- KPI values for a range, plus the previous period of equal length so the UI
-- can show "% change".
-- -----------------------------------------------------------------------------
create function public.get_dashboard_stats(p_from timestamptz, p_to timestamptz)
returns table (
  revenue                 numeric,
  order_count             integer,
  new_customers           integer,
  avg_order_value         numeric,
  prev_revenue            numeric,
  prev_order_count        integer,
  prev_new_customers      integer,
  prev_avg_order_value    numeric
)
language sql
stable
security invoker
set search_path = ''
as $$
  with bounds as (
    select p_from as cur_from, p_to as cur_to,
           p_from - (p_to - p_from) as prev_from, p_from as prev_to
  ),
  o as (
    select
      coalesce(sum(total) filter (where created_at >= b.cur_from and created_at < b.cur_to), 0) as cur_rev,
      count(*) filter (where created_at >= b.cur_from and created_at < b.cur_to)::integer as cur_cnt,
      coalesce(sum(total) filter (where created_at >= b.prev_from and created_at < b.prev_to), 0) as prev_rev,
      count(*) filter (where created_at >= b.prev_from and created_at < b.prev_to)::integer as prev_cnt
    from public.orders, bounds as b
    where status <> 'cancelled'
      and created_at >= b.prev_from
      and created_at < b.cur_to
  ),
  c as (
    select
      count(*) filter (where created_at >= b.cur_from and created_at < b.cur_to)::integer as cur_new,
      count(*) filter (where created_at >= b.prev_from and created_at < b.prev_to)::integer as prev_new
    from public.customers, bounds as b
    where created_at >= b.prev_from
      and created_at < b.cur_to
  )
  select
    o.cur_rev,
    o.cur_cnt,
    c.cur_new,
    case when o.cur_cnt > 0 then round(o.cur_rev / o.cur_cnt, 2) else 0 end,
    o.prev_rev,
    o.prev_cnt,
    c.prev_new,
    case when o.prev_cnt > 0 then round(o.prev_rev / o.prev_cnt, 2) else 0 end
  from o, c;
$$;

-- -----------------------------------------------------------------------------
-- Revenue and orders per day, including days with no sales (generate_series).
-- -----------------------------------------------------------------------------
create function public.get_sales_by_day(p_from timestamptz, p_to timestamptz)
returns table (day date, revenue numeric, orders integer)
language sql
stable
security invoker
set search_path = ''
as $$
  with days as (
    select d::date as day
    from generate_series(
      (p_from at time zone 'Asia/Riyadh')::date,
      ((p_to - interval '1 microsecond') at time zone 'Asia/Riyadh')::date,
      interval '1 day'
    ) as d
  ),
  daily as (
    select (created_at at time zone 'Asia/Riyadh')::date as day,
           sum(total) as revenue,
           count(*)::integer as orders
    from public.orders
    where status <> 'cancelled'
      and created_at >= p_from
      and created_at < p_to
    group by 1
  )
  select days.day, coalesce(daily.revenue, 0), coalesce(daily.orders, 0)
  from days
  left join daily using (day)
  order by days.day;
$$;

-- -----------------------------------------------------------------------------
-- Best sellers by revenue. Uses current product names (falls back to the
-- snapshot if a product row is ever missing).
-- -----------------------------------------------------------------------------
create function public.get_top_products(p_from timestamptz, p_to timestamptz, p_limit integer default 5)
returns table (
  product_id  uuid,
  name_en     text,
  name_ar     text,
  image_url   text,
  units_sold  integer,
  revenue     numeric
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    i.product_id,
    coalesce(max(p.name_en), max(i.product_name_en)),
    coalesce(max(p.name_ar), max(i.product_name_ar)),
    max(p.image_url),
    sum(i.quantity)::integer,
    sum(i.line_total)
  from public.order_items as i
  join public.orders as o on o.id = i.order_id
  left join public.products as p on p.id = i.product_id
  where o.status <> 'cancelled'
    and o.created_at >= p_from
    and o.created_at < p_to
  group by i.product_id
  order by sum(i.line_total) desc, sum(i.quantity) desc
  limit greatest(coalesce(p_limit, 5), 1);
$$;

-- -----------------------------------------------------------------------------
-- Order count per status (every status is returned, including zero counts).
-- -----------------------------------------------------------------------------
create function public.get_orders_by_status(p_from timestamptz, p_to timestamptz)
returns table (status public.order_status, count integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select s.status, count(o.id)::integer
  from unnest(enum_range(null::public.order_status)) as s (status)
  left join public.orders as o
    on o.status = s.status
   and o.created_at >= p_from
   and o.created_at < p_to
  group by s.status
  order by s.status;
$$;

revoke execute on function public.get_dashboard_stats(timestamptz, timestamptz) from public, anon;
revoke execute on function public.get_sales_by_day(timestamptz, timestamptz) from public, anon;
revoke execute on function public.get_top_products(timestamptz, timestamptz, integer) from public, anon;
revoke execute on function public.get_orders_by_status(timestamptz, timestamptz) from public, anon;
grant execute on function public.get_dashboard_stats(timestamptz, timestamptz) to authenticated;
grant execute on function public.get_sales_by_day(timestamptz, timestamptz) to authenticated;
grant execute on function public.get_top_products(timestamptz, timestamptz, integer) to authenticated;
grant execute on function public.get_orders_by_status(timestamptz, timestamptz) to authenticated;
