-- Morada (ADR-026, fase 4): a private bucket for photos and PDFs of purchase receipts (nota fiscal). Each account only sees,
-- sends and removes files under its own folder (`<user id>/...`), the same rules as `saude` and `liceu`. File names are random
-- ids, never the name of a product or a store. Nothing existing is changed; the bem's record (with its `ficha`) is in
-- `progress_sync.home_items.data`, which already accepts it.
-- Deleting an account does not remove its files: the app does it first.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('morada', 'morada', false, 5242880, array['image/jpeg', 'application/pdf']);

create policy morada_ver_as_proprias on storage.objects for select to authenticated
  using (bucket_id = 'morada' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy morada_enviar_as_proprias on storage.objects for insert to authenticated
  with check (bucket_id = 'morada' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy morada_apagar_as_proprias on storage.objects for delete to authenticated
  using (bucket_id = 'morada' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
