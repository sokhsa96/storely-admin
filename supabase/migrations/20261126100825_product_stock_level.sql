-- Stock level as a generated column so the products list can filter
-- "low stock" (stock <= low_stock_threshold) through PostgREST, which can't
-- compare two columns in a filter. Always in sync; no trigger needed.
alter table public.products
  add column stock_level text
  generated always as (
    case
      when stock = 0 then 'out'
      when stock <= low_stock_threshold then 'low'
      else 'in'
    end
  ) stored;

comment on column public.products.stock_level is
  'Derived: out (stock = 0), low (stock <= low_stock_threshold), in. Read-only.';
