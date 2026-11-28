-- =============================================================================
-- Customer aggregates for the Customers pages (PRD §6.7, Phase 5)
--
-- A view instead of client-side math so the list can sort and paginate by
-- total spent / orders count / last order on the server.
--   * security_invoker = true: the view runs with the caller's rights, so the
--     RLS policies on customers and orders still apply (views bypass RLS by
--     default otherwise).
--   * orders_count counts every order (it matches the order history table).
--   * total_spent and avg_order_value exclude cancelled orders, the same rule
--     the Overview analytics use for revenue.
-- =============================================================================

create view public.customer_stats
with (security_invoker = true)
as
select
  c.id,
  c.full_name,
  c.email,
  c.phone,
  c.city,
  c.created_at,
  count(o.id)::integer as orders_count,
  coalesce(sum(o.total) filter (where o.status <> 'cancelled'), 0)::numeric(12, 2) as total_spent,
  case
    when count(o.id) filter (where o.status <> 'cancelled') > 0
      then round(
        sum(o.total) filter (where o.status <> 'cancelled')
          / count(o.id) filter (where o.status <> 'cancelled'),
        2
      )
    else 0
  end::numeric(12, 2) as avg_order_value,
  min(o.created_at) as first_order_at,
  max(o.created_at) as last_order_at
from public.customers as c
left join public.orders as o on o.customer_id = c.id
group by c.id;

comment on view public.customer_stats is
  'Customers with order aggregates. Read-only; total_spent excludes cancelled orders.';

-- Distinct cities for the list's city filter.
create view public.customer_cities
with (security_invoker = true)
as
select distinct trim(city) as city
from public.customers
where city is not null and trim(city) <> '';

revoke all on public.customer_stats, public.customer_cities from anon, authenticated;
grant select on public.customer_stats, public.customer_cities to authenticated;
