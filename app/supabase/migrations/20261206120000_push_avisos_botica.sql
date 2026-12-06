-- Avisos com o app fechado (Web Push) — Botica fase 3 (Matheus, 06/12/2026).
--
-- APLICADA em 06/12/2026 no projeto do app, depois do "sim" de Matheus (sem o search_path fixo da função, ainda pendente).
--
-- Privacidade: o servidor guarda só (a) a assinatura de push de cada aparelho e (b) os INSTANTES em que o
-- aparelho deve ser avisado. Não há nome de remédio, dose, item nem texto de notificação aqui: o texto é
-- genérico e vive no service worker e na Edge Function `send-push`.
--
-- Cada pessoa só enxerga e altera as próprias linhas (RLS). O envio roda com a chave de serviço, dentro da
-- Edge Function, e nunca passa pelo navegador.

create table if not exists public.push_assinaturas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  criado_em timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.push_avisos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null references public.push_assinaturas(endpoint) on delete cascade,
  dispara_em timestamptz not null,
  enviado_em timestamptz,
  unique (endpoint, dispara_em)
);

-- O envio procura só o que ainda não saiu e já venceu.
create index if not exists idx_push_avisos_pendentes on public.push_avisos (dispara_em) where enviado_em is null;
create index if not exists idx_push_avisos_usuario on public.push_avisos (user_id, endpoint);

alter table public.push_assinaturas enable row level security;
alter table public.push_avisos enable row level security;

drop policy if exists push_assinaturas_proprias on public.push_assinaturas;
create policy push_assinaturas_proprias on public.push_assinaturas
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists push_avisos_proprios on public.push_avisos;
create policy push_avisos_proprios on public.push_avisos
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Limite de abuso: no máximo 100 avisos pendentes por pessoa (o app envia até 48).
create or replace function public.push_avisos_limite()
returns trigger language plpgsql as $$
begin
  if (select count(*) from public.push_avisos where user_id = new.user_id and enviado_em is null) >= 100 then
    raise exception 'Muitos avisos pendentes.';
  end if;
  return new;
end;
$$;

drop trigger if exists push_avisos_limite on public.push_avisos;
create trigger push_avisos_limite before insert on public.push_avisos
  for each row execute function public.push_avisos_limite();

-- ---------------------------------------------------------------------------------------------------------
-- DEPOIS da migração, uma vez, no SQL Editor do painel (NÃO commitar o segredo): agenda o envio a cada minuto.
-- Pré-requisitos: extensões pg_cron e pg_net ligadas; Edge Function `send-push` publicada com --no-verify-jwt
-- e os segredos PUSH_CRON_SECRET, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY e VAPID_SUBJECT definidos.
--
--   select cron.schedule('push-botica-cada-minuto', '* * * * *', $job$
--     select net.http_post(
--       url := 'https://<ID-DO-PROJETO>.supabase.co/functions/v1/send-push',
--       headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', '<MESMO-VALOR-DE-PUSH_CRON_SECRET>'),
--       body := '{}'::jsonb
--     );
--   $job$);
--
-- Para parar: select cron.unschedule('push-botica-cada-minuto');
-- ---------------------------------------------------------------------------------------------------------
