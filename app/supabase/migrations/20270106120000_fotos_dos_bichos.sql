-- Bestiário (ADR-030, fase 2): um espaço privado para as fotos dos bichos e da carteirinha de vacinação. Cada conta só vê, envia e
-- apaga arquivos da própria pasta (`<id da conta>/...`), as mesmas regras de `plantas`, `espelho`, `atelie`, `saude` e `liceu`. O
-- nome do arquivo é sorteado, nunca o do bicho. `progress_sync.pet_records` passa a aceitar também o tipo `foto` (o registro com o
-- dia e o endereço `foto:<pasta>/<arquivo>`); os tipos que já existem continuam. Excluir a conta não apaga arquivos: o app apaga antes.
begin;

alter table progress_sync.pet_records drop constraint pet_records_kind_check;
alter table progress_sync.pet_records add constraint pet_records_kind_check check (kind in ('feito','vacina','consulta','peso','foto'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bichos', 'bichos', false, 1048576, array['image/jpeg']);

create policy bichos_ver_as_proprias on storage.objects for select to authenticated
  using (bucket_id = 'bichos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy bichos_enviar_as_proprias on storage.objects for insert to authenticated
  with check (bucket_id = 'bichos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy bichos_apagar_as_proprias on storage.objects for delete to authenticated
  using (bucket_id = 'bichos' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
