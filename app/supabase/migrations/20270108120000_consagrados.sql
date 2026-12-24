-- Altar (ADR-031, fase 3), objetos consagrados: `practice_items` passa a aceitar também o tipo `consagrado` (o objeto) e
-- `practice_records`, o tipo `comigo` (um dia com ele); os tipos que já existem continuam. Um espaço privado para a foto do objeto, de
-- nome neutro como as tabelas (crença é dado sensível). Cada conta só vê, envia e apaga arquivos da própria pasta
-- (`<id da conta>/...`), as mesmas regras de `bichos` e `plantas`. Excluir a conta não apaga arquivos: o app apaga antes.
begin;

alter table progress_sync.practice_items drop constraint practice_items_kind_check;
alter table progress_sync.practice_items add constraint practice_items_kind_check check (kind in ('caminho','ritual','roda','consagrado'));

alter table progress_sync.practice_records drop constraint practice_records_kind_check;
alter table progress_sync.practice_records add constraint practice_records_kind_check check (kind in ('feito','palpite','comigo'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('praticas', 'praticas', false, 1048576, array['image/jpeg']);

create policy praticas_ver_as_proprias on storage.objects for select to authenticated
  using (bucket_id = 'praticas' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy praticas_enviar_as_proprias on storage.objects for insert to authenticated
  with check (bucket_id = 'praticas' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy praticas_apagar_as_proprias on storage.objects for delete to authenticated
  using (bucket_id = 'praticas' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
