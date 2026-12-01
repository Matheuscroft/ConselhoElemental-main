# Modelo de dados: inventário, ambiguidades e unificação

Auditoria de 30/11/2026 (Matheus, backend), feita sobre o código em `main` (`0a1632b`), com a sincronização automática deste lote. É um diagnóstico com recomendação. Nenhuma tabela, fórmula ou regra de pontuação foi alterada aqui. Mudanças de XP/Prana continuam dependendo de aprovação explícita do proprietário (ver `app/AGENTS.md`).

## 1. Onde os dados vivem hoje

| Camada | O que guarda | Situação |
|---|---|---|
| Navegador: `conselho-elemental-storage` (`appStore`) | 17 coleções do núcleo: perfis, personagem/XP, áreas, ações, tarefas, hábitos, ciclos, compromissos, projetos, quests, rascunhos, execuções | Cópia de trabalho; é o que a tela usa |
| Navegador: `dominio-do-mago-workout-storage-v1` (`workoutStore`) | Treinos legados (`accountDataById`) e nativos (`nativeDataById`) por perfil | Cópia de trabalho |
| Supabase `progress_private.account_state` | **Uma linha por usuário** com o arquivo JSON integral dos dois stores + revisão (CAS) | Fonte da conta; ativa |
| Supabase `progress_private.account_receipts`, `release_gate`, `legacy_adoptions` | Recibos de envio, portão de liberação, adoções do formato antigo | Ativas |
| Supabase `progress_private.account_operations` | Diário de operações por entidade | Só rascunho (`20261129090000`), não aplicado |
| Supabase `public.profiles`, `custom_areas`, `custom_subareas`, `tasks`, `habits`, `projects`, `quests`, `drafts`, `cycle_sequences`, `sequence_memberships` | Modelo relacional antigo (`local_id` + `payload jsonb`) | Legado: só lido na adoção antiga; não recebe dados novos |
| Supabase `google_calendar_*` | Conexão e cache da agenda | Ativa, isolada |

Consequência principal: **o banco relacional não contém os dados reais**. Tudo o que importa está num único texto JSON por usuário. Não dá para consultar "XP por elemento na semana" ou "adesão de hábitos" no servidor sem abrir e interpretar o arquivo inteiro.

## 2. Entidades existentes

| Entidade | Onde | Identidade própria |
|---|---|---|
| Perfil (`AccountProfile`) | `accounts` + `accountDataById` | id do perfil; um usuário pode ter vários personagens |
| Personagem (`User`) | `user` | saldos `xp_fire/earth/water/air`, `totalScore`, `pranaLevel`, sequência |
| Área / Subárea | constantes `AREAS_WITH_SUBAREAS` + `customAreas` + `customSubareas` + `linkedSubareasByAreaId` + `onboarding.selectedAreas` | elemento, cor, hierarquia |
| Ação (`Action`) | `actions` (canônica, ADR-001) | tipo `TASK`/`HABIT`/`TASK_ITEM`, pai/filhos, esforço, tempo |
| Tarefa (`Task`), Item (`TaskItem`) | `tasks` (projeção) | subtarefas recursivas |
| Hábito/Ritual (`Habit`) | `habits` (projeção) | recorrência, meta diária, conclusões |
| Ciclo (`CycleSequence`) + vínculo (`SequenceMembership`) | `cycleSequences`, `sequenceMemberships` | rodízio de hábitos, posição |
| Compromisso (`Commitment`) | `commitments` | data e recorrência simples |
| Projeto / Quest / Missão | `projects`, `quests` (missões dentro de projetos) | progresso, recompensa, bônus de conquista |
| Rascunho (`Draft`) | `drafts` | caixa de entrada |
| Execução (`ExecutionLog`) | `executionLogs` | o que foi feito, tempo real, esforço, valor e Prana aplicados |
| Conclusão de hábito (`HabitCompletion`), registro diário (`dailyEntries`) | dentro de cada hábito | data, minutos, pontos, recibo de XP do ciclo |
| Treino legado: `Workout`, `WorkoutSession`, `exercisesCatalog`, medidas, recordes, `gamificationLedger` | `workoutStore.accountDataById` | modelo anterior |
| Treino nativo: `nativeCatalog`, `templates`, `sequences`, `activeNativeSession`, `nativeHistory`, `nativeCheckins` | `workoutStore.nativeDataById` | modelo atual |

## 3. Onde se mistura e fica ambíguo

1. **A mesma ação é gravada duas vezes.** Criar tarefa ou hábito escreve em `actions` (canônica pelo ADR-001) e também em `tasks`/`habits`. Projetos, quests e missões ainda carregam `tasks: Task[]` e `habits: Habit[]` embutidos, além de `parentId`/`children`. Há ainda `childItems` e `childHabits`, descritos no próprio tipo como "projeção de interface legada". Resultado: quatro formas de dizer "este item é filho daquele", que podem divergir.
2. **Campos sinônimos no mesmo registro.** `title` e `name`; `areaId` e `areaPrimaryId`; `subareaId` e `subareaPrimaryId`; `type` e `lifecycleType`; `semanticType` em maiúsculas e minúsculas (`VALUABLE` e `valuable`); `sortOrder` e `displayOrder`; `isActive` e `status` em ciclos; `isCompleted` e `status` em quests e projetos.
3. **"Algo foi feito" tem cinco registros diferentes.** `ExecutionLog`, `HabitCompletion`, `dailyEntries`, os recibos embutidos `completionXp` e `completionBonus`, e o `gamificationLedger`/`nativeHistory` do Treino. Cada um guarda parte do fato (quando, quanto tempo, quanto XP, de qual elemento).
4. **XP é saldo, não soma de recibos.** `user.xp_*` é incrementado à parte dos recibos. Os dois podem divergir, e o próprio código precisa de `recoverCycleXp`. Para sincronizar, o saldo tem de ser tratado como contador (a mesclagem soma os ganhos dos dois aparelhos) em vez de ser derivado.
5. **Dados derivados persistidos.** `level`, `experience` e `experienceToNextLevel` (marcados como obsoletos), `streak`/`longestStreak`, `progress`, `aggregatedScore`, `strengthStat` (é `floor(points/5)`), `totalScore`.
6. **Perfis em dois formatos.** O perfil ativo fica nas listas de topo e uma cópia antiga dele fica em `accountDataById`. O Treino usa outro mapa e usa `'local'` como chave de "sem perfil", enquanto o núcleo usa `null`.
7. **Dois modelos de treino convivem** (legado e nativo). Além disso, o catálogo padrão de 235 exercícios (cerca de 431 KB) é copiado para dentro da conta de cada usuário.
8. **Áreas espalhadas em cinco lugares** (ver tabela acima), mais `isUserSelected` dentro do próprio objeto.
9. **Datas.** O tipo diz `Date`, mas o armazenamento guarda texto ISO. `dueDate` às vezes é `YYYY-MM-DD` e às vezes uma data completa.
10. **Versão do app em lista fixa no cliente e no servidor.** `critical-progress.ts` e `progress_private.validate_archive` aceitam só as versões listadas (`0.1.85…145`). Por isso quase toda release precisa de uma migration (`account_archive_version_N`, 14 até agora).

## 4. Como unificar sem perder a identidade de cada entidade

> Decidido em 01/12/2026 com Matheus: ver [00-Entidades.md](../01-Domain-Core/00-Entidades.md). Em resumo: `actions` (encargos e ciclos, `kind` `task`/`habit`), `goals` (jornada, grande obra e missão num supertipo), `goal_items` (vínculos sem duplicar), `sequences` (sequência e ritual), `events` (executado; XP = soma).

A prática consolidada é **supertipo + subtipos** para o que é "coisa planejada", e **um livro-razão de eventos** para o que é "coisa que aconteceu".

**Atividades (supertipo + detalhe por tipo).** Uma tabela comum guarda o que todas têm: `id`, `user_id`, `profile_id`, `kind` (`task`, `step`, `habit`, `quest`, `project`, `mission`, `draft`, `commitment`), `parent_id`, `title`, `element_id`, `area_id`, `subarea_id`, `status`, `sort_order`, `created_at`, `updated_at` e `deleted_at`. Cada tipo mantém sua identidade numa tabela de detalhes 1:1 (`habit_details`: recorrência, meta diária, unidade; `quest_details`: recompensa, bônus; `cycle_details`: rodízio). Hierarquia só por `parent_id`. Listas como `tasks`, `habits`, `childItems` e `itemOrder` passam a ser consultas, nunca cópias.

**Eventos (um livro-razão só, só-acréscimo).** Uma tabela `activity_events` com `id`, `user_id`, `profile_id`, `activity_id`, `kind` (`completed`, `progress`, `focus`, `workout_session`, `measurement`), `occurred_at`, `duration_min`, `effort`, `quantity`, `unit`, `xp_element`, `xp_amount`, `ruleset`, `source_module`, `source_ref` e `device_id`. `HabitCompletion`, `ExecutionLog`, `dailyEntries`, `completionXp`/`completionBonus` e o ledger do Treino viram linhas dessa tabela. O `kind` e o `ruleset` preservam a identidade de cada origem.

**Derivar em vez de guardar.** XP por elemento, nível, sequência, progresso e estatísticas de treino passam a ser somas e consultas sobre os eventos (views ou views materializadas). Isso acaba com a divergência entre saldo e recibos e torna a sincronização trivial: eventos de aparelhos diferentes nunca conflitam, só se somam.

**Catálogos fora da conta.** Áreas padrão e exercícios ficam versionados no código com IDs estáveis. A conta guarda só a seleção, os itens criados pelo usuário e as sobrescritas.

**Um nome por conceito.** As traduções de campos antigos (`name` → `title`, `areaPrimaryId` → `area_id`, `semanticType` em minúsculas…) ficam num único adaptador de leitura do arquivo, e não espalhadas pelos componentes.

**`profile_id` como coluna** em vez de mapas aninhados por perfil.

## 5. Para gerar dados e acompanhar no app

Com o livro-razão, cada painel é uma consulta: XP por elemento por semana, minutos por área, adesão de cada hábito (eventos ÷ ocorrências planejadas), constância, volume e recordes de treino, energia gasta por dia. Isso pode ser calculado no aparelho (offline) e no servidor (comparativos e histórico longo) pela mesma definição.

Passo intermediário possível, sem mudar o cliente: uma função no Postgres que, a cada commit em `account_state`, projeta o arquivo nas tabelas normalizadas acima (somente leitura para o app). Isso dá consultas e painéis já, mantendo o arquivo como fonte enquanto a migração do cliente acontece.

## 6. Roteiro incremental sugerido

1. Adaptador único de leitura e escrita do arquivo com nomes canônicos. Parar a gravação dupla (`tasks`/`habits` derivados de `actions` na leitura). Sem mudança de pontuação.
2. Consolidar os registros de execução num único livro-razão no cliente, com os recibos atuais migrados 1:1. O XP continua igual, agora como soma. **Exige aprovação do proprietário** (fonte do XP).
3. Projeção servidor (trigger) nas tabelas normalizadas e as primeiras views de acompanhamento.
4. Sincronização por entidade/evento usando `account_operations` (o rascunho já existe). O arquivo integral fica como checkpoint/backup.
5. Catálogos fora da conta, com migração dos IDs nativos já referenciados.
6. Trocar a lista fixa de versões do validador por um `schemaVersion` do arquivo (uma migration por mudança de formato, não por release).
