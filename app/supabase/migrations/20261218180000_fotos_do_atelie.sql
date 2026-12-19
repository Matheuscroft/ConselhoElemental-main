-- Ateliê (ADR-022, fase 4): a private bucket for photos of works (drawings, paintings, sculptures, sheet music). Each
-- account only sees, sends and removes files under its own folder (`<user id>/...`). Nothing existing is changed.
-- Same mold as `fotos_do_liceu`. Deleting an account does not remove its files: the app does it first.
-- Applied on 18/12/2026 with Matheus's "sim" (migration `fotos_do_atelie`).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('atelie', 'atelie', false, 1048576, array['image/jpeg']);

create policy atelie_ver_as_proprias on storage.objects for select to authenticated
  using (bucket_id = 'atelie' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy atelie_enviar_as_proprias on storage.objects for insert to authenticated
  with check (bucket_id = 'atelie' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy atelie_apagar_as_proprias on storage.objects for delete to authenticated
  using (bucket_id = 'atelie' and (storage.foldername(name))[1] = (select auth.uid())::text);
