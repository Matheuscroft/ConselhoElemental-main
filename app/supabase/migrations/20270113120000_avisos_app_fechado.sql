-- Avisos com o app fechado (H.3): liga o envio. Completa a migração 20261206120000_push_avisos_botica.sql.
--
-- 1. O limite de avisos pendentes sobe de 100 para 500 por pessoa (cada aparelho guarda até 96), com o search_path fixo.
-- 2. O agendador chama a Edge Function `send-push` a cada minuto, só quando há aviso vencido.
-- 3. O segredo que prova que é o agendador nasce aqui, dentro do cofre do banco (Vault): não está neste arquivo, ninguém o
--    copia, e só a chave de serviço consegue conferi-lo.
--
-- Nenhuma tabela nova e nenhum dado novo de ninguém. O servidor continua sem saber do que é cada aviso.
-- Para parar o envio: select cron.unschedule('avisos-app-fechado');

create or replace function public.push_avisos_limite()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.push_avisos where user_id = new.user_id and enviado_em is null) >= 500 then
    raise exception 'Muitos avisos pendentes.';
  end if;
  return new;
end;
$$;

-- O banco dos testes não tem agendador nem cofre: ali só a parte de cima vale.
do $bloco$
begin
  if not exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron') then return; end if;

  create extension if not exists pg_cron;
  create extension if not exists pg_net;

  if not exists (select 1 from vault.secrets where name = 'push_cron_secret') then
    perform vault.create_secret(
      replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
      'push_cron_secret', 'Prova que quem chama a função send-push é o agendador.');
  end if;

  execute $sql$
    create or replace function public.push_confere_agendador(segredo text)
    returns boolean language sql stable security definer set search_path = '' as $f$
      select exists (select 1 from vault.decrypted_secrets where name = 'push_cron_secret' and decrypted_secret = segredo);
    $f$
  $sql$;
  execute 'revoke all on function public.push_confere_agendador(text) from public, anon, authenticated';
  execute 'grant execute on function public.push_confere_agendador(text) to service_role';

  perform cron.schedule('avisos-app-fechado', '* * * * *', $job$
    select net.http_post(
      url := 'https://myvxvgeyseoyugskqlqr.supabase.co/functions/v1/send-push',
      headers := jsonb_build_object('Content-Type', 'application/json',
        'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'push_cron_secret')),
      body := '{}'::jsonb)
    where exists (select 1 from public.push_avisos where enviado_em is null and dispara_em <= now());
  $job$);

  -- O agendador anota cada execução (1.440 por dia): guarda só três dias.
  perform cron.schedule('avisos-limpar-historico', '17 4 * * *',
    $job$delete from cron.job_run_details where end_time < now() - interval '3 days'$job$);
end;
$bloco$;
