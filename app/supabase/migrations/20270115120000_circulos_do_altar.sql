-- Círculos do Altar (ADR-038, fase 10 do ADR-031): rituais em grupo e egrégora.
--
-- Só cria. Nenhuma tabela, linha ou função existente muda.
--
-- Privacidade: crença é dado sensível. As tabelas ficam num esquema fora da API e sem permissão para ninguém; o app só chega a
-- elas pelas funções `circulo_*`, que conferem quem chama. Nenhuma devolve o identificador da conta de outra pessoa.
-- Apagar a conta apaga a participação, as presenças e as palavras (cascade).

create schema if not exists altar_grupo;
revoke all on schema altar_grupo from public;

create table altar_grupo.circulos (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 60),
  intencao text check (char_length(intencao) between 1 and 200),
  convite text unique,
  convite_vence timestamptz,
  criado_em timestamptz not null default now()
);

create table altar_grupo.membros (
  id uuid primary key default gen_random_uuid(),
  circulo_id uuid not null references altar_grupo.circulos(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 40),
  cuida boolean not null default false,
  -- clock_timestamp: a ordem de chegada decide quem passa a cuidar.
  entrou_em timestamptz not null default clock_timestamp(),
  unique (circulo_id, user_id)
);
create index membros_da_conta on altar_grupo.membros (user_id);

create table altar_grupo.encontros (
  id uuid primary key default gen_random_uuid(),
  circulo_id uuid not null references altar_grupo.circulos(id) on delete cascade,
  ritual jsonb not null,
  quando timestamptz not null,
  marcado_por uuid references altar_grupo.membros(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index encontros_do_circulo on altar_grupo.encontros (circulo_id, quando desc);
create index encontros_de_quem_marcou on altar_grupo.encontros (marcado_por);

create table altar_grupo.presencas (
  encontro_id uuid not null references altar_grupo.encontros(id) on delete cascade,
  membro_id uuid not null references altar_grupo.membros(id) on delete cascade,
  palavra text check (char_length(palavra) between 1 and 140),
  feita_em timestamptz not null default now(),
  primary key (encontro_id, membro_id)
);
create index presencas_do_membro on altar_grupo.presencas (membro_id);

alter table altar_grupo.circulos enable row level security;
alter table altar_grupo.membros enable row level security;
alter table altar_grupo.encontros enable row level security;
alter table altar_grupo.presencas enable row level security;
revoke all on all tables in schema altar_grupo from public, anon, authenticated;

-- Quem cuida saiu, foi embora com a conta ou o círculo ficou vazio.
create function altar_grupo.depois_de_sair() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from altar_grupo.membros where circulo_id = old.circulo_id) then
    delete from altar_grupo.circulos where id = old.circulo_id;
  elsif not exists (select 1 from altar_grupo.membros where circulo_id = old.circulo_id and cuida) then
    update altar_grupo.membros set cuida = true
      where id = (select id from altar_grupo.membros where circulo_id = old.circulo_id order by entrou_em, id limit 1);
  end if;
  return null;
end $$;
create trigger depois_de_sair after delete on altar_grupo.membros for each row execute function altar_grupo.depois_de_sair();

create function altar_grupo.eu() returns uuid
language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'circulo_sem_conta' using errcode = '28000'; end if;
  return auth.uid();
end $$;

-- A participação de quem chama. Círculo que não existe e círculo dos outros dão o mesmo erro.
create function altar_grupo.participo(p_circulo uuid, p_cuidando boolean default false) returns altar_grupo.membros
language plpgsql stable security definer set search_path = '' as $$
declare m altar_grupo.membros;
begin
  select * into m from altar_grupo.membros where circulo_id = p_circulo and user_id = altar_grupo.eu();
  if m.id is null then raise exception 'circulo_nao_encontrado' using errcode = 'P0002'; end if;
  if p_cuidando and not m.cuida then raise exception 'circulo_so_quem_cuida' using errcode = '42501'; end if;
  return m;
end $$;

create function altar_grupo.texto(p_valor text, p_limite int, p_erro text default null) returns text
language plpgsql immutable set search_path = '' as $$
declare limpo text := nullif(btrim(regexp_replace(coalesce(p_valor, ''), '\s+', ' ', 'g')), '');
begin
  if char_length(limpo) > p_limite then raise exception 'circulo_texto_longo' using errcode = '22023'; end if;
  if limpo is null and p_erro is not null then raise exception '%', p_erro using errcode = '22023'; end if;
  return limpo;
end $$;

-- No máximo 10 círculos por conta. A trava é por conta: duas chamadas juntas não passam do limite.
create function altar_grupo.cabe_mais_um() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(altar_grupo.eu()::text, 38038));
  if (select count(*) from altar_grupo.membros where user_id = altar_grupo.eu()) >= 10 then
    raise exception 'circulo_muitos' using errcode = '22023';
  end if;
end $$;

-- ---------- o que o app chama ----------

create function public.circulo_ler() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'nome', c.nome, 'intencao', c.intencao, 'cuido', eu.cuida,
    'convite', case when eu.cuida and c.convite_vence > now() then c.convite end,
    'conviteVence', case when eu.cuida and c.convite_vence > now() then c.convite_vence end,
    'pessoas', (select jsonb_agg(jsonb_build_object('id', m.id, 'nome', m.nome, 'cuida', m.cuida, 'eu', m.id = eu.id) order by m.entrou_em, m.id)
      from altar_grupo.membros m where m.circulo_id = c.id),
    'encontros', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', e.id, 'ritual', e.ritual, 'quando', e.quando, 'marcadoPor', e.marcado_por,
        'presencas', (select coalesce(jsonb_agg(jsonb_build_object('pessoa', p.membro_id, 'palavra', p.palavra) order by p.feita_em), '[]'::jsonb)
          from altar_grupo.presencas p where p.encontro_id = e.id)) order by e.quando desc), '[]'::jsonb)
      from (select * from altar_grupo.encontros x where x.circulo_id = c.id order by x.quando desc limit 60) e)
  ) order by eu.entrou_em), '[]'::jsonb)
  from altar_grupo.membros eu join altar_grupo.circulos c on c.id = eu.circulo_id
  where eu.user_id = auth.uid();
$$;

create function public.circulo_criar(p_nome text, p_intencao text, p_meu_nome text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare novo uuid;
begin
  perform altar_grupo.cabe_mais_um();
  insert into altar_grupo.circulos (nome, intencao)
    values (altar_grupo.texto(p_nome, 60, 'circulo_sem_nome'), altar_grupo.texto(p_intencao, 200)) returning id into novo;
  insert into altar_grupo.membros (circulo_id, user_id, nome, cuida)
    values (novo, altar_grupo.eu(), altar_grupo.texto(p_meu_nome, 40, 'circulo_sem_meu_nome'), true);
  return novo;
end $$;

create function public.circulo_ajustar(p_circulo uuid, p_nome text, p_intencao text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform altar_grupo.participo(p_circulo, true);
  update altar_grupo.circulos set nome = altar_grupo.texto(p_nome, 60, 'circulo_sem_nome'), intencao = altar_grupo.texto(p_intencao, 200) where id = p_circulo;
end $$;

-- Um código por vez: abrir de novo troca o anterior; fechar tira.
create function public.circulo_convidar(p_circulo uuid, p_abrir boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform altar_grupo.participo(p_circulo, true);
  update altar_grupo.circulos set
    convite = case when p_abrir then upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)) end,
    convite_vence = case when p_abrir then now() + interval '7 days' end
  where id = p_circulo;
end $$;

create function altar_grupo.do_convite(p_codigo text) returns altar_grupo.circulos
language plpgsql stable security definer set search_path = '' as $$
declare c altar_grupo.circulos;
begin
  perform altar_grupo.eu();
  select * into c from altar_grupo.circulos
    where convite = upper(regexp_replace(coalesce(p_codigo, ''), '[^0-9A-Za-z]', '', 'g')) and convite_vence > now();
  if c.id is null then raise exception 'circulo_convite_invalido' using errcode = 'P0002'; end if;
  return c;
end $$;

-- O que se vê antes de entrar: o bastante para decidir, sem os nomes de quem participa, fora o de quem cuida.
create function public.circulo_ver_convite(p_codigo text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c altar_grupo.circulos := altar_grupo.do_convite(p_codigo);
begin
  return jsonb_build_object('nome', c.nome, 'intencao', c.intencao,
    'quemCuida', (select nome from altar_grupo.membros where circulo_id = c.id and cuida limit 1),
    'pessoas', (select count(*) from altar_grupo.membros where circulo_id = c.id),
    'jaParticipo', exists (select 1 from altar_grupo.membros where circulo_id = c.id and user_id = altar_grupo.eu()));
end $$;

create function public.circulo_entrar(p_codigo text, p_meu_nome text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare c altar_grupo.circulos := altar_grupo.do_convite(p_codigo);
begin
  if exists (select 1 from altar_grupo.membros where circulo_id = c.id and user_id = altar_grupo.eu()) then return c.id; end if;
  perform altar_grupo.cabe_mais_um();
  -- Trava o círculo e confere de novo: o convite pode ter caído, e o lugar, acabado.
  perform 1 from altar_grupo.circulos where id = c.id and convite = c.convite for update;
  if not found then raise exception 'circulo_convite_invalido' using errcode = 'P0002'; end if;
  if (select count(*) from altar_grupo.membros where circulo_id = c.id) >= 30 then raise exception 'circulo_cheio' using errcode = '22023'; end if;
  insert into altar_grupo.membros (circulo_id, user_id, nome) values (c.id, altar_grupo.eu(), altar_grupo.texto(p_meu_nome, 40, 'circulo_sem_meu_nome'))
    on conflict (circulo_id, user_id) do nothing;
  return c.id;
end $$;

create function public.circulo_meu_nome(p_circulo uuid, p_nome text) returns void
language plpgsql security definer set search_path = '' as $$
declare m altar_grupo.membros := altar_grupo.participo(p_circulo);
begin
  update altar_grupo.membros set nome = altar_grupo.texto(p_nome, 40, 'circulo_sem_meu_nome') where id = m.id;
end $$;

create function public.circulo_sair(p_circulo uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m altar_grupo.membros := altar_grupo.participo(p_circulo);
begin
  delete from altar_grupo.membros where id = m.id;
end $$;

-- O convite aberto cai junto: o código antigo não serve de volta.
create function public.circulo_tirar(p_circulo uuid, p_pessoa uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m altar_grupo.membros := altar_grupo.participo(p_circulo, true);
begin
  if p_pessoa = m.id then raise exception 'circulo_use_sair' using errcode = '22023'; end if;
  update altar_grupo.circulos set convite = null, convite_vence = null where id = p_circulo;
  delete from altar_grupo.membros where id = p_pessoa and circulo_id = p_circulo;
end $$;

create function public.circulo_marcar(p_circulo uuid, p_ritual jsonb, p_quando timestamptz) returns uuid
language plpgsql security definer set search_path = '' as $$
declare m altar_grupo.membros := altar_grupo.participo(p_circulo); novo uuid;
begin
  if jsonb_typeof(p_ritual) is distinct from 'object' or jsonb_typeof(p_ritual -> 'passos') is distinct from 'array'
    or jsonb_typeof(p_ritual -> 'nome') is distinct from 'string' or octet_length(p_ritual::text) > 40000 then
    raise exception 'circulo_ritual_invalido' using errcode = '22023';
  end if;
  if jsonb_array_length(p_ritual -> 'passos') not between 1 and 20 or char_length(p_ritual ->> 'nome') not between 1 and 80 then
    raise exception 'circulo_ritual_invalido' using errcode = '22023';
  end if;
  if p_quando is null or p_quando < now() - interval '1 hour' or p_quando > now() + interval '1 year' then
    raise exception 'circulo_hora_invalida' using errcode = '22023';
  end if;
  perform 1 from altar_grupo.circulos where id = p_circulo for update;
  if (select count(*) from altar_grupo.encontros where circulo_id = p_circulo and quando > now()) >= 20 then
    raise exception 'circulo_muitos_encontros' using errcode = '22023';
  end if;
  insert into altar_grupo.encontros (circulo_id, ritual, quando, marcado_por)
    values (p_circulo, jsonb_strip_nulls(jsonb_build_object('id', p_ritual -> 'id', 'nome', p_ritual -> 'nome', 'intencao', p_ritual -> 'intencao', 'passos', p_ritual -> 'passos')), p_quando, m.id)
    returning id into novo;
  return novo;
end $$;

create function public.circulo_desmarcar(p_encontro uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e altar_grupo.encontros; m altar_grupo.membros;
begin
  select * into e from altar_grupo.encontros where id = p_encontro;
  m := altar_grupo.participo(e.circulo_id);
  if not m.cuida and e.marcado_por is distinct from m.id then raise exception 'circulo_so_quem_marcou' using errcode = '42501'; end if;
  delete from altar_grupo.encontros where id = p_encontro;
end $$;

-- Confirmar de novo troca a palavra; `p_estive` falso tira a presença.
create function public.circulo_presenca(p_encontro uuid, p_estive boolean, p_palavra text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare e altar_grupo.encontros; m altar_grupo.membros;
begin
  select * into e from altar_grupo.encontros where id = p_encontro;
  m := altar_grupo.participo(e.circulo_id);
  if not p_estive then delete from altar_grupo.presencas where encontro_id = e.id and membro_id = m.id; return; end if;
  if now() < e.quando - interval '1 hour' or now() > e.quando + interval '7 days' then raise exception 'circulo_fora_da_hora' using errcode = '22023'; end if;
  insert into altar_grupo.presencas (encontro_id, membro_id, palavra) values (e.id, m.id, altar_grupo.texto(p_palavra, 140))
    on conflict (encontro_id, membro_id) do update set palavra = excluded.palavra;
end $$;

-- O Supabase dá execução a todos nas funções novas de `public`: só quem tem conta aberta chama.
revoke all on all functions in schema altar_grupo from public, anon, authenticated;
do $permissoes$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('circulo_ler', 'circulo_criar', 'circulo_ajustar', 'circulo_convidar', 'circulo_ver_convite', 'circulo_entrar',
      'circulo_meu_nome', 'circulo_sair', 'circulo_tirar', 'circulo_marcar', 'circulo_desmarcar', 'circulo_presenca')
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $permissoes$;
