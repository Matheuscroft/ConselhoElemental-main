-- Documentos (ADR-033, fase 1): a private bucket for photos and PDFs of personal documents. Each account only sees, sends and
-- removes files under its own folder (`<user id>/...`), the same rules as `saude` and `morada`. File names are random ids, never
-- the name, type or number of a document. Nothing existing is changed: the document's record is in `progress_sync.list_items.data`,
-- which already accepts it.
-- Deleting an account does not remove its files: the app does it first.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documentos', 'documentos', false, 5242880, array['image/jpeg', 'application/pdf']);

create policy documentos_ver_as_proprias on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy documentos_enviar_as_proprias on storage.objects for insert to authenticated
  with check (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy documentos_apagar_as_proprias on storage.objects for delete to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
