-- Módulo de Leitura (ADR-006, fase 2): a private bucket for the cover photos taken on the phone. Each account
-- only sees, sends and removes files under its own folder (`<user id>/...`). Nothing existing is changed.
-- Applied on 08/12/2026 with Matheus's "sim". Deleting an account does not remove its files: the app does it first.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('capas', 'capas', false, 307200, array['image/jpeg']);

create policy capas_ver_as_proprias on storage.objects for select to authenticated
  using (bucket_id = 'capas' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy capas_enviar_as_proprias on storage.objects for insert to authenticated
  with check (bucket_id = 'capas' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy capas_apagar_as_proprias on storage.objects for delete to authenticated
  using (bucket_id = 'capas' and (storage.foldername(name))[1] = (select auth.uid())::text);
