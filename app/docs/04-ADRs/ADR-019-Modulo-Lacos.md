---
title: "ADR-019: Módulo Laços (família, amor, amigos e rolês)"
date: "2026-12-17"
status: "Aprovado por Matheus em 17/12/2026 (nome, pontos, Faz tempo, ritmo, Já nos falamos e Santuário); fase 1 publicada em 17/12/2026; fase 2 publicada em 17/12/2026; fase 3 publicada em 17/12/2026. SQL aprovado e aplicado em 17/12/2026"
---

# ADR-019: Módulo Laços (família, amor, amigos e rolês)

## Contexto

Matheus quer um módulo de Água para as relações: amigos, namoro, família, aniversários, lembretes, rolês e festas. Um exemplo dele: mostrar um amigo com quem a pessoa nunca mais saiu.

As áreas já existem e não têm módulo: **Relacionamentos** (`area-relacionamentos`: Parceiro(a), Amizades, Vida social, Família) e **Família** (`area-familia`: Pais, Filhos, Parentes, Animal de estimação).

A agenda do celular já guarda nome e aniversário. O que ela não responde é **"quem eu estou deixando passar?"** e **"o que eu queria lembrar sobre essa pessoa?"**. O módulo gira em torno disso:

**lembrar → combinar → viver → guardar**

O capítulo [07-Principios-de-UX-e-Fluxos](../02-Platform-Architecture/07-Principios-de-UX-e-Fluxos.md) vale aqui: registro voluntário, nada inferido, e valor ausente aparece como ausente.

**XP e pontuação só mudam com aprovação de Matheus.** Desenho, pontuação e SQL foram aprovados em 17/12/2026.

## Princípios

1. **A pessoa não vira número.** Sem nota da relação, sem ranking de amigos e sem barra de amizade.
2. **Convite, nunca cobrança.** "Faz um tempo que você e a Ana não se veem", e não "Você está atrasado com a Ana".
3. **Só afirma o que foi registrado.** Sem registro, a tela diz "sem registro ainda", não "vocês nunca mais se viram".
4. **Pouco para digitar.** Cadastrar pede só o apelido e o círculo. Registrar um momento leva dois ou três toques.

## Desenho

### Pessoas

| Campo | Detalhe |
|---|---|
| Apelido | Obrigatório, até 40 letras, como em Relações do Astrolábio |
| Círculo | Família, Amor, Amigos, Outros ou Bichos (os cuidados do bicho ficam no Bestiário, [ADR-030](ADR-030-Modulo-Bestiario.md); nome e guardado valem nos dois, e apagar tira dos dois) |
| Vínculo | Opcional: mãe, irmão, namorada, amigo da faculdade |
| Aniversário | Dia e mês; o ano é opcional, e sem ele a idade não aparece |
| Outras datas | Começo do namoro, casamento, dia em que o gato chegou |
| Para lembrar | Linhas curtas: "não come camarão", "entrevista na sexta" |
| Ideias de presente | Lista, com a marca "já dei" (fase 2) |
| Ritmo | De quanto em quanto tempo a pessoa quer ver ou falar com ela |

- **Situação:** *presente* ou *guardada*. A guardada fica com o histórico, mas sai das sugestões, dos aniversários e dos avisos. Serve para término, afastamento e luto, e o app não pergunta o motivo.
- Na página da pessoa: a última vez que se viram, a última vez que se falaram, o que lembrar e a linha do tempo dos momentos.

### Grupos (panelinhas)

Pedido de Matheus em 17/12/2026: guardar as panelinhas, como "Turma da faculdade", "Galera do vôlei" ou "Primos".

- **Campos:** nome, símbolo e cor (só para reconhecer), membros, para lembrar e ritmo opcional ("a gente se vê uma vez por mês").
- Uma pessoa pode estar em vários grupos, ou em nenhum. O grupo não muda o círculo dela.
- **Página do grupo:** os membros, a última vez juntos, o próximo rolê e a linha do tempo dos momentos dele.
- **Registrar com o grupo:** escolher o grupo marca todos os membros, e a pessoa desmarca quem não foi. O momento guarda quem estava de verdade, e cada um conta como visto.
- **Última vez juntos** é o último rolê, visita, festa ou viagem registrado com aquele grupo, mesmo que alguém tenha faltado. Ligação e mensagem não contam (decisão de Matheus em 17/12/2026). Não é deduzida de quem estava num rolê qualquer.
- Entrar ou sair de um grupo não muda momentos antigos.
- Grupo também pode ser **guardado**. Apagar um grupo não apaga pessoas nem momentos: eles só perdem a ligação.

### Momentos e rolês

Uma coisa só, com situação, para o rolê combinado virar lembrança sem ser digitado de novo.

- **Tipos:** rolê, visita, festa, viagem, ligação e mensagem. Os quatro primeiros contam como **se viram**; ligação e mensagem, como **se falaram**.
- **Campos:** dia, com quem (uma ou várias pessoas, ou um grupo), e, se quiser, hora, lugar, título e nota.
- **Situação:** combinado, aconteceu ou não rolou.
- Passado o dia de um combinado, o app pergunta uma vez: **"Rolou?"**, com "Sim", "Não rolou" e "Remarcar". Sem resposta, não conta como encontro.

### Faz tempo

É o coração do módulo: o amigo com quem você nunca mais saiu.

- Cada pessoa pode ter um **ritmo**: 1 semana, 2 semanas, 1 mês, 3 meses, 6 meses, 1 ano ou **sem ritmo**. A pessoa escolhe se o ritmo é de **ver** ou de **falar**. Ver também conta como falar.
- O cadastro sugere um ritmo pelo círculo, e dá para trocar: Família 2 semanas (falar), Amigos 1 mês (ver), Outros 6 meses (falar). Amor e Bichos começam sem ritmo.
- No cadastro há uma pergunta opcional, "quando se viram pela última vez?": este mês, há alguns meses, há mais de um ano ou não lembro. Sem ela, a conta começa no primeiro momento registrado.
- **Quem aparece:** quem passou do ritmo, pela conta `dias desde a última vez ÷ dias do ritmo`, do maior para o menor. Empate: quem está há mais dias.

  | Pessoa | Ritmo | Última vez | Conta | Ordem |
  |---|---|---|---|---|
  | Ana | 30 dias | há 80 dias | 2,67 | 1ª |
  | Avó | 14 dias | há 21 dias | 1,50 | 2ª |
  | Léo | 90 dias | há 100 dias | 1,11 | 3ª |

- **Grupos com ritmo** entram na mesma conta, pela última vez juntos ("Faz 3 meses que a Turma da faculdade não se reúne").
- **Uma pessoa ou um grupo por dia** em destaque, para não virar lista de culpa. As outras ficam em "Ver mais".
- Quem já tem um rolê combinado não aparece.
- **Já nos falamos** com quem tem ritmo de ver (inclui grupos) anota a mensagem, que não conta como encontro, e o convite descansa 7 dias.
- O destaque do dia, depois de resolvido, não é trocado por outro: o próximo aparece amanhã.
- **Ações:** "Combinar um rolê", "Já nos falamos", "Hoje não" (volta em 7 dias) e "Mudar o ritmo".
- O app não manda mensagem por você e não abre a conversa: não guarda telefone.

### Aniversários e datas

- A lista dos próximos 30 dias fica no início do módulo, e as datas aparecem no Temporal.
- **Aviso dentro do app** 7 dias antes e no dia. No de 7 dias, um botão cria o encargo "Comprar presente para…", só se a pessoa tocar.
- 29 de fevereiro aparece em 28/02 nos anos comuns, com a data certa escrita ao lado.
- **Sem duplicar:** o Temporal já cria aniversários como compromisso anual ("Aniversário: …"). O Laços mostra os que existem e oferece "Trazer para o Laços": cria a pessoa com a data e tira o compromisso. Nada é trazido sozinho.

### Ideias de rolê (fase 2)

- Uma lista de "um dia a gente vai": lugar, filme, restaurante, viagem, com ou sem pessoa ligada.
- Em "Combinar um rolê", as ideias ligadas àquela pessoa aparecem primeiro. Combinar a partir de uma ideia marca a ideia como usada.

### Festas (fase 3)

Uma festa é um momento com mais três listas:

- **Convidados:** pessoas do Laços ou só um nome, com "convidei", "vai", "talvez" ou "não vai".
- **O que falta:** comprar, levar, reservar. Cada item pode virar encargo.
- **Gasto:** opcional, ligado a uma saída do Cofre. O valor mora no Cofre.

### Comunidade (construída em 24/12/2026, espera a decisão do valor)

Voluntariado, ideia de Matheus de 23/12/2026 (item AJ.4). É uma página do Laços, `/lacos/comunidade`, e não um módulo novo; abre pelo Início do Laços e pela subárea Voluntariado nos Pilares.

- **Ações prontas:** com gente, no bairro, com o que você sabe e doar, mais "Outra ação". A pessoa combina um dia ou diz "Já fiz hoje".
- **Sem registro próprio:** cada ação é um encargo comum em Água › Comunidade & Impacto Social › Voluntariado. A página só lê esses encargos: os combinados e os feitos.
- **Divisão (decidida por Matheus em 24/12/2026):** 70% Comunidade e 30% na área do que se fez, dividindo o total, sem somar. Vale só para encargos de Voluntariado com segunda área; os outros encargos continuam pagando só na principal.
- **Ações já configuradas (pedido dele):** cada ação pronta vem com área, tempo e esforço, e a pessoa pode mudar. Na ação própria, ela escolhe a área entre todas do catálogo.

| Ação | Os 30% vão para | Tempo | Esforço |
|---|---|---|---|
| Distribuir comida | Nutrição (Terra) | 2 h | Moderado |
| Visitar quem está só, Ouvir quem precisa, Ensinar algo de graça | Comunicação (Ar) | 1 h | Moderado |
| Ajudar um vizinho | Casa & Ambiente (Terra) | 1 h | Moderado |
| Plantar na praça | Natureza (Terra) | 2 h | Moderado |
| Limpar um lugar público | Natureza (Terra) | 2 h | Forte |
| Cuidar de animais de rua | Natureza (Terra) | 1 h | Moderado |
| Participar de um mutirão | Projetos Pessoais (Fogo) | 4 h | Forte |
| Oferecer seu trabalho | Profissão (Fogo) | 2 h | Moderado |
| Organizar uma ação | Liderança (Fogo) | 3 h | Moderado |
| Doar sangue | Saúde Física (Terra) | 1 h | Moderado |

- **Valor:** Matheus pediu base 20, proporcional ao tempo e equilibrado com o Ofício e os Treinos, sem exagero em ações curtas (24/12/2026). A conta: **20 na primeira hora, na proporção do tempo, e 10 em cada hora seguinte, vezes o esforço**. Sem tempo informado, conta uma hora. O tempo cronometrado (a partir de 5 minutos) vale mais que o previsto. Só para ações criadas na página; o que se põe em Voluntariado à mão paga como encargo comum. **Falta o sim dele para os números abaixo;** até lá, a página fica fora da `main`.

| Tempo e esforço | Voluntariado | Ofício |
|---|---|---|
| 30 min, Moderado | 15 | 7,5 |
| 1 h, Moderado | 30 | 15 |
| 1 h, Forte | 40 | 20 |
| 2 h, Moderado | 45 | 30 |
| 3 h, Moderado | 60 | 45 |
| 4 h, Forte | 100 | 80 |

  Para comparar, um treino de 100 repetições em 45 minutos, em Moderado, rende 45.
- **Entregar coisas** não é uma ação daqui: quem paga é a entrega de "Para doar", para não pagar duas vezes.
- **Dinheiro** não aparece entre as ações: doação nunca vale pelo valor. Objetos ficam em "Para doar", nas [Listas](ADR-028-Modulo-Listas.md).
- **Sem SQL.**

### Onde aparece

- **Página `/lacos`**, com três abas:
  - **Início:** a pessoa de hoje em Faz tempo, os próximos aniversários, os próximos rolês e "Registrar momento".
  - **Pessoas:** por círculo e por grupo, com busca.
  - **Rolês:** combinados, lembranças e, na fase 2, ideias.
- **Pilares:** abre pelas subáreas de Relacionamentos e de Família.
- **Santuário:** um cartão com o próximo aniversário ou rolê. Por padrão sem nomes ("1 aniversário esta semana"); mostrar o apelido é uma escolha.
- **Temporal:** aniversários e rolês combinados no dia.
- **Mais:** uma entrada em Água.

## Pontuação (aprovada em 17/12/2026)

**Cadastrar, registrar momento, combinar rolê e dar presente não pagam.** Se cada encontro pagasse, o app premiaria quem tem mais amigos, e uma amizade viraria fonte de pontos.

Há um caminho opcional, só com regras que já existem:

- **Ciclo "Cultivar um laço"** (fase 2): de período, 1× por semana ([ADR-009](ADR-009-Tarefas-de-Periodo.md)), base 5, sem tempo previsto, em Água (Relacionamentos › Vida social). O primeiro momento da semana que aconteceu, com qualquer pessoa, o conclui. Outros na mesma semana não somam.
- Por ser ciclo de período, fica fora da Harmonia do dia e segue os marcos e a Faísca de Fogo comuns.
- Apagar o único momento da semana desfaz a conclusão.
- Encargos criados a partir do Laços pagam como qualquer encargo.
- **Prana:** nada.

## Privacidade

São dados de **outras pessoas**, que não escolheram estar no app.

- O app não pede nome completo, telefone, endereço, documento nem rede social, e não lê a agenda de contatos.
- Nada vai para IA nem para serviço externo.
- Notificação com o app fechado depende do Web Push. Se houver, o texto é genérico, sem apelido, nota ou ocasião.
- **Apagar uma pessoa** tira-a dos grupos e dos momentos com mais gente e apaga os momentos que eram só com ela. A tela mostra quantos antes de confirmar.
- Dá para apagar tudo do módulo e exportar em JSON, só por ação da pessoa. Os dados entram na cópia de segurança.

## Ligações com outros módulos

- **Astrolábio (fase 2):** ligar a pessoa a uma já cadastrada em Relações, por escolha. Guarda só a referência; os dados de nascimento continuam lá. Apagar num lugar não apaga no outro.
- **Maré (fase 3):** nos dias com momento registrado, mostrar o humor do dia, sem afirmar causa. **Nunca por pessoa**: nada de "com Fulano você fica pior".
- **Cofre (fase 3):** o gasto da festa.

## Dados

Duas tabelas por registro ([ADR-005](ADR-005-Sincronizacao-Por-Registro.md)), como no Liceu. O nome Laços não entra nelas, para poder mudar.

| Tabela | `kind` | Campos principais em `data` |
|---|---|---|
| `bond_items` | `pessoa` | apelido, círculo, vínculo, aniversário, datas, para lembrar, presentes, ritmo, última vez informada, situação, "hoje não" até |
| | `grupo` | nome, símbolo, cor, membros, para lembrar, ritmo, situação, "hoje não" até |
| | `ideia` | título, lugar, pessoas ligadas, usada em |
| `bond_records` | `momento` | tipo, situação, dia, hora, pessoas, grupo, título, lugar, nota e, na festa, convidados e itens |

- Listas no app: `lacosItens` e `lacosMomentos`, registradas em `src/lib/sync/records.ts`.
- O ciclo e os encargos usam `sourceModule: 'modulo_lacos'`.
- **Não são guardados, são calculados:** última vez que se viram, quem está em Faz tempo, idade e próximos aniversários.
- "Hoje não" fica no registro da pessoa, para valer nos outros aparelhos.

## SQL (aplicado em 17/12/2026)

```sql
-- Módulo Laços (ADR-019): people, groups and ideas in one table; moments, which grow over time, in another. Same columns,
-- protections and functions as the other tables of the per-record sync (ADR-005): only `sync_push` and `sync_pull`
-- reach them, always for the signed-in account. Nothing existing is changed or removed.
begin;

create table progress_sync.bond_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('pessoa','grupo','ideia')),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index bond_items_by_rev on progress_sync.bond_items (user_id, rev);
alter table progress_sync.bond_items enable row level security;
revoke all on progress_sync.bond_items from public, anon, authenticated;

create table progress_sync.bond_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('momento')),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index bond_records_by_rev on progress_sync.bond_records (user_id, rev);
alter table progress_sync.bond_records enable row level security;
revoke all on progress_sync.bond_records from public, anon, authenticated;

-- Adds both tables to the list in force, whatever it holds by then, so no table another module added is dropped.
do $$
declare
  current_tables text[] := progress_sync.tables();
  new_table text;
begin
  foreach new_table in array array['bond_items','bond_records'] loop
    if not new_table = any(current_tables) then
      current_tables := current_tables || new_table;
    end if;
  end loop;
  execute format(
    'create or replace function progress_sync.tables() returns text[] language sql immutable set search_path = '''' as $f$ select %L::text[] $f$',
    current_tables);
end $$;

commit;
```

## Fases

1. **Base:** pessoas, círculos e grupos, aniversários e datas, momentos e rolês combinados com "Rolou?", Faz tempo, Temporal, cartão no Santuário, entrada no menu, trazer os aniversários do Temporal, sincronização, cópia de segurança e apagar tudo. Testes: a ordem de Faz tempo, 29 de fevereiro, pessoa guardada fora de tudo, apagar pessoa que está em grupos e em momentos com mais gente, apagar grupo sem perder pessoas, ida e volta no sync, e XP e Prana sem mudança.
2. **Cuidado:** ideias de rolê, ideias de presente, encargos ligados à pessoa, ciclo "Cultivar um laço", ligação com o Astrolábio e exportação.
3. **Festas e memória:** convidados, lista e gasto; o ano em lembranças; Maré ao lado dos momentos.

## Decisões de Matheus (17/12/2026)

1. **Nome:** Laços.
2. **Pontos:** só o ciclo semanal opcional "Cultivar um laço", como descrito em Pontuação.
3. **Faz tempo:** um destaque por dia; os outros em "Ver mais".
4. **Ritmo:** sugerido pelo círculo no cadastro.
5. **Já nos falamos:** com quem tem ritmo de ver, o convite descansa 7 dias.
6. **Santuário:** sem nomes por padrão.

**SQL:** aprovado e aplicado em 17/12/2026.

## Fora do escopo

Nota de compatibilidade, rede social ou perfil visível a outros usuários, convite enviado pelo app, importar contatos, registro de vida íntima e sugestão por IA.
