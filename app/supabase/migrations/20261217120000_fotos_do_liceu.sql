-- Liceu (ADR-018, fase 4): a private bucket for photos of certificates and diplomas. Each account only sees, sends
-- and removes files under its own folder (`<user id>/...`). Nothing existing is changed.
-- Applied on 17/12/2026 with Matheus's "sim". Deleting an account does not remove its files: the app does it first.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('liceu', 'liceu', false, 1048576, array['image/jpeg']);

create policy liceu_ver_as_proprias on storage.objects for select to authenticated
  using (bucket_id = 'liceu' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy liceu_enviar_as_proprias on storage.objects for insert to authenticated
  with check (bucket_id = 'liceu' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy liceu_apagar_as_proprias on storage.objects for delete to authenticated
  using (bucket_id = 'liceu' and (storage.foldername(name))[1] = (select auth.uid())::text);
