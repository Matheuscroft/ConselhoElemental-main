-- Espelho (ADR-024, fase 2): a private bucket for the reference and result photos of a service (a haircut, a manicure). Each
-- account only sees, sends and removes files under its own folder (`<user id>/...`), the same rules as `atelie`, `saude` and `liceu`.
-- File names are random ids, never the name of a person or a place. Nothing existing is changed; the service's record (with its
-- `foto:<folder>/<file>` references) is in `progress_sync.self_care_items.data`, which already accepts it.
-- Deleting an account does not remove its files: the app does it first.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('espelho', 'espelho', false, 1048576, array['image/jpeg']);

create policy espelho_ver_as_proprias on storage.objects for select to authenticated
  using (bucket_id = 'espelho' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy espelho_enviar_as_proprias on storage.objects for insert to authenticated
  with check (bucket_id = 'espelho' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy espelho_apagar_as_proprias on storage.objects for delete to authenticated
  using (bucket_id = 'espelho' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
