-- Jardim (ADR-029, fase 2): um espaço privado para as fotos do diário das plantas. Cada conta só vê, envia e apaga arquivos da
-- própria pasta (`<id da conta>/...`), as mesmas regras de `espelho`, `atelie`, `saude` e `liceu`. O nome do arquivo é sorteado,
-- nunca o da planta. Nada que existe é mudado; o registro do diário (com `foto:<pasta>/<arquivo>`) fica em
-- `progress_sync.plant_records.data`, que já aceita o tipo `diario`. Excluir a conta não apaga arquivos: o app apaga antes.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('plantas', 'plantas', false, 1048576, array['image/jpeg']);

create policy plantas_ver_as_proprias on storage.objects for select to authenticated
  using (bucket_id = 'plantas' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy plantas_enviar_as_proprias on storage.objects for insert to authenticated
  with check (bucket_id = 'plantas' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy plantas_apagar_as_proprias on storage.objects for delete to authenticated
  using (bucket_id = 'plantas' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
