-- =============================================================================
-- Grants + Row Level Security (PRD §2.1 permission matrix, §5.4)
--
-- Two layers:
--   1. GRANT decides which role can touch a table at all (and which columns).
--   2. RLS policies decide which rows, and who (admin vs staff).
-- Helper calls are wrapped in (select ...) so Postgres evaluates them once per
-- query instead of once per row.
-- =============================================================================

alter table public.profiles             enable row level security;
alter table public.categories           enable row level security;
alter table public.products             enable row level security;
alter table public.customers            enable row level security;
alter table public.orders               enable row level security;
alter table public.order_items          enable row level security;
alter table public.order_status_history enable row level security;

-- Start from zero, then grant exactly what each role needs.
revoke all on
  public.profiles, public.categories, public.products, public.customers,
  public.orders, public.order_items, public.order_status_history
from anon, authenticated;

-- anon (the future storefront) reads the catalog only.
grant select on public.categories, public.products to anon;

-- authenticated (admin + staff). Rows are narrowed further by the policies.
grant select on public.profiles to authenticated;
-- Column-level grant: id, email and timestamps can never be changed from the API.
grant update (full_name, avatar_url, role) on public.profiles to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.customers to authenticated;
grant select, insert, update, delete on public.orders to authenticated;
grant select, insert, delete on public.order_items to authenticated;
grant select on public.order_status_history to authenticated;

-- -----------------------------------------------------------------------------
-- profiles
-- Insert: trigger only. Delete: none (remove the auth user instead).
-- Update: own name/avatar; admins any row. Role changes are checked by the
-- profiles_guard_role_change trigger.
-- -----------------------------------------------------------------------------
create policy "Team can view profiles"
  on public.profiles for select to authenticated
  using ((select public.is_staff_or_admin()));

create policy "Users update own profile, admins update any"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

-- -----------------------------------------------------------------------------
-- categories: everyone reads; only admins write.
-- -----------------------------------------------------------------------------
create policy "Storefront can view categories"
  on public.categories for select to anon
  using (true);

create policy "Team can view categories"
  on public.categories for select to authenticated
  using ((select public.is_staff_or_admin()));

create policy "Admins can create categories"
  on public.categories for insert to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update categories"
  on public.categories for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete categories"
  on public.categories for delete to authenticated
  using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- products: storefront sees active ones; team reads/writes; admins delete.
-- -----------------------------------------------------------------------------
create policy "Storefront can view active products"
  on public.products for select to anon
  using (is_active);

create policy "Team can view products"
  on public.products for select to authenticated
  using ((select public.is_staff_or_admin()));

create policy "Team can create products"
  on public.products for insert to authenticated
  with check ((select public.is_staff_or_admin()));

create policy "Team can update products"
  on public.products for update to authenticated
  using ((select public.is_staff_or_admin()))
  with check ((select public.is_staff_or_admin()));

create policy "Admins can delete products"
  on public.products for delete to authenticated
  using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- customers
-- -----------------------------------------------------------------------------
create policy "Team can view customers"
  on public.customers for select to authenticated
  using ((select public.is_staff_or_admin()));

create policy "Team can create customers"
  on public.customers for insert to authenticated
  with check ((select public.is_staff_or_admin()));

create policy "Team can update customers"
  on public.customers for update to authenticated
  using ((select public.is_staff_or_admin()))
  with check ((select public.is_staff_or_admin()));

create policy "Admins can delete customers"
  on public.customers for delete to authenticated
  using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- orders
-- -----------------------------------------------------------------------------
create policy "Team can view orders"
  on public.orders for select to authenticated
  using ((select public.is_staff_or_admin()));

create policy "Team can create orders"
  on public.orders for insert to authenticated
  with check ((select public.is_staff_or_admin()));

create policy "Team can update orders"
  on public.orders for update to authenticated
  using ((select public.is_staff_or_admin()))
  with check ((select public.is_staff_or_admin()));

create policy "Admins can delete orders"
  on public.orders for delete to authenticated
  using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- order_items: no update policy, so items are immutable once written.
-- -----------------------------------------------------------------------------
create policy "Team can view order items"
  on public.order_items for select to authenticated
  using ((select public.is_staff_or_admin()));

create policy "Team can create order items"
  on public.order_items for insert to authenticated
  with check ((select public.is_staff_or_admin()));

create policy "Admins can delete order items"
  on public.order_items for delete to authenticated
  using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- order_status_history: read-only for the team; written by a trigger.
-- -----------------------------------------------------------------------------
create policy "Team can view order history"
  on public.order_status_history for select to authenticated
  using ((select public.is_staff_or_admin()));
