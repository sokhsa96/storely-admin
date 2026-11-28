-- =============================================================================
-- New customers per day, for the "New customers" KPI sparkline (PRD §6.3).
-- Same conventions as the other analytics functions:
--   * SECURITY INVOKER: RLS on customers still applies.
--   * Half-open range: created_at >= p_from and created_at < p_to.
--   * Days are bucketed in the store's time zone (Asia/Riyadh), with zero days
--     filled in so the line has one point per day.
-- =============================================================================

create function public.get_new_customers_by_day(p_from timestamptz, p_to timestamptz)
returns table (day date, customers integer)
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
           count(*)::integer as customers
    from public.customers
    where created_at >= p_from
      and created_at < p_to
    group by 1
  )
  select days.day, coalesce(daily.customers, 0)
  from days
  left join daily using (day)
  order by days.day;
$$;

revoke execute on function public.get_new_customers_by_day(timestamptz, timestamptz) from public, anon;
grant execute on function public.get_new_customers_by_day(timestamptz, timestamptz) to authenticated;
