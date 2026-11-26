-- =============================================================================
-- Extensions, enums and default privileges
-- =============================================================================

-- Trigram indexes for fast `ilike '%term%'` search on product names (PRD §5.2).
create extension if not exists pg_trgm with schema extensions;

create type public.app_role as enum ('admin', 'staff');

create type public.order_status as enum (
  'pending',
  'processing',
  'shipped',
  'delivered',
  'cancelled'
);

-- -----------------------------------------------------------------------------
-- Make Data API exposure opt-in.
-- By default Supabase grants every new table/function in `public` to anon and
-- authenticated. We revoke those defaults so each object must be granted
-- explicitly (see the RLS migration). A forgotten grant then fails closed
-- instead of silently exposing a table.
-- -----------------------------------------------------------------------------
alter default privileges for role postgres in schema public
  revoke select, insert, update, delete, truncate, references, trigger on tables
  from anon, authenticated;

alter default privileges for role postgres in schema public
  revoke usage, select, update on sequences from anon, authenticated;

alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated;
