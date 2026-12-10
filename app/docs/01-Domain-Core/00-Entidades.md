---
title: "Domain Core: Entidades (canônico)"
version: "1.0"
date: "2026-12-01"
status: "Canonical — substitui as partes conflitantes de 01-Hierarquia-e-Tipos.md e 02-Acoes-e-Habitos.md"
---

# 00. Entidades

Definições fechadas por Matheus (dono do produto e das regras de XP) em 30/11 e 01/12/2026. Este documento é a referência para nomes, tabelas, critérios entre tipos, execução e XP, conversões e navegação. Onde `01-Hierarquia-e-Tipos.md` ou `02-Acoes-e-Habitos.md` disserem outra coisa, vale este.

## 1. Nomes

Um nome por conceito. O nome de tela fica num único lugar do código (rótulos), e pode mudar sem mexer em dados.

| Conceito | Nome na tela | Tabela | `kind` |
|---|---|---|---|
| Algo que se faz uma vez | **Encargo** (provisório; alternativa: Tarefa) | `actions` | `task` |
| Algo que se repete | **Ciclo** | `actions` | `habit` |
| Passo de um encargo ou ciclo | Passo | `actions` (com `parent_id`) | herda o da raiz |
| Várias execuções em ordem, em momentos diferentes | **Jornada** | `goals` | `journey` |
| Horizonte de meses ou anos | **Grande Obra** | `goals` | `work` |
| Fase de uma Grande Obra (era, semestre) | **Missão** | `goals` (com `parent_id` para a obra) | `mission` |
| Ordem de ciclos (um por dia, pular, avançar) | **Sequência** | `sequences` | `rotation` |
| Conjunto de ciclos feitos juntos, em ordem, no mesmo momento | **Ritual** (futuro: "ritual da manhã", módulo de magia) | `sequences` | `ritual` |
| Ideia ainda sem tipo | **Rascunho** (na Forja) | `drafts` | — |
| O que foi feito de fato | Execução | `events` | ver seção 5 |

Regras de nome:

- **Não existe tabela nem lista `tasks` ou `habits`.** `task` e `habit` são valores de `kind` dentro de `actions`. As listas paralelas que o código grava hoje (`tasks`, `habits`, `childItems`, `childHabits`, as cópias `tasks: Task[]` dentro de jornadas e missões) são projeções antigas e saem no item 11 do backlog.
- **"Ritual" não é a tarefa única.** Fica reservado a conjuntos de ciclos feitos juntos e ao futuro módulo de magia. As telas que hoje dizem "Rituais" para a tarefa única passam a dizer "Encargos".
- **"Ação" não é nome de tela.** É o nome técnico da tabela que guarda encargos e ciclos.
- Código: inglês, um termo por conceito (`task`, `habit`, `journey`, `work`, `mission`, `rotation`, `ritual`, `draft`, `event`). Campos sinônimos (`title`/`name`, `areaId`/`areaPrimaryId`, `isActive`/`status`…) ficam reduzidos ao primeiro de cada par. Feito em encargos, ciclos e passos (D.3, 03–04/12/2026): `title`, `areaId`, `subareaId`, `sortOrder`, `parentId` (sem `children`); no progresso salvo, uma lista `actions` com `kind`. As rotações têm só `status` (`ACTIVE`, `PAUSED`, `PLANNING`; 04/12/2026). As telas continuam montando a árvore de passos (`childItems`/`childHabits`) a partir da lista salva, de propósito: é o modelo de exibição, não uma segunda fonte.

## 2. Critério entre os tipos

A diferença que separa os tipos é **quantas execuções** há, não o tamanho.

1. **Isso se repete?** Ciclo.
2. **Dá para fazer tudo de uma vez?** Encargo. Os passos são partes dessa mesma execução: mesma data, um registro executado (ou a soma dos passos pontuáveis, pela regra de agregador). Ex.: limpar a pia → tirar as coisas, passar o produto, enxaguar.
3. **Cada passo acontece em outro momento, em ordem?** Jornada. Cada passo é um **encargo de verdade** (ou ciclo), com data, execução e passos próprios; a jornada organiza a ordem e paga o bônus ao terminar. Ex.: resolver o pedido no correio → comprar papel, imprimir o código, levar aos Correios.
4. **Leva meses ou anos e tem fases?** Grande Obra, dividida em Missões. Cada missão reúne encargos, ciclos e jornadas, e pode ter uma meta medível ("ganhar 5 kg até junho").

Prazos existem em todos, opcionais, com o sentido do tipo: encargo "fazer até" (um dia, ou uma semana, um mês ou um ano inteiro); ciclo "repetir até"; jornada "prazo"; missão "período" (início e fim); obra "data-alvo". O ciclo também pode repetir N vezes por semana, mês ou ano, em qualquer dia, com janela opcional, ou a cada N dias contando da última vez ([ADR-009](../04-ADRs/ADR-009-Tarefas-de-Periodo.md)).

## 3. Tabelas

```text
actions ─ parent_id ─▶ actions           (árvore de passos: encargos e ciclos)
goals   ─ parent_id ─▶ goals             (missão ▶ grande obra)
goal_items: goal_id ─▶ goals, item_id ─▶ actions | goals   (vínculo, ordem, obrigatório)
sequences + sequence_items ─▶ actions    (sequência de ciclos; ritual)
events ─ subject_id ─▶ actions | goals   (o que foi feito; livro-razão)
módulos nativos (treino…) ─ source_ref ◀─ actions / events
```

### 3.1 `actions` — encargos, ciclos e passos

Colunas comuns: `id`, `profile_id`, `kind` (`task`/`habit`, só na raiz), `parent_id`, `step_type` (só em passos: `valuable` pontua, `valueless` só marca, `note` só texto), `title`, `notes`, `element_id`, `area_id`, `subarea_id`, `status`, `sort_order`, `due_on` (encargo), `recurrence` e `ends_on` (ciclo), o **planejado** (`planned_minutes`, `effort`, `base_value`, `energy_type`), `source_module`/`source_ref`, `created_at`, `updated_at`, `deleted_at`.

Profundidade ilimitada, sem ciclos na árvore. Passos herdam agenda, área e contexto da raiz.

### 3.2 `goals` — jornadas, grandes obras e missões

Um supertipo: o que os três têm em comum vira coluna (`id`, `profile_id`, `kind`, `parent_id`, `title`, `notes`, `element_id`, `area_id`, `status`, `sort_order`, `starts_on`, `due_on`, `bonus`, datas); o que só um tipo usa fica em `details` (JSON validado pelo tipo): história da jornada, meta medível da obra, período da missão. Campo a mais ou a menos não é problema. Se um campo de `details` virar filtro frequente, sobe para coluna própria.

Regras: missão tem `parent_id` de uma grande obra; jornada e obra não ficam dentro de nada.

### 3.3 `goal_items` — vínculos (sem duplicar)

Um item existe **uma vez** e pode contribuir para mais de um objetivo (o ciclo de treino conta para a missão "ganhar massa" e para uma jornada). `goal_items` guarda `goal_id`, `item_id`, `position` e `required`.

- Criar dentro de um objetivo: cria o item e o vínculo.
- Adicionar um existente: cria só o vínculo.
- Tirar do objetivo: apaga só o vínculo; o item continua.
- Excluir o objetivo: apaga os vínculos; nunca os itens.

### 3.4 `sequences` — sequência e ritual

Uma estrutura para ciclos **e** treinos: `kind` (`rotation`: um membro por data válida, com pular/avançar, como hoje; `ritual`: todos em ordem no mesmo momento), membros ordenados em `sequence_items` apontando para ciclos. O card diferente do treino vem do membro (um ciclo ligado a um modelo de treino), não de outra entidade. "Ainda só no módulo de treino" é um estado da sequência (não agendada), não outra estrutura.

### 3.5 Treino

- O **quando** é um ciclo em `actions` (agenda, sequência, XP, lista do dia).
- O **o quê** é o modelo do treino no módulo (exercícios, séries, reps, carga e tempo previstos).
- O **feito** é o evento de execução, com o detalhe da sessão (reps, carga, tempo reais) no módulo.
- Treino avulso: modelo sem ciclo.
- O catálogo padrão de exercícios fica no código, fora da conta; a conta guarda só os exercícios criados e as sobrescritas.

## 4. Planejado e executado

- **O planejado mora no item** (encargo, ciclo, modelo de treino). É intenção; pode mudar sem afetar o passado.
- **Cada execução é um registro próprio e imutável** em `events`: quando, duração, esforço, quantidade, o detalhe da sessão, o elemento e o XP calculado sobre o que foi feito, com a versão da regra (`ruleset`). Fez menos que o previsto, registra menos e vale menos; fez mais, vale mais. O plano não muda.
- **XP é a soma dos registros executados**, por elemento, e cada ponto tem origem rastreável (qual encargo, ciclo, treino ou bônus, de qual elemento). Não há saldo guardado à parte. XP sem registro (dados antigos) não conta (Matheus, 01/12/2026). Implementado: `src/lib/domain/ledger.ts` e o store (item 12c). Nível, sequência de dias, progresso de objetivos e estatísticas também são calculados a partir dos eventos. Implementado (item 13): sequências dos ciclos e do personagem e os pontos-base do Prana são recalculados a cada mudança e não são salvos; o recorde vem das conclusões que existem.
- **Análises usam o executado**; o planejado entra só como referência de adesão (executado ÷ planejado).
- Desfazer uma conclusão apaga o seu evento (e o XP vai junto, porque é soma).
- **Pontos elementais e XP são o mesmo número** (Matheus, 01/12/2026). Toda tela que mostra o valor de um elemento (Pilares, por elemento e por área; Astrolábio, Grimório, Ciclos) lê a soma do livro-razão; não existe uma segunda contagem de "pontos".
- **O que soma em cada elemento** (Matheus, 01/12/2026):
  - *Execução*: ciclo, encargo, passo e treino pagam o valor executado **1:1** ao elemento do item (encargo e passo pagavam metade; passa a valer cheio, histórico incluído).
  - *Ressonância* ([02-Motor §8](02-Motor-de-Pontuacao-e-Energia.md)), **só para o que for concluído a partir da entrada da regra**, cada bônus com origem própria: Faísca de Fogo (+10% de toda conclusão, em Fogo), Clareza do Ar (+1 ao classificar um rascunho da Forja pela primeira vez), Fundação da Terra (+10% do que foi feito dentro da obra, ao concluí-la) e Conquista da Água (+10% do que foi feito dentro da jornada). Pagamento único por item; reabrir e concluir de novo não paga outra vez.
  - *Bônus de jornada/obra escolhido* (ou automático: 50 + 25 por encargo, até 500) continua, no elemento da própria jornada/obra, **somado** à ressonância.
  - *Harmonia do dia* (+25 em cada elemento, §9.3): na primeira abertura depois da meia-noite, cada dia passado é fechado com a lista congelada do que estava previsto (ciclos daquele dia, sequências ativas, encargos com aquela data). O dia é impecável quando tudo da lista tem conclusão naquele dia; completar depois o que faltava conta, desfazer tira (Matheus, 01/12/2026). Dia sem nada previsto não paga.
  - *Marcos por ciclo* (§9.4; Matheus, 01/12/2026): o ciclo que cumpriu todas as suas ocorrências (no mínimo 2) de uma semana inteira, de segunda a domingo, ganha **20** no seu elemento; de um mês inteiro, **80**. A semana é fixa (não segue a preferência do aparelho, para o XP ser o mesmo em todos).
  - Valem a partir de 01/12/2026. Os fechamentos são eventos (`day_close`); Harmonia e marcos são lidos deles e das conclusões, sem saldo guardado. Implementado: `src/lib/domain/day-close.ts` e `ledger.ts`.

`events.kind`: `completed`, `skipped`, `progress` (contadores do dia), `focus`, `workout_session`, `measurement`, `bonus` (jornada ou obra concluída). Hoje esses fatos estão em cinco lugares (`ExecutionLog`, `HabitCompletion`, `dailyEntries`, `completionXp`/`completionBonus`, histórico do treino); o item 12 do backlog junta tudo aqui, migrando os registros 1:1, com o XP total inalterado.

## 5. Forja e conversões

**Rascunho**: só título e notas, sem tipo, área ou data; fica na Forja e não aparece no dia. Para classificar:

- escolher o tipo direto: o modal abre com os campos daquele tipo, já com o título; ou
- questionário: (1) se repete? Ciclo; (2) dá para fazer de uma vez? Encargo; (3) leva meses e tem fases? Grande Obra; senão Jornada.

Ao confirmar, o item é criado e o rascunho sai da Forja.

**Conversões** (regra de ouro: **nunca reescrevem o que já foi executado**; eventos e XP ficam onde estão):

- **Mesma família, troca de tipo.** Encargo ↔ Ciclo: o mesmo registro muda a agenda. Jornada ↔ Grande Obra ↔ Missão: o mesmo registro muda o `kind`. O que não tiver equivalente fica em `details`, nunca é descartado.
- **Famílias diferentes, promover em vez de transformar.** Ciclo "Treinar" → Grande Obra "Ficar forte": cria a obra e vincula o ciclo a ela; o ciclo e o histórico continuam. Encargo com passos → Jornada: cada passo vira um encargo próprio, na ordem, vinculado à jornada.

## 6. Navegação (liberdade de Notion num celular)

Sem limite de profundidade no banco nem na tela. Dois jeitos de navegar:

- **Abrir no lugar**: setinha em todo item com filhos, em qualquer nível; o app lembra o que ficou aberto. O recuo é pequeno e para de crescer depois de 3 níveis.
- **Entrar no item (zoom)**: tocar num passo o abre como página própria, com o caminho no topo ("Limpar casa › Banheiro › Pia"); lá dentro ele é o nível de cima e os filhos têm a largura toda.

## 7. Perfis e catálogos

- **Uma conta, um personagem** (Matheus, 01/12/2026): não há vários perfis numa conta. No recomeço limpo (02/12/2026) a estrutura por perfil saiu do salvamento: o principal não tem `accounts`, `currentAccountId` nem `accountDataById`, o Treinos não tem compartimentos, e a origem do arquivo não leva perfil. Por isso as tabelas por registro (item 10) pertencem à conta, sem `profile_id`. Medido em 01/12/2026: nenhuma conta tinha perfil criado; o Treinos de todas estava em `'local'`.
- Áreas e subáreas padrão e o catálogo de exercícios ficam no código, com IDs estáveis, **para todas as pessoas**; a conta guarda só o que a pessoa criou (áreas, subáreas e exercícios personalizados). Não há escolha de áreas: a apresentação inicial só apresenta, e Domínios não vincula nem desvincula (Matheus, 01/12/2026). Cada exercício do catálogo tem um id estável calculado do seu id de catálogo (`src/lib/workout/global-catalog.ts`); a cópia que cada perfil tinha sai na primeira abertura, e os planos e sessões passam a apontar para o id estável.
