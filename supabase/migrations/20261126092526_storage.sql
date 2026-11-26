-- =============================================================================
-- Storage buckets and policies (PRD §5.6)
--   product-images: public read; team uploads/replaces; admins delete.
--                   Path: products/<product-id>/<timestamp>.<ext>
--   avatars:        public read; each user writes only in <their-user-id>/
-- Size and type limits are enforced by the bucket itself (and again in the UI).
-- Upserts (replace) need INSERT + SELECT + UPDATE, so all three are granted.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 2 * 1024 * 1024, array['image/jpeg', 'image/png', 'image/webp']),
  ('avatars',        'avatars',        true, 2 * 1024 * 1024, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public             = excluded.public,
    file_size_limit    = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- -----------------------------------------------------------------------------
-- product-images
-- Public files are served by URL without a SELECT policy; this SELECT policy
-- only lets the team list files and upsert.
-- -----------------------------------------------------------------------------
create policy "Team can view product images"
  on storage.objects for select to authenticated
  using (bucket_id = 'product-images' and (select public.is_staff_or_admin()));

create policy "Team can upload product images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = 'products'
    and (select public.is_staff_or_admin())
  );

create policy "Team can replace product images"
  on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and (select public.is_staff_or_admin()))
  with check (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = 'products'
    and (select public.is_staff_or_admin())
  );

create policy "Admins can delete product images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));

-- -----------------------------------------------------------------------------
-- avatars: the first folder must be the user's own id.
-- -----------------------------------------------------------------------------
create policy "Users can view own avatar files"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users can upload own avatar"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users can replace own avatar"
  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users can delete own avatar"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
