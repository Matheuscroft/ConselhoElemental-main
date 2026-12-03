---
title: "ADR-005: Sincronização por registro (item 10)"
date: "2026-12-02"
status: "Aceito — Matheus, 02/12/2026"
---

# ADR-005: Sincronização por registro

## Contexto

Hoje cada conta guarda **um arquivo** (`progress_private.account_state.archive`, formato 2) com todo o progresso. Cada salvamento manda o arquivo inteiro; quando dois aparelhos mexem ao mesmo tempo, o app baixa o arquivo do outro, junta os dois contra a última versão comum (`src/lib/backup/account-merge.ts`) e manda o resultado de volta (`account-live-sync.ts`).

Funciona, mas tem limites:

- envio e conflito são sempre do arquivo inteiro, mesmo para uma mudança num item só;
- o servidor não sabe o que tem dentro (não dá para consultar, contar ou montar painéis);
- a hora de cada mudança vem do relógio do aparelho;
- os nomes no arquivo são os antigos (`tasks`, `habits`, cópias dentro de jornadas), não os do modelo aprovado em [00-Entidades](../01-Domain-Core/00-Entidades.md).

Depois do recomeço limpo (02/12/2026) as contas estão praticamente vazias. É o momento mais barato para trocar a estrutura: não há progresso antigo para converter.

## Decisão proposta

**Uma linha por registro, em tabelas com os nomes do modelo canônico, sincronizadas por envio do que mudou e leitura por cursor.** O arquivo único sai.

### 1. Tabelas (schema `progress_sync`)

| Tabela | Uma linha por | Vem de (hoje) |
|---|---|---|
| `actions` | encargo, ciclo ou passo (`kind`, `parent_id`, `step_type`) | `tasks`, `habits` e seus passos aninhados |
| `goals` | jornada, grande obra ou missão (`kind`, `parent_id`) | `quests`, `projects`, missões |
| `goal_items` | vínculo objetivo → item, com ordem | as cópias dentro de jornadas e obras |
| `sequences` | sequência de ciclos (`kind`: `rotation`) | `cycleSequences`, `commitments` |
| `sequence_items` | membro de uma sequência, com ordem | `sequenceMemberships` |
| `events` | o que foi executado (livro-razão do XP) | `events` do formato 2 |
| `drafts` | rascunho da Forja | `drafts` |
| `custom_areas` | área ou subárea criada pela pessoa | `customAreas`, `customSubareas` |
| `profile` | uma linha por conta: personagem e onboarding | `user`, `onboarding` |
| `workout_exercises` | exercício criado pela pessoa | `customExercises` |
| `workout_templates` | treino montado | `templates` |
| `workout_sessions` | treino feito, check-in em andamento e sessão ativa (`status`) | `nativeHistory`, `nativeCheckins`, `activeNativeSession` |
| `body_measurements` | medida do corpo | `bodyMeasurements` |
| `workout_ratings` | avaliação de um treino | `ratings` |

Colunas comuns a todas:

```sql
user_id    uuid        not null references auth.users on delete cascade,
id         text        not null,              -- gerado no aparelho (o mesmo id de hoje)
rev        bigint      not null,              -- contador do servidor, sobe a cada escrita da conta
updated_at timestamptz not null default now(),-- hora do servidor, não do aparelho
deleted_at timestamptz,                       -- exclusão vira marca, para chegar aos outros aparelhos
data       jsonb       not null,              -- o resto do registro
primary key (user_id, id)
```

Cada tabela tem, além dessas, só as colunas que servem para consultar ou garantir regra (`kind`, `parent_id`, `subject_id`, datas). O resto fica em `data`, validado por tamanho e campos obrigatórios. O catálogo de exercícios, as áreas padrão e as modalidades continuam no código, fora da conta.

Na etapa 1 (`src/lib/sync/records.ts`), os nomes das tabelas e das colunas são os do modelo, e o `data` de cada linha é o registro com os campos que o app usa hoje (`name`/`title`, `areaPrimaryId`…). Trocar esses campos pelos do modelo é a troca de nomes internos da etapa 6, feita no adaptador.

Uma regra que hoje é feita no aparelho passa a ser garantida pelo banco: **um ciclo, um dia, uma conclusão**. Isso é um índice único em `events (user_id, subject_id, dia)` para conclusões de ciclo. Se dois aparelhos concluírem o mesmo ciclo no mesmo dia, o segundo envio é recusado e aquele aparelho descarta a sua conclusão. O XP acompanha sozinho, porque é a soma dos eventos. É a mesma regra decidida por Matheus em 30/11; só muda o lugar onde é garantida.

### 2. Acesso

As tabelas ficam com RLS ligado (`user_id = auth.uid()`). Toda escrita passa por duas funções; o app não grava direto nas tabelas.

- **`sync_push(operation_id, changes)`**: recebe uma lista de mudanças (`tabela`, `id`, `base_rev`, `data` ou exclusão).
  - Aplica tudo numa transação só.
  - Uma linha cujo `rev` atual difere do `base_rev` do aparelho volta como **conflito**, com a versão atual. As outras são gravadas.
  - Um `operation_id` repetido devolve o mesmo resultado; reenviar depois de uma queda de conexão não duplica nada.
- **`sync_pull(since_rev, limit)`**: devolve as linhas com `rev > since_rev`, em ordem, com o novo cursor. Exclusões também vêm, como marca.

### 3. O aparelho

- **Fronteira de conversão.** Os stores continuam como estão. Um adaptador puro converte stores ⇄ linhas: a leitura já existe (`src/lib/domain/canonical.ts`) e falta a escrita. Ida e volta precisam devolver os mesmos bytes; um teste garante isso.
- **Base.** Em vez de guardar o último arquivo comum, o aparelho guarda no IndexedDB a última versão confirmada de cada linha e o cursor.
- **Enviar.** O que mudou é a diferença entre os stores atuais e a base. Vai só isso.
- **Receber.** As linhas novas entram nos stores pelo adaptador.
- **Conflito numa linha.** A mesma junção de hoje, só que dentro da linha: campo a campo contra a base daquela linha. Se algo foi excluído de um lado e editado do outro, a edição fica. Depois disso, reenvia.
- **Eventos.** Só são criados (ou apagados ao desfazer); nunca editados. Por isso, nunca dão conflito.
- **Sem internet.** Tudo continua no aparelho e vai quando a conexão voltar, como hoje.
- **Cópia exportada.** O arquivo para guardar ou importar continua no formato 2, montado a partir dos stores. Não muda.

### 4. O que sai

- `progress_private.account_state` e `account_receipts`;
- as funções de leitura, escrita e validação do arquivo (`read_account`, `commit_account`, `validate_archive`);
- `account-live-sync.ts`, que dá lugar ao motor novo;
- o consentimento `allProfilesConfirmed`, que só existe no protocolo do arquivo. Com isso o item D.8 do backlog se resolve sozinho.

## Etapas

Cada etapa é testada e publicada sozinha.

1. **Adaptador de duas vias (só código, sem efeito para quem usa).** Stores → linhas e linhas → stores, puros, com teste de ida e volta byte a byte sobre progresso realista: passos aninhados, jornadas com vínculos, sequências, treinos, eventos.
2. **Tabelas e funções no servidor.** Migração nova, testada no banco de teste (`tests/backup/load-account-db.mjs`). Testes: isolamento entre contas, reenvio idempotente, conflito por linha, uma conclusão por ciclo por dia, cursor, exclusão. **O SQL é mostrado a Matheus antes de aplicar.** Ninguém usa as tabelas ainda.
3. **Motor novo no app.** Envio, leitura por cursor e conflito por linha. Testes com dois aparelhos simulados: edições offline dos dois lados convergem, exclusões propagam, o mesmo ciclo no mesmo dia conta uma vez.
4. **Virada.** Na primeira abertura da versão nova, o aparelho envia o que tem como linhas, uma vez, e passa a usar só o motor novo. Depois vem o teste em aparelhos reais: celular e notebook, os dois sem internet, editando, e depois reconectando.
5. **Limpeza.** Migração que remove o arquivo único, suas funções e o consentimento antigo, depois que os aparelhos de Matheus e Fábio tiverem aberto a versão nova.
6. **Depois, opcional** (02/12/2026: feitos o aviso e as posições espaçadas; o resto segue em aberto):
   - aviso em tempo real: feito por *broadcast* privado (`sync:<conta>`), enviado pelo próprio `sync_push`, só com a revisão; o app então chama `sync_pull`. Não usa a escuta de tabelas do Realtime, que exigiria abrir leitura direta das tabelas;
   - posições espaçadas: cada linha mantém sua posição quando a ordem permite, e um item novo não reenvia os seguintes;
   - progresso dos stores no IndexedDB (adiado: o progresso medido é pequeno);
   - troca dos nomes internos dos stores (`tasks`/`habits`) pelos do modelo. Com o adaptador no meio, essa troca não mexe mais no servidor.

## Decisões de Matheus (aprovadas em 02/12/2026: "Sim, aprovo")

1. **Nomes canônicos no banco desde já**, com o adaptador fazendo a ponte para os stores (recomendado), ou tabelas com os nomes atuais e renomear depois (seria uma segunda migração, já com dados).
2. **A lista de tabelas acima.** Em especial: `profile` numa linha só, e as três situações de treino numa tabela só, com `status`.
3. **A regra de conflito:** campo a campo dentro do registro, com a edição vencendo a exclusão, como hoje.
4. **A virada sem compatibilidade:** quem abrir a versão nova envia o que tem uma vez, e versões antigas do app param de sincronizar (o aviso "Atualizar" resolve).

## Consequências

- Envio menor e conflito restrito ao item que dois aparelhos mexeram.
- Hora do servidor em cada mudança.
- Dados consultáveis para painéis e estatísticas.
- Uma regra de XP garantida pelo banco.
- É a mudança mais delicada que sobrou, porque mexe em como o progresso é salvo, lido e juntado. Por isso vai em etapas, cada uma com testes, e o arquivo único só sai depois do teste em aparelhos reais.
