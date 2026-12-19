-- Enfermaria (ADR-020, fase 2): a private bucket for photos and PDFs of prescriptions and exam results. Each account
-- only sees, sends and removes files under its own folder (`<user id>/...`), the same rules as `liceu`. File names
-- are random ids, never the name of an exam or a medicine. Nothing existing is changed.
-- Deleting an account does not remove its files: the app does it first.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('saude', 'saude', false, 5242880, array['image/jpeg', 'application/pdf']);

create policy saude_ver_as_proprias on storage.objects for select to authenticated
  using (bucket_id = 'saude' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy saude_enviar_as_proprias on storage.objects for insert to authenticated
  with check (bucket_id = 'saude' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy saude_apagar_as_proprias on storage.objects for delete to authenticated
  using (bucket_id = 'saude' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
