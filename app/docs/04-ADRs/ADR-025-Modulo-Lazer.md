---
title: "ADR-025: Módulo Arcádia (lazer, descanso e hobbies)"
date: "2026-12-20"
status: "Aceito — Matheus, 20/12/2026: área nova Água › Lazer, registrar não paga, ciclo de período opcional, teto sem penalidade e recados de equilíbrio; 22/12/2026: nome Arcádia, ciclo 1× por semana, 14 dias para o faz tempo e recados ligados por padrão. SQL aprovado e aplicado em 22/12/2026. Fase 1 publicada em 22/12/2026"
---

# ADR-025: Módulo Arcádia (lazer, descanso e hobbies)

## Contexto

O [ADR-008](ADR-008-Modulo-Oficio.md) (decisão 10) deixou anotado: "falta uma área de Lazer no app; isso fica para outra conversa". Essa conversa aconteceu em 20/12/2026.

O app paga trabalho, estudo, treino e cuidado. Se só isso conta, ele ensina que descansar é perder tempo, e o fim desse caminho é o esgotamento. O Ofício mostra quanto do dia vai para o trabalho; falta a outra metade dessa conta.

O que já existe cobre só uma parte do lazer:

| Lazer | Onde já mora |
|---|---|
| Com gente: rolê, festa, viagem com alguém | Laços ([ADR-019](ADR-019-Modulo-Lacos.md)) |
| Arte como prática: tocar, desenhar, dançar | Ateliê ([ADR-022](ADR-022-Modulo-Atelie.md)) |
| Ler por prazer | Biblioteca ([ADR-006](ADR-006-Modulo-Leitura.md)) |
| Esporte como exercício | Treinos |
| Descanso do corpo | Repouso, Sono › Descanso ativo |

Fica de fora o lazer sem objetivo: videogame, série, filme, passeio, praia, um hobby, não fazer nada. Hoje isso não tem área nem lugar.

O módulo responde a duas perguntas: **"tenho tirado tempo para mim?"** e **"o trabalho e o lazer estão em equilíbrio?"**

**XP e pontuação só mudam com aprovação de Matheus.** A seção "Pontuação" registra o que ele aprovou em 20 e 22/12/2026.

## Nome

**Arcádia** (Matheus, 22/12/2026): a região da Grécia que os poetas transformaram no lugar ideal da vida simples, com música, natureza e tempo livre. É um lugar, como Santuário, Liceu e Ateliê. A **área** continua se chamando Lazer; Arcádia é o módulo.

## Princípios

1. **Lazer não é tarefa.** Registrar é rápido e opcional. O app não pede meta de horas de diversão nem transforma o lazer em obrigação.
2. **Não premia quantidade.** Seis horas de série não podem valer mais que um treino. O que conta é ter separado um tempo, não o tamanho dele.
3. **Não pune o excesso.** O lazer nunca tira ponto. Um castigo faria a pessoa parar de registrar, e os dados passariam a mentir.
4. **Espelho, não juiz.** Os recados de equilíbrio comparam só o que foi registrado, sem dizer o que é certo ("a semana teve mais lazer que trabalho", e não "você está vagabundando").
5. **Uma atividade paga num lugar só**, como no Ateliê: com gente vai para o Laços; arte praticada, para o Ateliê; leitura, para a Biblioteca; esporte como exercício, para o Treinos.

## Elemento: Água

O [Glossário](../00-Overview/Glossario.md) define Água como "emoção, conexão, interior", e lazer é isso: prazer e recarregar por dentro.

- **Terra** também caberia (recuperação, como o sono), mas misturaria lazer com corpo e rotina, que já ocupam dez áreas de Terra.
- **Fogo** não serve: é ação e impacto, o oposto da ideia.
- **Ar** é a curiosidade intelectual, já coberta por Estudos, Leitura e Criatividade.

### Área nova: Lazer

- **Água › Lazer**, `area-lazer`, descrição "Descansar, brincar e fazer o que dá prazer".
- **Subáreas:** Jogos, Filmes e séries, Passeios e natureza, Viagens, Hobbies, Ócio.
- Entra no catálogo universal (`AREAS_WITH_SUBAREAS`), para contas novas e antigas, sem migração, como a Técnica. O catálogo passa de 33 para 34 áreas, e o teste dos glifos (`tests/elemental/glifos-area.test.mjs`) passa a contar 34. O glifo e a cor, da família de Água, passam por Fábio.
- **Não é subárea de Emoções**, porque Autocuidado e Mindfulness são cuidado com intenção, e lazer é o tempo sem intenção nenhuma.

**Onde termina o Lazer:**

| Atividade | Vai para |
|---|---|
| Ouvir música, assistir a um show | Lazer › Hobbies ou Passeios |
| Tocar, cantar, compor | Ateliê |
| Jogo de tabuleiro com amigos, bar, festa | Laços (é um momento com gente) |
| Videogame sozinho ou online | Lazer › Jogos |
| Pelada no fim de semana, se a pessoa quer o ponto do exercício | Treinos (Esportes coletivos) |
| Viagem com alguém | Laços; sozinho, Lazer › Viagens |

## Desenho

### Registro rápido

- **Campos:** atividade (uma das subáreas), dia e, se quiser, duração, título ("Zelda", "Praia do Forte") e nota.
- Dois toques para registrar: a subárea e "Feito". A duração é opcional; sem ela, o registro conta para "dias com lazer", mas não entra na soma de horas.
- **Foi com alguém?** Um atalho leva para o Laços, que registra o momento. O Lazer não guarda pessoas.
- **Cronômetro** (fase 2): "Começar" e "Parar" para jogo e série, que preenche a duração e conversa com o teto.

### Fila

- Uma lista de "quero ver, jogar ou ir": filme, série, jogo, lugar, hobby novo.
- Registrar a partir de um item da fila marca o item como feito (ou "em andamento", para série e jogo).
- Ideia de rolê com alguém continua nas Ideias de rolê do Laços; a fila é do lazer sozinho.

### A semana

O módulo abre com a semana (segunda a domingo) em três números, cada um só quando existe registro:

- **Trabalho:** horas do Ofício (`work_shifts` e os dias concluídos).
- **Lazer:** horas registradas no Lazer e dias com lazer, contando os momentos do Laços que aconteceram e são de "se viram".
- **Sono:** a média do Repouso, quando houver.

Sem Ofício, a linha de trabalho não aparece, e nada é comparado. O app não deduz trabalho de outro lugar.

### Teto pessoal (fase 2)

- **Opcional e definido pela pessoa:** "no máximo 2 h de jogos por dia" ou "no máximo 3 episódios por noite".
- Passou do teto, aparece um aviso, sem perder ponto e sem cor de alerta. O aviso vem uma vez por dia.
- Sem teto definido, não há aviso.

### Santuário

Um cartão no painel: 1×1 com "dias com lazer na semana"; 2×1 com a semana de trabalho e lazer lado a lado.

## Recados (equilíbrio)

Seguem o motor e as regras do [ADR-023](ADR-023-Recados-do-Santuario.md): calculados, somem quando a condição deixa de valer, só para quem usa o módulo, com a chave do módulo no Ajustar. **Começam ligados** (Matheus, 22/12/2026).

| Recado | Tipo | Quando | Fase |
|---|---|---|---|
| "Faz 2 semanas sem lazer registrado" | C | 14 dias sem registro de Lazer nem momento "se viram" do Laços | 1 |
| "Semana puxada e nenhum lazer" (48 h de trabalho) | C | Banco da semana em +5 h ou mais e nenhum lazer nos últimos 7 dias; na semana aberta ou, de segunda a quarta, na que fechou | 2 |
| "Semana com mais lazer que trabalho" (o banco ficou em −6h) | C | Banco da semana em −5 h ou menos e horas de lazer acima das horas trabalhadas; só na semana que fechou, de segunda a quarta | 2 |
| "Jogos: passou do limite" (você se deu 2 h por dia) | C | Teto pessoal definido e passado | 2 |
| "4 semanas seguidas de lazer" | F | O ciclo concluído 4 semanas seguidas (e 8, 12…) | 2 |

- **Ids por semana** (`arcadia:mais-lazer:2026-12-14`, a segunda-feira), para que dispensar uma semana não esconda a outra.
- **Férias, folga e feriado** (exceções do Ofício) cancelam os dois recados de equilíbrio daquela semana. Mais lazer nas férias é o esperado.
- **Sem Ofício**, os recados de equilíbrio não existem. Ficam só o "faz tempo" e o teto.
- **Sem duração registrada**, o recado "mais lazer que trabalho" não aparece: não dá para comparar horas que não existem.
- Os números ficam no texto porque são da própria pessoa e não são dado sensível. Com a chave do módulo desligada, nenhum recado do Lazer aparece.

## Pontuação (aprovada por Matheus em 20/12/2026)

**Registrar lazer não paga.** Nem por hora, nem por registro, nem pela fila. Se pagasse por hora, como o Ofício (10 pts/h), o lazer viraria o jeito mais fácil de subir de nível.

Há um caminho opcional, só com regras que já existem:

- **Ciclo "Tirar um tempo pra mim"**: de período, **1× por semana** ([ADR-009](ADR-009-Tarefas-de-Periodo.md)), base 5, sem tempo previsto, em Água › Lazer. O primeiro registro de Lazer da semana o conclui; outros na mesma semana não somam.
- **Só registros do Lazer concluem o ciclo.** Um rolê do Laços já conclui "Cultivar um laço" e não conclui este, para não pagar duas vezes.
- Por ser ciclo de período, fica fora da Harmonia do dia e segue os marcos e a Faísca de Fogo comuns.
- Apagar o único registro da semana desfaz a conclusão.
- **Excesso:** nunca tira ponto. O teto só avisa.
- **Prana:** nada por enquanto. Lazer como recuperação de Prana fica anotado para quando o Prana for decidido para tudo junto (item D.5 das pendências).

## Privacidade

- Nada vai para IA nem para serviço externo.
- Títulos e notas ficam só na conta da pessoa. O cartão do Santuário mostra números, não títulos.
- Dá para apagar tudo do módulo e exportar em JSON, só por ação da pessoa. Os dados entram na cópia de segurança.

## Dados

Duas tabelas por registro ([ADR-005](ADR-005-Sincronizacao-Por-Registro.md)), no padrão de `sync_lacos` e `sync_atelie`. O nome do módulo não entra nelas, para poder mudar.

| Tabela | `kind` | Campos principais em `data` |
|---|---|---|
| `leisure_items` | `fila` | título, tipo (filme, série, jogo, lugar, hobby), subárea, situação (quero, em andamento, feito), criado em |
| | `teto` | subárea, limite (minutos por dia ou contagem), ativo |
| `leisure_records` | `momento` | dia, subárea, duração opcional, título, nota, item da fila ligado |

- Listas no app: `arcadiaItens` e `arcadiaRegistros`, registradas em `src/lib/sync/records.ts`.
- O ciclo usa `sourceModule: 'modulo_arcadia'`.
- **Não são guardados, são calculados:** horas e dias da semana, o equilíbrio com o Ofício e os recados.
- O tipo `teto` já entra na tabela agora, para a fase 2 não pedir outro SQL.

## SQL (aprovado e aplicado em 22/12/2026)

Migração `20261228120000_sync_arcadia.sql`, no padrão das outras tabelas por registro. Nada existente muda.

```sql
-- Módulo Arcádia (ADR-025): a fila do que a pessoa quer ver, jogar ou visitar e os tetos dela em uma tabela; os momentos de
-- lazer, que crescem com o tempo, em outra. Mesmas colunas, proteções e funções das outras tabelas da sincronização por
-- registro (ADR-005): só `sync_push` e `sync_pull` chegam a elas, sempre para a conta que entrou.
-- Nada que existe é mudado nem removido.
begin;

create table progress_sync.leisure_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('fila','teto')),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index leisure_items_by_rev on progress_sync.leisure_items (user_id, rev);
alter table progress_sync.leisure_items enable row level security;
revoke all on progress_sync.leisure_items from public, anon, authenticated;

create table progress_sync.leisure_records (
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
create index leisure_records_by_rev on progress_sync.leisure_records (user_id, rev);
alter table progress_sync.leisure_records enable row level security;
revoke all on progress_sync.leisure_records from public, anon, authenticated;

-- Soma as duas tabelas à lista em vigor, seja qual for, para não perder tabela que outro módulo tenha somado.
do $$
declare
  current_tables text[] := progress_sync.tables();
  new_table text;
begin
  foreach new_table in array array['leisure_items','leisure_records'] loop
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

1. **Base:**
   - a área Água › Lazer no catálogo, com glifo;
   - o registro rápido, a fila e o atalho para o Laços;
   - o ciclo "Tirar um tempo pra mim";
   - a semana (trabalho, lazer e sono quando existirem);
   - o cartão no Santuário, a entrada em Água no menu;
   - sincronização, cópia de segurança, exportar e apagar tudo;
   - o recado "faz 2 semanas sem lazer".

   Testes: 34 áreas e glifos; registro sem duração fora da soma de horas; o ciclo concluído só pelo primeiro registro da semana e desfeito ao apagar; rolê do Laços sem concluir o ciclo do Lazer; a semana sem Ofício sem linha de trabalho; ida e volta no sync; XP e Prana sem mudança fora do ciclo.
2. **Equilíbrio:** os recados de semana puxada e de mais lazer que trabalho, as exceções do Ofício, o teto pessoal e o cronômetro.
3. **Cruzamentos:** lazer e Maré, lazer e sono, sem afirmar causa, como os cruzamentos que já existem. O Prana, se Matheus decidir no item D.5.

## Decisões de Matheus

**20/12/2026**

1. Área nova Água › Lazer.
2. Registrar não paga; só o ciclo de período opcional, base 5.
3. O excesso nunca tira ponto; o teto é opcional e só avisa.
4. Recados de equilíbrio entre trabalho e lazer.

**22/12/2026**

5. **Nome do módulo:** Arcádia.
6. **Frequência do ciclo:** 1× por semana.
7. **Limites dos recados:** 14 dias para o "faz tempo", com ±5 h no banco da semana para os de equilíbrio.
8. **Recados:** ligados por padrão.
9. **SQL:** aprovado e aplicado.

## Como a fase 1 ficou (22/12/2026)

- **Tela** `/arcadia`, com três abas: Início (registrar, a semana e o ciclo), Fila e Momentos (editar, apagar, exportar em JSON e apagar tudo).
- **Código:** regras em `lib/arcadia/`, loja em `stores/app/arcadia.ts`. O ciclo semanal concluído por um registro virou `stores/app/ciclo-semanal.ts`, o mesmo para a Arcádia e o Laços, sem mudança de regra no Laços.
- **Fila:** os tipos são filme, série, jogo, lugar, viagem e hobby. Registrar a partir de um item de vez única (filme, lugar, viagem) o marca como feito; série, jogo e hobby ficam em andamento até a pessoa marcar "Terminei". Apagar um momento não mexe na situação do item.
- **Semana:** a duração vale só para as horas; rolê, visita, festa e viagem do Laços que aconteceram contam como dia de lazer, sem horas.
- **Recado:** para quem só guardou itens na fila ou colocou o ciclo, os 14 dias contam a partir daí. Dispensado, volta em 7 dias.

## Como a fase 2 ficou (22/12/2026)

- **Equilíbrio** (`lib/arcadia/equilibrio.ts`): soma os ofícios ativos na semana e usa o mesmo banco do Ofício.
  - "Mais lazer que trabalho" espera a semana fechar: uma segunda-feira pela metade sempre pareceria ter pouco trabalho.
  - A semana sem nenhum turno registrado não gera recado, porque esquecer o ponto não é folga.
  - Férias, folga, afastamento e feriado em dia de jornada tiram a semana inteira da conta. Feriado que cai em dia já livre não muda nada.
  - Com a semana puxada no ar, o "faz tempo" se cala: os dois diriam a mesma coisa.
- **Textos:** encurtados para caber em uma linha no cartão do celular, inclusive o "faz tempo" da fase 1; o número foi para a linha de apoio.
- **Teto** (`lib/arcadia/teto.ts`): um por subárea, por tempo ou por número de registros no dia (um episódio, um registro). Fica em "Seus limites", no Início, com o quanto já foi no dia. No limite exato ainda não passou. O id é `teto-<subárea>`, para dois aparelhos não criarem dois.
- **Cronômetro** (`lib/arcadia/cronometro.ts`): "Começar agora" ao lado de "Feito", para qualquer subárea ou item da fila. Um por vez, guardado só no aparelho e por conta, com pausa. "Parar" abre o registro com a duração preenchida, e nada é registrado sem a pessoa confirmar. A sessão que passa da meia-noite fica no dia em que começou.
- **Pontos:** nada mudou. Teto, cronômetro e recados não pagam nem tiram.

## Como a fase 3 ficou (23/12/2026)

- **"O que anda junto"**, no Início, depois da semana (`lib/arcadia/cruzamentos.ts`): humor e energia da Maré no mesmo dia e o sono do Repouso na noite seguinte, nos dias com lazer e nos dias sem registro de lazer. Rolê do Laços conta como dia de lazer. "Humor por tipo de lazer" compara cada tipo com os dias sem nenhum lazer.
- **Quando aparece:** só para quem tem momentos na Arcádia e usa a Maré ou o Repouso, com pelo menos 3 dias de cada lado (a mesma regra e o mesmo cálculo da Maré).
- **O que entra na conta:** os últimos 90 dias, a partir do primeiro momento registrado na Arcádia, porque antes dele "sem lazer" seria só falta de registro. Hoje fica fora: o dia não acabou. Menos de 10 minutos de sono é "sem diferença".
- **Nunca causa:** a tela diz que é coincidência. Nada paga, tira ponto ou vira recado.
- **Prana:** segue fora, à espera do item D.5 das pendências.

## O plano de viagem (24/12/2026)

Ideia de Matheus de 23/12/2026 (item AJ.7).

- **Onde fica:** a viagem continua sendo um item da fila. Na ficha dela, "Planejar a viagem" abre `/arcadia/viagem/<id>`.
- **Plano:** ida, volta, quanto pretende gastar e observações, tudo opcional.
- **Roteiro:** transporte, hospedagem, passeio, comida, documento ou outro, com dia, hora, lugar, link, valor e observação. Aparece por dia, com o que ainda não tem dia no começo, e cada linha se marca quando está resolvida.
- **Mala e dinheiro:** a mala nasce de um modelo das [Listas](ADR-028-Modulo-Listas.md) e mora lá; "Juntar para isso" cria a meta no Cofre; o valor de uma linha vai ao Cofre uma vez só. Aqui ficam as ligações.
- **Pontos:** planejar não paga nada. A viagem feita se registra como antes, na Arcádia ou no Laços.
- **Dados, sem SQL novo:** o plano e as linhas do roteiro são itens de `list_items`, com `parent_id` `viagens` e `viagem:<id>`. Ficam fora do item da fila para que uma versão antiga do app, ao editar o ingresso, não apague o plano.
- **Apagar a viagem** leva o plano e o roteiro; a mala, a meta e os gastos lançados continuam.
- **Para depois:** planejar a partir de uma viagem do Laços e recado perto da ida.

## Em aberto

1. **Glifo da área e sigilo do módulo:** traços provisórios (a rede entre duas árvores; a flauta de Pã), à espera do desenho de Fábio.
2. **Liceu na conta do "trabalho":** fica de fora, salvo se Matheus pedir. A semana compara o lazer só com o Ofício. A dúvida existe por causa de quem só estuda: sem Ofício, essa pessoa recebe o "faz tempo", mas nunca os recados de equilíbrio.

## Fora do escopo

- Medir tempo de tela ou de aplicativos sozinho: o app não lê o celular.
- Recomendar filme, jogo ou lugar: sem IA, como no resto do app.
- Qualquer penalidade em XP, Prana ou Harmonia pelo lazer.
- Pessoas no registro de lazer: isso é do Laços.
