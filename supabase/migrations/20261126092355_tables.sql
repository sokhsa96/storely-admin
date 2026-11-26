-- =============================================================================
-- Tables, constraints, indexes and the shared updated_at trigger
-- =============================================================================

-- Keeps `updated_at` current on every update.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- profiles: one row per auth user (created by a trigger, see auth_and_roles).
-- `email` is copied from auth.users so the Team page can show it; the client
-- cannot read auth.users directly.
-- -----------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null default '',
  avatar_url  text,
  role        public.app_role not null default 'staff',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index profiles_role_idx on public.profiles (role);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- categories
-- -----------------------------------------------------------------------------
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name_en     text not null check (length(trim(name_en)) > 0),
  name_ar     text not null check (length(trim(name_ar)) > 0),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_at  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- products
-- -----------------------------------------------------------------------------
create table public.products (
  id                   uuid primary key default gen_random_uuid(),
  sku                  text not null unique,
  name_en              text not null check (length(trim(name_en)) > 0),
  name_ar              text not null check (length(trim(name_ar)) > 0),
  description_en       text,
  description_ar       text,
  category_id          uuid not null references public.categories (id) on delete restrict,
  price                numeric(10, 2) not null check (price >= 0),
  compare_at_price     numeric(10, 2) check (compare_at_price is null or compare_at_price > price),
  stock                integer not null default 0 check (stock >= 0),
  low_stock_threshold  integer not null default 5 check (low_stock_threshold >= 0),
  image_url            text,
  size_ml              integer check (size_ml is null or size_ml > 0),
  is_active            boolean not null default true,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index products_category_id_idx on public.products (category_id);
create index products_is_active_idx on public.products (is_active);
create index products_updated_at_idx on public.products (updated_at desc);
-- Trigram indexes let `ilike '%oud%'` use an index instead of a full scan.
create index products_name_en_trgm_idx on public.products using gin (name_en extensions.gin_trgm_ops);
create index products_name_ar_trgm_idx on public.products using gin (name_ar extensions.gin_trgm_ops);
create index products_sku_trgm_idx on public.products using gin (sku extensions.gin_trgm_ops);

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- customers
-- -----------------------------------------------------------------------------
create table public.customers (
  id          uuid primary key default gen_random_uuid(),
  full_name   text not null check (length(trim(full_name)) > 0),
  email       text not null,
  phone       text,
  city        text,
  created_at  timestamptz not null default now()
);

-- Case-insensitive uniqueness: "Sara@x.com" and "sara@x.com" are the same customer.
create unique index customers_email_unique_idx on public.customers (lower(email));
create index customers_created_at_idx on public.customers (created_at);
create index customers_city_idx on public.customers (city);
create index customers_full_name_trgm_idx on public.customers using gin (full_name extensions.gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- orders
-- order_number is shown as #10001. An identity column guarantees uniqueness
-- and `truncate ... restart identity` resets it for the demo reset.
-- -----------------------------------------------------------------------------
create table public.orders (
  id                uuid primary key default gen_random_uuid(),
  order_number      bigint generated always as identity (start with 10001) unique,
  customer_id       uuid not null references public.customers (id) on delete restrict,
  status            public.order_status not null default 'pending',
  subtotal          numeric(10, 2) not null default 0 check (subtotal >= 0),
  shipping_fee      numeric(10, 2) not null default 0 check (shipping_fee >= 0),
  total             numeric(10, 2) not null default 0 check (total >= 0),
  shipping_city     text,
  shipping_address  text,
  notes             text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index orders_status_idx on public.orders (status);
create index orders_created_at_idx on public.orders (created_at desc);
create index orders_customer_id_idx on public.orders (customer_id);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- order_items: names and prices are snapshots taken when the order was placed.
-- -----------------------------------------------------------------------------
create table public.order_items (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references public.orders (id) on delete cascade,
  product_id       uuid not null references public.products (id) on delete restrict,
  product_name_en  text not null,
  product_name_ar  text not null,
  unit_price       numeric(10, 2) not null check (unit_price >= 0),
  quantity         integer not null check (quantity > 0),
  line_total       numeric(10, 2) generated always as (unit_price * quantity) stored
);

create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_product_id_idx on public.order_items (product_id);

-- -----------------------------------------------------------------------------
-- order_status_history: drives the timeline on the order details page.
-- -----------------------------------------------------------------------------
create table public.order_status_history (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  from_status  public.order_status,
  to_status    public.order_status not null,
  changed_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now()
);

create index order_status_history_order_id_idx on public.order_status_history (order_id, created_at);
create index order_status_history_changed_by_idx on public.order_status_history (changed_by);
