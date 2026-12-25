---
title: "ADR-008: Módulo Ofício (trabalho, jornada e turnos)"
date: "2026-12-09"
status: "Aceito — Matheus, 09/12/2026; Prana, deslocamento e área de Lazer ficam para depois (seção 'Em aberto')"
---

# ADR-008: Módulo Ofício (trabalho, jornada e turnos)

## Contexto

Matheus quer um módulo de profissão. O motivo principal é ver quanto do dia a pessoa passa trabalhando. A jornada aparece nos Ciclos com o intervalo de horário e o descanso, e as horas trabalhadas rendem uma pontuação elemental à altura do tempo dedicado ("são muitas horas do dia; isso soma muito numa vida").

A área já existe: **Profissão** (`area-profissao`, Fogo), ao lado de Carreira e Empreendedorismo.

O módulo precisa servir a qualquer forma de trabalho:
- empregado com horário fixo;
- escala e plantão;
- autônomo, informal e empresário;
- mais de um trabalho ao mesmo tempo.

Também precisa cobrir as datas em que a semana normal não vale: feriados, dias parciais, férias e afastamentos.

O capítulo [07-Principios-de-UX-e-Fluxos](../02-Platform-Architecture/07-Principios-de-UX-e-Fluxos.md) vale aqui: registro voluntário, o dono do dado é o usuário, nada inferido por gamificação.

**XP e pontuação só mudam com aprovação de Matheus.** As regras abaixo foram discutidas e aprovadas por ele em 09/12/2026.

## Decisões de Matheus (09/12/2026)

1. **Nome: Ofício**, provisório (como "Biblioteca" na Leitura).

2. **Áreas.** A área primária é **sempre Fogo › Profissão**. A **natureza do trabalho** define só a secundária e a terciária, pela divisão que já existe (capítulo 02, seção 3; fase 0 do ADR-006): 1 natureza = 70/30, 2 naturezas = 60/25/15. A natureza **divide** o total; não soma pontos.

   | Natureza | Elemento | Área sugerida | Exemplos |
   |---|---|---|---|
   | Mental / analítica | Ar | Pesquisa, Tecnologia, Planejamento, Comunicação | Programador, contador, advogado, professor |
   | Física | Terra | Saúde Física, Casa & Ambiente, Logística | Pedreiro, entregador, faxineira, agricultor |
   | Cuidado / relacional | Água | Comunidade, Relacionamentos, Emoções | Enfermeiro, psicólogo, cuidador, atendente |
   | Ação / liderança / criação | Fogo | Liderança, Empreendedorismo, Arte | Vendedor, gestor, empresário, artista |

   Com natureza Fogo, a secundária é outra área de Fogo e o total fica todo em Fogo.

3. **Pontuação por hora, linear e sem teto:**

   ```text
   pontos do dia = (minutos trabalhados ÷ 60) × 10 × multiplicador_de_esforço(esforço do ofício)
   ```

   - Multiplicadores de esforço do capítulo 02, seção 2.1: 1 = ×1,0; 2 = ×1,2; 3 = ×1,5; 4 = ×2,0; 5 = ×2,8.
   - **Não usa** a régua de tempo dos Ciclos, o bônus de presença nem o teto por esforço (seção 2.4). A régua dos Ciclos premia sessões curtas e para de crescer depois de 90 min, e o teto cortaria a jornada. Essa é a exceção que o Ofício abre no motor, aprovada por Matheus.
   - Conta por minuto (7h40 = 7,67 h).
   - **Hora extra vale na mesma proporção.**

   | Esforço do ofício | Por hora | 4 h | 8 h | 12 h |
   |---|---|---|---|---|
   | 1 | 10 | 40 | 80 | 120 |
   | 2 (leve) | 12 | 48 | 96 | 144 |
   | 3 (médio) | 15 | 60 | **120** | 180 |
   | 4 (pesado) | 20 | 80 | 160 | 240 |
   | 5 (muito pesado) | 28 | 112 | 224 | 336 |

   Referência de Matheus: um treino de peito de menos de 1 h rende 40–50 pontos. Uma hora de trabalho vale menos que uma hora de treino (esforço contínuo × intensidade concentrada), mas o dia de trabalho vale mais que qualquer atividade isolada.

4. **Esforço do ofício.** O catálogo sugere, a pessoa pode mudar, e a mudança vale **só dali para frente** (fica na versão da jornada). O esforço é a alavanca principal do valor; não se escolhe a cada dia.

5. **Turno não é unidade de pontuação; é organização.**
   - Sem duração mínima e sem limite de turnos. Dividir o dia em turnos não muda o total.
   - O tempo de um turno vai da entrada à saída. Pausas curtas dentro do turno não descontam ("um turno inteiro, não importa quantas vezes descansei").
   - O almoço é o intervalo entre dois turnos e fica fora naturalmente.
   - **Turno que passa da meia-noite conta no dia em que começou.**
   - Trava física: turnos do mesmo ofício não se sobrepõem, e a soma de um dia não passa de 24 h. Ofícios diferentes com horários sobrepostos geram um aviso, mas são permitidos.

6. **Prana: não calcula por enquanto.** As conclusões do Ofício gravam delta de Prana zero. Fica para depois.

7. **Pontos só a partir do cadastro.** A data de entrada na empresa é só para exibir (tempo de casa) e nunca paga retroativo, como a Ressonância ("só a partir da entrada da regra").

8. **Autoavaliação do dia sem efeito nos pontos.** Ao fechar o dia, dois toques e uma nota opcional:
   - **foco:** "enrolei bastante" ↔ "rendi muito";
   - **desgaste:** "leve" ↔ "exausto".

   A tela diz que isso não muda a pontuação. Serve para padrões.

9. **Exceção nunca conta como falha.** Em dia de feriado, folga, férias ou afastamento, o ciclo não aparece pendente e não quebra nada. Também não pontua, porque não houve trabalho.

10. **Confraternização da empresa (ajustado em 09/12/2026, por Matheus):** em vez do aniversário de empresa, a pessoa informa no cadastro o dia da confra e o app lembra até a data. Uma festa, se houver, é registrada como ciclo ou tarefa comum, numa área de Água (Relacionamentos ou Comunidade), sem regra especial. Falta uma área de Lazer no app; isso fica para outra conversa.

11. **Deslocamento fica para depois, sem ser esquecido.** Na tela do ofício há um cartão **"Deslocamento: em breve"** desativado, e um item em `PENDENCIAS.md`. Quando entrar, pontua em Terra › Logística › Transporte. A modalidade (presencial, remoto, híbrido e os dias presenciais) já é pedida no cadastro por causa dele.

12. **Faísca de Fogo paga normal** (+10% da conclusão do dia, em Fogo, como toda conclusão; capítulo 02, seção 8.1). Ir e fazer o trabalho é a ação que a Faísca reconhece. Sem exceção ao gatilho universal.

13. **Fora da Harmonia do dia**, pela mesma regra B da Hidratação (capítulo 02, seção 9.3). O ciclo do Ofício fica no fechamento do dia, mas:
    - não ter trabalhado **nunca impede** o dia Impecável;
    - um dia em que só o Ofício estava previsto **não é** Impecável.

    A Harmonia premia a rotina escolhida; o trabalho é obrigação, e faltar doente sem ter cadastrado o afastamento não pode tirar o Impecável. **Marcos por ciclo** (semana +20, mês +80) seguem as regras comuns, como na Hidratação. Exceções já tiram os dias de folga da conta.

14. **O Ofício entra no equilíbrio elemental normalmente.** Fogo é iniciativa e ação, e para a maioria das pessoas o trabalho é a principal fonte disso. Não há chave para escondê-lo. A parte que veio do Ofício aparece **listrada** dentro de cada elemento:
    - no Placar dos Ciclos e na balança dos Pilares;
    - em Fogo, e também em Ar, Terra ou Água quando vierem da natureza;
    - exemplo: "Fogo 62% · 48% do Ofício".

    Isso muda só o que é mostrado, nunca os pontos.

15. **Mostrar de onde veio cada ponto (fase 0, para o app inteiro).** Hoje a Faísca, a Harmonia, os marcos, a Clareza, as Ressonâncias de Terra e Água, os bônus de jornada/obra e o treino nativo entram no total do elemento sem área (`areaId` nulo no livro-razão). Por isso o total do elemento não fecha com a soma das áreas na página do elemento. A página do elemento passa a mostrar, depois das áreas, um bloco **"Fora das áreas"** com cada origem e o seu valor. Exemplos: "Faísca da Ação", "Harmonia do dia", "Marcos", "Treino". A soma das áreas mais esse bloco tem de dar o total do elemento. Quando o Ofício existir, a Faísca diz também quanto veio dele.

## Desenho

### Três camadas

1. **Jornada padrão:** a semana normal (ou a escala) com os turnos.
2. **Exceções:** um calendário que, nas datas dele, vale por cima da jornada.
3. **Registro:** o que a pessoa de fato trabalhou, pelo ponto ou marcando o ciclo.

### Cadastro do ofício

- **Vínculo:** CLT, servidor, estágio, PJ, conta própria, informal, dono de empresa, voluntário.
- **Profissão:** do catálogo ou em texto livre. **Cargo** opcional.
- **Empresa:** nome (opcional; para conta própria pode ser o nome fantasia ou ficar vazio) e ramo ou setor.
- **Modalidade:** presencial, remoto ou híbrido (com os dias presenciais).
- **Natureza** (1 ou 2) e **esforço**, sugeridos pelo catálogo.
- **Data de entrada:** só exibição.
- **Cidade:** para feriados (fase 2).
- **Encerramento:** "saí dessa empresa" com data. O ciclo para e o histórico fica.
- **Estado "sem ofício no momento"** (desempregado, aposentado, entre trabalhos): neutro, não cobra nada.
- Vários ofícios ao mesmo tempo: cada um é um ofício, com o seu ciclo.

### Catálogo de profissões

Cerca de 50 profissões comuns, com busca e texto livre sempre permitido (a CBO tem uns 2.600 itens, demais para a tela). Cada profissão guarda só:
- natureza sugerida;
- esforço sugerido;
- regime mais comum (enfermeiro → escala, por exemplo).

Nada de regra própria de pontos por profissão; os campos do dia por família (24/12/2026) estão adiante. O vínculo também sugere o regime: empresário sugere o flexível e Empreendedorismo como área secundária.

### Regimes de jornada

O modelo aceita todos, sem limite de turnos. Um turno pode ter 24 h (24x48).

| Regime | Como se descreve | Exemplos |
|---|---|---|
| **Semanal fixo** | Cada dia da semana com 0..N turnos (início e fim) | 5x2, 6x1, meio período |
| **Escala** | Sequência de dias que se repete a partir de uma data (trabalho/folga e os turnos de cada dia) | 12x36, 24x48, 24x72, 14x14 embarcado |
| **Revezamento** | Várias semanas-tipo que se alternam | Indústria em 3 turnos |
| **Flexível** | Meta de horas por semana; blocos registrados quando acontecem | Autônomo, freelancer, informal, empresário, intermitente |

Manhã, tarde, noite e madrugada são só atalhos para preencher os horários. A escala pode aproveitar o mesmo cálculo do `HabitRotation`.

**A jornada tem versões.** Cada versão tem um "vale a partir de" (troca de horário, promoção, novo contrato). Uma versão nova não reescreve o passado; o registro de cada execução não muda, como em todo o motor.

### Exceções

| Tipo | Efeito no dia |
|---|---|
| **Dia parcial** (Natal só de manhã) | Troca os turnos daquele dia |
| **Feriado** | Folga por padrão; a pessoa confirma se trabalha (comércio e saúde costumam trabalhar) |
| **Feriado local / ponto facultativo / ponte** | Cadastro manual (e pela cidade, na fase 2) |
| **Folga avulsa** (banco de horas, troca) | Dia sem turnos |
| **Férias** (período) | Sem turnos no período |
| **Afastamento** (período) | Sem turnos no período |
| **Turno extra** (plantão extra, sábado trabalhado) | Acrescenta um turno |

- **Categorias de afastamento:** saúde, cirurgia, maternidade, paternidade, luto, casamento, acidente, outro.
- **Só a categoria é guardada.** Nunca diagnóstico nem CID. A categoria não vai para nenhuma IA e só entra numa exportação se a pessoa marcar.

### Feriados

- **Nacionais:** calculados no app, sem rede. Os móveis saem da data da Páscoa: Carnaval, Sexta-feira Santa, Corpus Christi.
- **Estaduais e municipais (fase 2):** a cidade é escolhida pela lista de municípios do IBGE (código de 7 dígitos). A base vem de uma fonte aberta (candidatas: o repositório `feriados-brasil` e a Feriados API, ambos pelo código IBGE; conferir licença e atualização antes). Ela é **importada uma vez por ano** por um script e servida pelo próprio app, em arquivos por estado. O app **não consulta serviço de terceiros com a cidade da pessoa**; funciona sem internet e não depende de outro serviço estar no ar.
- Feriado sempre pode ser corrigido à mão.

### Registro (o ponto)

- Na tela do ofício e no cartão dos Ciclos: **Entrar · Pausa · Voltar · Sair**. Usa o cronômetro que já existe.
- Pausa curta (Pausa/Voltar) não desconta. Sair e entrar de novo abre um turno novo; o intervalo entre eles fica fora.
- **Sem bater ponto**, marcar o ciclo credita a jornada prevista daquele dia (jornada + exceções), pela regra dos Ciclos de 07/12/2026: marcar significa que o previsto foi cumprido.
- **Esqueceu de bater o ponto:** segue a regra que os Ciclos já usam para marcar dias passados, sem regra própria.
- **O ponto não vigia atraso (decisão de Matheus, 10/12/2026):** entrar até 15 minutos depois do previsto conta o previsto (antes do horário conta o toque); sair até 15 minutos antes ou depois do fim previsto conta o fim. Passando disso, o app pergunta quando foi (previsto, agora ou outro horário) antes de registrar. No regime flexível e em dia sem turno, conta o toque.
- **Turno esquecido (decisão de Matheus, 16/12/2026):** passadas 2 h do fim previsto (ou 16 h de turno, sem previsto), o relógio para e o app pergunta quando a pessoa saiu: o previsto, outro dia e hora, "ainda estou trabalhando" (vale mais 2 h, até 24 h de turno) ou descartar. Nada é creditado sem resposta.
- Corrigir o ponto de um dia já concluído = desfazer a conclusão e concluir de novo com o tempo corrigido. Sem lançamento de estorno, como no resto do motor.

### Como entra no motor

- Um ciclo por ofício, `sourceModule: 'modulo_oficio'` e `sourceRefId` com o id do ofício, como Leitura e Botica.
- Ele aparece nos dias com turno, conforme jornada + exceções, e mostra a janela ("09:00–12:00 · 13:00–18:00").
- **Uma conclusão por dia**, com a soma dos minutos dos turnos daquele dia. O valor é o da decisão 3, calculado pelo módulo e enviado como valor da execução, com a marca de que não passa por régua de tempo, presença nem teto.
- A conclusão guarda os minutos e a versão da jornada usados, e a parcela por área e elemento (fase 0 do ADR-006).
- O cálculo fica numa função própria (por exemplo `lib/oficio/pontos.ts`), fora de `calculateTaskScore`. A régua dos Ciclos e a do Treino não mudam.
- Ao publicar, o capítulo 02 ganha a linha do Ofício na seção 1.1 e a exceção ao teto na seção 2.4.

### O que mostrar

- Horas por dia e por semana, comparadas ao contratado ou à meta.
- **Banco de horas** (saldo semanal contra a jornada).
- Que parte do dia acordado vai para o trabalho.
- Horas extras.
- Aviso gentil, nunca bloqueio: "mais de 6 h sem pausa registrada".
- Tempo de casa.
- Padrões da autoavaliação (foco e desgaste por dia da semana e por duração da jornada).
- Mais adiante: cruzamentos com a Maré (humor nos dias de jornada longa) e com o sono.

### Santuário

Cartão `oficio` no painel:
- 1×1: horas de hoje, ou "Entrar";
- 2×1: a semana com o banco de horas.

## Dados

Três tabelas por registro no esquema `progress_sync`, como `books` e `mood_entries` (ADR-005), registradas em `src/lib/sync/records.ts`.

| Tabela | Um registro é | Campos principais em `data` |
|---|---|---|
| `work_jobs` | Um ofício | Vínculo, profissão (id do catálogo ou texto), cargo, empresa, ramo, modalidade, dias presenciais, naturezas, cidade (código IBGE), data de entrada, data do cadastro, encerramento, **versões da jornada** (`valeDesde`, regime, turnos por dia ou escala, meta semanal, esforço) |
| `work_exceptions` | Uma exceção | Ofício, tipo, de, até, turnos do dia (parcial e extra), categoria do afastamento, nota |
| `work_shifts` | Um turno registrado | Ofício, dia de referência (o do início), entrada, saída, pausas, origem (ponto ou previsto) |

As versões da jornada ficam dentro do ofício porque mudam raramente. Exceções e turnos crescem com o tempo e por isso têm tabela própria.

**SQL proposto** (a migração só é aplicada depois do "sim" de Matheus; regra da raiz):

```sql
-- Módulo Ofício (ADR-008): the person's jobs, exceptions and recorded shifts, one row each, in their own tables
-- of the per-record sync (ADR-005). Same columns, protections and functions as the other tables (see `books`):
-- only `sync_push` and `sync_pull` reach them, always for the signed-in account. Nothing existing is changed or removed.
-- Leave categories are stored as a category only, never a diagnosis.
begin;

create table progress_sync.work_jobs (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text check (kind is null),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index work_jobs_by_rev on progress_sync.work_jobs (user_id, rev);
alter table progress_sync.work_jobs enable row level security;
revoke all on progress_sync.work_jobs from public, anon, authenticated;

create table progress_sync.work_exceptions (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text check (kind is null),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index work_exceptions_by_rev on progress_sync.work_exceptions (user_id, rev);
alter table progress_sync.work_exceptions enable row level security;
revoke all on progress_sync.work_exceptions from public, anon, authenticated;

create table progress_sync.work_shifts (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text check (kind is null),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index work_shifts_by_rev on progress_sync.work_shifts (user_id, rev);
alter table progress_sync.work_shifts enable row level security;
revoke all on progress_sync.work_shifts from public, anon, authenticated;

create or replace function progress_sync.tables() returns text[] language sql immutable set search_path = '' as $$
  select array['profile','actions','goals','goal_items','sequences','sequence_items','events','drafts',
    'custom_areas','workout_exercises','workout_templates','workout_sessions','body_measurements','workout_ratings','books','mood_entries',
    'work_jobs','work_exceptions','work_shifts']
$$;

commit;
```

Antes de aplicar, conferir que a lista de `tables()` ainda é a da última migração (`20261209120000_sync_mare.sql`).

A base de feriados estaduais e municipais (fase 2) **não** vai para essas tabelas: é dado público, servido em arquivos pelo app.

## Fases

0. **Origem dos pontos (app inteiro, antes do módulo):** bloco "Fora das áreas" na página do elemento (decisão 15). A conta sai do livro-razão (`src/lib/domain/ledger.ts`): eventos sem `areaId`, agrupados por `source`. É coberto por teste: áreas + bloco = total do elemento.
1. **Base:**
   - cadastro do ofício com regime semanal fixo, naturezas e esforço;
   - catálogo inicial;
   - exceções manuais;
   - feriados nacionais calculados;
   - ponto (Entrar, Pausa, Voltar, Sair);
   - ciclo `modulo_oficio` com a janela de horário e a pontuação por hora;
   - autoavaliação do dia;
   - rota própria;
   - fora da Harmonia (regra B) e Faísca normal;
   - parte do Ofício listrada no Placar e na balança;
   - cartão "Deslocamento: em breve" desativado;
   - as três tabelas;
   - testes da conta (por minuto, por esforço, virada da meia-noite, exceções).
2. **Regimes e relatório:**
   - escala e revezamento;
   - regime flexível com meta semanal;
   - versões da jornada;
   - vários ofícios;
   - banco de horas e relatório;
   - feriados estaduais e municipais pela cidade;
   - cartão no Santuário.
3. **Cruzamentos e extras:**
   - padrões da autoavaliação;
   - cruzamentos com a Maré e o sono;
   - aniversário de empresa;
   - exportar.
4. **Deslocamento** (pendência própria, com regra de pontos a decidir).

## A tela por profissão (24/12/2026)

Pedido de Matheus: a tela dizer mais sobre cada profissão, com campos próprios. Aprovado começar por Saúde, Educação e Tecnologia, mais os campos que a pessoa cria. **Sem ponto novo e sem migração.**

- **A página.** O relógio do turno fica sempre no alto. Embaixo, três abas: **Hoje** (anotações do trabalho e como foi o dia), **Semana** (horas, o mês da profissão, banco de horas e padrões) e **Ajustes** (ofício, jornada, campos, exceções, encerrar).
- **Famílias**, e não uma tela por profissão, em `src/lib/oficio/campos.ts`. A profissão do catálogo já traz a família; a pessoa pode trocar.

| Família | Campos do dia | O mês mostra |
|---|---|---|
| Saúde em plantão | Tipo de plantão, setor, atendimentos, troca | Plantões, quantos à noite, maior sequência de noites, próximo plantão |
| Consultas e visitas | Atendimentos, faltaram, prontuários | Parte de quem faltou, tempo de registros |
| Educação | Aulas dadas, turmas, planejamento, correções | Tempo fora da sala e quanto dá por aula |
| Tecnologia e escritório | Projeto, tempo em foco, reuniões | Que parte dos dias anotados foi foco e reunião |
| Transporte e entregas | Corridas ou entregas, quilômetros, tempo parado | Corridas e quilômetros por hora de turno, dia mais cheio |
| Vendas e atendimento | Atendimentos, vendas fechadas, retornos combinados | De quantos atendimentos sai uma venda, dia mais cheio |
| Beleza e bem-estar | Clientes atendidos, faltaram, serviço que mais saiu | Parte de quem faltou, dia mais cheio |
| Obra e manutenção | Obra ou serviço, etapa, serviços feitos | Tempo de turno em cada obra |
| Cozinha e salão | Turno, movimento da casa, função do dia | Casa cheia, dia mais cheio, noites seguidas |
| Criação e comunicação | Projeto, peças entregues, tempo refazendo | Tempo em cada projeto, que parte foi refazer |
| Segurança e portaria | Tipo de plantão, posto, ocorrências, troca | O mesmo da saúde em plantão, com as ocorrências só em número |
| Campo | Cultura ou criação, tarefa do dia, colheita | Tempo de turno em cada cultura |
| Limpeza e casa | Locais atendidos, tipo de serviço, tempo entre um e outro | Tempo de turno em cada local; para babá, crianças por dia |
| Produção e estoque | Peças ou volumes, setor, tempo parado | Peças por hora de turno, que parte ficou parada |
| Viagem e turismo | Voos ou passeios, cidade, dormi fora de casa | Noites fora de casa, cidades |

- **Campos da pessoa:** até 12 por ofício, de quantidade, tempo, escolha, texto curto ou sim/não. Os da família se desligam. Tirar ou desligar esconde o campo e não apaga o que foi anotado.
- **Onde mora.** As anotações ficam no turno do dia (`work_shifts`, campo `detalhes`), num turno só, para o dia não contar em dobro. Por isso só se anota depois de entrar no turno ou concluir o dia, e até 7 dias atrás. O turno do ponto leva as anotações do previsto. Desmarcar um dia que só tinha o previsto apaga as anotações junto com ele. A escolha dos campos fica no ofício (`work_jobs`, campo `campos`).
- **Privacidade.** Em saúde e atendimento, só quantidades, nunca o nome de quem foi atendido; a tela avisa. A exportação só leva as anotações se a pessoa marcar.
- **Dia mais cheio:** o dia da semana com a maior média. Só entra dia da semana com duas anotações no mês, e é preciso ter dois deles para comparar; empate não mostra nada. As contas por hora usam só os dias anotados. Zero não fica guardado; por isso, dia anotado sem venda, refação ou ocorrência conta como zero nas contas delas.
- **Nome do campo pela profissão:** na família Tecnologia e escritório, "Projeto" vira "Processo" para advocacia e magistratura e "Pesquisa" para quem pesquisa. O campo guardado é o mesmo.
- **Sem família, de propósito:** quem é dono (tem o Negócio próprio), freelancer, líder religioso e atleta. Usam os campos que a pessoa cria.
- **Profissões novas no catálogo (aprovadas por Matheus em 24/12/2026, com o esforço sugerido):** 2 para tarólogo ou astrólogo, bibliotecário, maquiador e DJ; 3 para ator, dançarino, tatuador, terapeuta holístico, instrutor de yoga, líder religioso, taxista, chaveiro, biólogo, químico, perito e banho e tosa; 4 para carteiro, feirante, motorista de ônibus, doula, delegado ou escrivão e atleta. O esforço continua sugestão: a pessoa troca no cadastro.

## Em aberto (decisão de Matheus)

Faísca, Harmonia e equilíbrio foram decididos em 09/12/2026 (decisões 12 a 15). Ficam para depois:

- **Prana:** como o trabalho desconta, quando o Prana voltar a ser tratado (decisão 6).
- **Deslocamento:** regra de pontos quando entrar.
- **Área de Lazer:** se o app ganha uma área de lazer ou diversão (decisão 10).

## Consequências

- O Ofício é o primeiro módulo a pontuar fora da régua de tempo e do teto por esforço. A exceção vale só para ele e fica escrita no capítulo 02 ao publicar.
- Com 8 h por dia, o trabalho passa a ser a maior fonte diária de pontos de quem o registra, e o Fogo tende a liderar o equilíbrio. Isso é aceito (decisão 14). A natureza tira de 30% a 40% do total para fora do Fogo, e as listras mostram quanto de cada elemento veio do trabalho.
- O ciclo do Ofício é o segundo fora da Harmonia, depois da Hidratação. O capítulo 02, seção 9.3, passa a listar os dois ao publicar.
- A fase 0 corrige para todos uma diferença que já existia: o total do elemento passa a fechar com o que a página mostra.
- A natureza usa a divisão por áreas da fase 0 do ADR-006; nada novo no motor para isso.
