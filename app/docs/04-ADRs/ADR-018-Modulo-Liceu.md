---
title: "ADR-018: Módulo Liceu (cursos e estudos)"
date: "2026-12-16"
status: "Aceito — Matheus, 16/12/2026: desenho, pontos, dados, SQL e as sugestões das perguntas"
---

# ADR-018: Módulo Liceu (cursos e estudos)

## Contexto

Matheus quer acompanhar cursos, escola, faculdade e pós: **Curso → Período → Disciplina → aulas, avaliações, tarefas, conteúdos e anotações**. Celular primeiro, vários cursos ao mesmo tempo, sem IA (funcionalidade futura no app inteiro).

**XP e pontuação só mudam com aprovação de Matheus.**

## Desenho do módulo

- Página própria `/liceu`; cada curso em `/liceu/:cursoId`.
- Grandes Obras mostra um cartão com os cursos e o progresso, que abre a página do curso. Não se cria Grande Obra duplicada.
- Provas, trabalhos e tarefas de casa são **encargos** ligados à disciplina. A data mora no encargo.
- Nível sem uso não aparece: curso curto guarda uma disciplina única, escondida na tela.

| Tipo | Divisão | Próprio dele | Subárea de Estudos |
|---|---|---|---|
| Escola | Ano, com bimestres ou trimestres | Média por etapa | Escola (nova) |
| Técnico | Módulos ou semestres | Estágio | Técnico (nova) |
| Graduação e tecnólogo | Semestres ou anos | Créditos, optativas, horas complementares, TCC | Faculdade |
| Especialização e MBA | Módulos | Trabalho final | Pós-graduação |
| Mestrado e doutorado | Créditos e marcos | Orientador, qualificação, defesa, artigos | Pós-graduação |
| Curso livre | Aulas ou % | Certificado | Cursos |
| Vídeo ou online gravado | Módulos e aulas, sem horário | "Próxima aula" e progresso | Cursos |
| Escola de idiomas | Níveis | Ligação opcional com Idiomas | Cursos |
| Preparatório (ENEM, concurso) | Conteúdos do edital | Data da prova, simulados | Cursos |

- O tipo sugere o formato; tudo é editável. Modalidade: presencial, online ao vivo, gravado ou híbrido. Aula ao vivo entra na grade como a presencial.
- **Situação do curso:** pretendo, cursando, trancado, concluído, interrompido. Trocar de curso e aproveitar disciplinas é permitido.
- **Estender** só muda a previsão de término: sem punição nem aviso de atraso.
- **Reprovar** (por nota ou falta): a tentativa fica; refazer em outro período cria uma disciplina nova ligada à anterior. Histórico e pontos ficam.
- O cursado antes do cadastro entra como resumo e não paga.
- **Aulas nos Ciclos:** a grade é cadastrada uma vez; um cartão só, "Aulas de hoje", em ordem de horário. Cada aula: **fui**, **faltei** ou **não teve** (cancelada não é falta). Conteúdo do dia opcional. Recesso, férias e feriado tiram as aulas do dia (feriados do Ofício). As aulas aparecem no Temporal.

## Pontos (aprovados por Matheus, 16/12/2026)

1. **Aula assistida:** minutos ÷ 60 × 10 × multiplicador de esforço. Linear, sem régua de tempo, presença nem teto. Só a marcada "fui". Função própria (`src/lib/liceu/pontos.ts`); `calculateTaskScore` não muda.
2. **Sessão de estudo:** base 5 e a régua de tempo dos Ciclos, como Idiomas. Um ciclo só; a sessão do dia guarda os minutos de cada disciplina. Videoaula gravada é sessão de estudo: paga o tempo, não o número de vídeos.
3. **Divisão por disciplina:** 70% Ar › Estudos e 30% a área do tema. Divide, não soma. Tema de Ar fica todo em Estudos. O app sugere e a pessoa troca. Exemplo: 2 h de aula de Anatomia e 2 h de Estatística, esforço 1 = 40 pontos, 34 em Ar e 6 em Terra.
4. **Provas e tarefas** pagam como qualquer encargo.
5. **Não pagam:** nota, conteúdo marcado como "domino", certificado e diploma.
6. **Concluir o curso:** só os 10% da Fundação da Terra sobre o que foi feito no app dentro dele, uma vez, sem o bônus automático das Grandes Obras. Curso cadastrado já concluído não paga.
7. **Dia Impecável:** as aulas ficam fora (regra do Ofício). A sessão de estudo entra, como Idiomas.
8. **Prana:** nada por enquanto.
9. **Disciplina ligada a uma arte do Ateliê** ([ADR-022](ADR-022-Modulo-Atelie.md), aprovada por Matheus em 18/12/2026): a divisão **inverte**, 70% Fogo › Arte (na subárea da arte) e 30% Ar › Estudos, para a aula marcada "fui" e para os encargos da disciplina. A aula e o encargo guardam a subárea da arte no momento (`arteSub`), então trocar ou tirar a arte depois não reescreve o que já foi pago. **A sessão de estudo ou prática dessa disciplina paga no Ateliê**, uma vez só: o Liceu a recusa (como faz com Idiomas). Uma disciplina liga a Idiomas ou a uma arte, nunca às duas. A regra 3 do estudo segue valendo para as disciplinas sem arte.

## Como entra no motor

- **Dois ciclos**, `sourceModule: 'modulo_liceu'`, para todos os cursos juntos: `sourceRefId: 'aulas'` e `'estudo'`. O ciclo de estudo nasce quando a pessoa escolhe dias e minutos (como Idiomas); o de aulas, quando há grade.
- **Uma conclusão por dia em cada um**, calculada a partir dos registros do dia. Marcar, desmarcar ou corrigir refaz a conclusão (como o `acertarDia` do Ofício).
- **A conclusão guarda o detalhe** (`liceu.partes`: curso, disciplina, minutos, pontos) para o histórico e para os 10% de cada curso.
- **Aulas:** cada aula vale pela própria conta; a área e o esforço são os da disciplina no momento da marcação, e não se recalculam depois.
- **Sessão:** o total do dia sai da régua dos Ciclos sobre a soma dos minutos (uma vez só, não uma régua por disciplina) e se reparte na proporção dos minutos. Marcar o ciclo sem dizer a disciplina põe tudo em Estudos.
- **Harmonia:** só o ciclo `aulas` fica fora. O filtro é por `sourceRefId`, porque os dois têm o mesmo `sourceModule`.

### Mais de três áreas numa conclusão

`recordedShares` (`src/lib/cycles/area-split.ts`) aceita de 2 a 3 parcelas. Um dia do Liceu pode ter mais (várias subáreas de Estudos e vários temas). Proposta:

- o limite passa a depender da regra da conclusão: `xpRuleset: 'liceu-v1'` aceita de **1 a 40** parcelas; as demais continuam de 2 a 3. A soma ainda tem de dar o total;
- uma parcela só é aceita porque o dia pode cair numa subárea diferente da do ciclo;
- conclusões antigas não mudam e não são recalculadas;
- **efeito em aparelho desatualizado:** ele trataria uma conclusão com mais de três parcelas como divisão incompatível. Os dois aparelhos precisam atualizar antes de usar o Liceu.

### Dois aparelhos

O banco aceita uma conclusão por ciclo por dia e descarta a segunda. Para não perder aula marcada no outro aparelho:

- cada marcação é uma linha própria, com id fixo (`aula:<horário>:<dia>`), e a junção é por linha;
- a conclusão do dia tem id fixo (`<ciclo>:<dia>`) e, **depois de sincronizar, é refeita a partir da união dos registros**.

## Dados

Duas tabelas por registro (ADR-005), como `finance_items` e `finance_entries`.

| Tabela | `kind` | `parent_id` | Campos principais em `data` |
|---|---|---|---|
| `study_items` | `curso` | — | nome, tipo, instituição, modalidade, situação, início, previsão de término, esforço, cidade (IBGE), resumo anterior, data do cadastro, `resonanceClaimedAt` |
| | `periodo` | curso | nome, ordem, início, fim |
| | `disciplina` | período ou curso | nome, curso, área do tema, esforço (se diferente), situação, tentativa de, aproveitada de, idioma ligado, arte ligada, oculta |
| | `horario` | disciplina | dia da semana, início, fim, sala, vale de, vale até |
| | `recesso` | curso | de, até, nome |
| | `licao` | disciplina | título, ordem, assistida em (vídeo; não paga) |
| | `conteudo`, `anotacao` | disciplina | fase 3 |
| `study_records` | `aula` | disciplina | dia, horário, marcação (fui, faltei, não teve), minutos, conteúdo do dia |
| | `estudo` | disciplina | dia, minutos |

- Encargo de prova, trabalho ou tarefa: o próprio registro em `actions`, com `sourceModule: 'modulo_liceu'`, `sourceRefId` = disciplina e o tipo. Sem tabela nova.
- Subáreas novas em Estudos (Escola e Técnico): só código.
- Listas no app: `liceuItens` e `liceuRegistros`, registradas em `src/lib/sync/records.ts`.

## SQL (aprovado em 16/12/2026; `20261216220000_sync_liceu.sql`)

```sql
-- Módulo Liceu (ADR-018): courses, periods, subjects, timetable and breaks in one table; recorded classes and study
-- minutes, which grow over time, in another. Same columns, protections and functions as the other tables of the
-- per-record sync (ADR-005): only `sync_push` and `sync_pull` reach them, always for the signed-in account.
-- Nothing existing is changed or removed.
begin;

create table progress_sync.study_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('curso','periodo','disciplina','horario','recesso','licao','conteudo','anotacao')),
  parent_id text check (char_length(parent_id) <= 200),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index study_items_by_rev on progress_sync.study_items (user_id, rev);
alter table progress_sync.study_items enable row level security;
revoke all on progress_sync.study_items from public, anon, authenticated;

create table progress_sync.study_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('aula','estudo')),
  parent_id text check (char_length(parent_id) <= 200),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index study_records_by_rev on progress_sync.study_records (user_id, rev);
alter table progress_sync.study_records enable row level security;
revoke all on progress_sync.study_records from public, anon, authenticated;

-- Adds both tables to the list in force, whatever it holds by then, so no table another module added is dropped.
do $$
declare
  current_tables text[] := progress_sync.tables();
  new_table text;
begin
  foreach new_table in array array['study_items','study_records'] loop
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

1. **Base:** cursos, períodos, disciplinas (com colar lista, uma por linha), grade, recesso simples, feriados, "Aulas de hoje", aulas no Temporal, provas e tarefas como encargos, sessão de estudo, concluir curso, cartões em Grandes Obras e no Santuário, sincronização e testes.
2. **Notas, faltas e calendário:** pesos, média mínima, recuperação, "quanto preciso tirar", faltas que restam (limite editável), calendário acadêmico completo, reprovação e histórico.
3. **Conteúdos e anotações:** não vi, estudando, domino, revisar; anotações por disciplina e aula; revisão espaçada (a de Idiomas).
4. **Formação:** TCC, marcos da pós, horas complementares, certificados e diplomas, fotos em espaço privado, exportação; ligações com Biblioteca, Cofre e Ofício.

## Fase 2: notas, faltas e calendário

Acompanhamento, sem ponto e **sem migração**: tudo cabe nas linhas que já existem. Recuperação é um encargo, e paga como qualquer prova.

- **Nota, peso e etapa** ficam no encargo (`liceu.nota`, `peso`, `etapa`). Prova e trabalho valem 1 sem peso dito; tarefa de casa só entra na média com peso. Na Escola, com etapas, a média é a das médias de cada etapa.
- **Regras no curso**, editáveis, com estes padrões: nota máxima 10, média 7, recuperação que faz média com a nota e passa com 5 (ou que substitui a média, se maior), frequência mínima de 75%. A disciplina pode trocar a média.
- **Faltas** contam em aulas marcadas "faltei", mais as de antes do cadastro. O limite é o que a pessoa disser ou, sem isso, o que a frequência permite sobre as aulas previstas entre o começo e o fim do período (ou do curso), sem recesso, férias, feriado nem "não teve".
- **Calendário:** datas do período (fora delas não há aula), recesso, férias, ponto facultativo e eventos (que mantêm a aula), junto com as datas dos encargos.
- **Reprovação:** a disciplina fica "reprovada", com o motivo se a pessoa quiser; refazer cria outra ligada a ela (`tentativaDe`). O histórico mostra média, faltas e situação.
- A situação "aprovada" ou "reprovada" nunca muda sozinha: a tela mostra a conta e a pessoa decide.

## Fase 3: conteúdos e anotações

Sem ponto e **sem migração**: usa os tipos `conteudo` e `anotacao` de `study_items`, já previstos.

- **Conteúdo** (título por disciplina, sem repetir): não vi, estudando, domino ou revisar.
- **Revisão espaçada**, com os intervalos de Idiomas (1, 3, 7, 14, 30 e 60 dias): "domino" volta amanhã; "lembrei" espaça mais; "não lembrei" vira "revisar" e volta amanhã; "revisar" escolhido à mão fica para hoje; "não vi" e "estudando" saem da fila. "Para revisar" aparece no curso e no Liceu.
- **Anotação** por disciplina, ou de uma aula da grade (uma por aula, id fixo), marcada ou não. O "conteúdo do dia" da aula marcada continua como está.
- Curso sem disciplinas visíveis (preparatório, curso curto) mostra o progresso pelos conteúdos dominados.

## Fase 4: formação e ligações

Sem ponto. Tudo, menos as fotos, **sem migração**: listas e campos no registro do curso e da disciplina.

- **Marcos** (TCC, qualificação, defesa, artigo, simulado), com sugestões por tipo; orientador no mestrado e doutorado. Marco não é encargo e não paga.
- **Horas complementares** com o total exigido; **certificados e diplomas** com nome e data.
- **Ligações**, só referência: livros da Biblioteca na disciplina (sem dividir os pontos da leitura), mensalidade num item do Cofre e estágio num trabalho do Ofício.
- **Exportar:** JSON do curso e CSV do histórico, gerados no aparelho.
- **Créditos e optativas** não entraram em nenhuma fase.

### Fotos de certificados (aplicado em 17/12/2026, com o "sim" de Matheus)

Espaço privado `liceu`, como o das capas, para não misturar arquivos (`20261217120000_fotos_do_liceu.sql`). A foto é reduzida no aparelho (lado maior de 1600 px, até 1 MB), o documento guarda só a referência e excluir a conta apaga os arquivos antes. A cópia de segurança e a exportação não levam as fotos.

```sql
-- Liceu (ADR-018, fase 4): a private bucket for photos of certificates and diplomas. Each account only sees, sends
-- and removes files under its own folder (`<user id>/...`). Nothing existing is changed.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('liceu', 'liceu', false, 1048576, array['image/jpeg']);

create policy liceu_ver_as_proprias on storage.objects for select to authenticated
  using (bucket_id = 'liceu' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy liceu_enviar_as_proprias on storage.objects for insert to authenticated
  with check (bucket_id = 'liceu' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy liceu_apagar_as_proprias on storage.objects for delete to authenticated
  using (bucket_id = 'liceu' and (storage.foldername(name))[1] = (select auth.uid())::text);
```

## Telas novas: títulos, estrutura e início (19/12/2026)

Pedido de Matheus: o início era só um botão, o curso não sabia a sua divisão oficial e os cursos já feitos não tinham lugar. Sem ponto e **sem migração**: tudo mora no registro do curso e da disciplina (`study_items.data`).

- **Título.** O curso guarda o grau (fundamental, médio, técnico, tecnólogo, bacharelado, licenciatura, especialização, MBA, mestrado, doutorado, certificado) e o título escrito por extenso: "Técnico em Enfermagem", "Bacharel em Geografia". Os graus que mudam com o gênero ("Técnico/Técnica", "Mestre/Mestra") mostram as duas formas e nenhuma vem marcada; a pessoa escolhe ou escreve. Curso concluído guarda a data de conclusão. Concluir pela tela grava o dia; reabrir apaga.
- **Cursos já feitos.** "Cadastrar curso já feito" abre o cadastro como concluído. O curso nasce com `cadastradoConcluido` e nunca paga a conclusão; os períodos e as disciplinas entram como concluídos, sem ponto, e as optativas ficam de fora, porque não dá para saber quais a pessoa fez. Os títulos aparecem em "Sua formação".
- **Cadastro em passos.** Tipo, o curso (situação, nome, instituição, modalidade), título e, se o tipo tem períodos, a estrutura e as disciplinas. Na estrutura a pessoa escolhe a divisão (semestre, ano, trimestre, módulo, período, nível), quantos são e em qual está. Os anteriores entram concluídos, o atual cursando e os seguintes a cursar. Com as datas do atual, os outros seguem no mesmo passo de meses. A divisão fica no curso (`nomeDoPeriodo`) só quando difere da do tipo.
- **Matriz colada.** O app lê o texto colado do site do curso ou do PPC: cabeçalhos ("1º semestre", "Semestre 2", "Terceiro período", "Módulo IV"), códigos, carga horária ("60h", "(60h)", "· 90 h"), créditos, tabelas copiadas e a lista de optativas. Antes de criar, mostra o que reconheceu. Uma disciplina sem período vai para o atual. A matriz que passa do total aumenta os períodos (até 30, com no máximo 400 disciplinas). A carga horária fica na disciplina, só para mostrar. A optativa fica numa lista à parte e só conta no progresso quando a pessoa a escolhe.
- **Início.** Sem curso, os tipos para tocar. Com curso: aulas de hoje com o resumo do dia, **próximas avaliações** em cartões (atrasadas primeiro, "hoje", "amanhã", "em N dias"), revisão, sessão de estudo, os cursos em andamento com a **trilha dos períodos** ("5º de 9 semestres") e o título a caminho, os trancados e interrompidos dobrados, e "Sua formação".
- **Próxima etapa, ainda não feita:** grade semanal pintável com os horários da instituição (aulas seguidas viram uma só), "Nova avaliação" de qualquer lugar e abas na página do curso.

## A página do curso (24/12/2026)

Pedido de Matheus: melhorar um módulo por vez, menos lista e mais visual. Sem ponto novo, sem dado novo e **sem migração**.

- **Onde a pessoa está.** O alto diz "2º de 4 semestres" e quantos dias faltam. A página abre no período em que hoje cai; sem datas, no que tem disciplina em curso; nas férias, no próximo. Os outros ficam recolhidos embaixo, com o nome e quantas disciplinas.
- **Sua semana.** A grade desenhada: uma coluna por dia, uma linha por hora de começo, hoje aceso, sábado e domingo só com aula. Em cima, a próxima aula, que respeita recesso, feriado e as datas do período. Tocar numa aula abre a disciplina.
- **Uma casa por disciplina.** A média com a marca de passar, as faltas do limite e a próxima prova ou tarefa. O alerta vem escrito, não só na cor. Tocar abre uma folha com tudo da disciplina (`?disciplina=` no endereço; as próximas avaliações do início já levam para lá).
- **Estudar agora.** O relógio de tinta do Ateliê, na cor do Ar, com a disciplina da prova mais perto já escolhida. O tempo fica no aparelho, segue ao fechar e aparece na barra de foco. Registrar usa a mesma sessão de estudo de sempre (`registrarEstudoDoLiceu`); digitar os minutos continua valendo. Só um relógio de sessão corre por vez entre o Liceu e o Ateliê, e o cronômetro do ciclo de estudo, se já estiver ligado, é retomado em Ciclos: o mesmo minuto não conta duas vezes.
- **Ajustes à parte.** Nome, datas e apagar de cada período ficam em "Nome e datas"; editar, concluir e apagar o curso ficam no fim, em "Do curso".
- As contas da página moram em `src/lib/liceu/pagina.ts`, com testes em `tests/liceu/pagina.test.mjs`.

## Respostas de Matheus (16/12/2026)

Aprovada a sugestão (a primeira opção) de cada uma. Junto: a régua de tempo da sessão vale uma vez sobre o total do dia, repartido pelos minutos de cada disciplina; ponto facultativo também tira as aulas do dia.

1. **Esforço da aula:** um por curso, com troca opcional por disciplina, padrão 1 (×1,0). Alternativa: só por curso.
2. **As aulas geram Faísca de Fogo e marcos de semana e mês?** Sim, as duas coisas, como no Ofício; marcos em Ar.
3. **Encargos de prova e tarefa seguem o 70/30 da disciplina?** Sim: mesmo total, dividido. Exige gravar a divisão no recibo do encargo, que hoje vai todo para uma área. Alternativa: o encargo tem uma área só (a de Estudos).
4. **Faltar a uma aula impede os marcos?** Só quando a pessoa faltou a todas as do dia: o dia fica sem conclusão, como em qualquer ciclo. Com pelo menos um "fui" o dia conta. "Não teve" em todas tira o dia da conta.
5. **Disciplina ligada ao módulo Idiomas:** onde a sessão paga? No ciclo de Idiomas (100% em Comunicação › Idiomas); o Liceu só mostra os minutos. A aula marcada "fui" paga pelo Liceu normalmente.
6. **Os 10% da conclusão incluem as Faíscas do que foi feito no curso?** Sim, como na Grande Obra.
