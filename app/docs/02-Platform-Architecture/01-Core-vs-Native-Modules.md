---
title: "Platform Architecture: Core Engine vs. Módulos Nativos"
version: "3.0"
date: "2026-10-09"
status: "Canonical — Padrão Adapter e Módulos Nativos"
---

# 01. Core Engine vs. Módulos Nativos Específicos

Documenta o padrão **Adapter** que separa o motor genérico de listas e pontuação (Core Engine) das experiências especializadas dos Módulos Nativos, incluindo Grimório (leitura), Módulo de Treino (atividade física) e Diário de Sonhos. A Forja é a inbox de Rascunhos e triagem; não é um módulo de treino.

Convenções de persistência: tabelas `snake_case` no plural; modelos TypeScript `PascalCase` no singular; colunas e propriedades JSON `snake_case`. Todo ID/FK, inclusive `source_ref_id`, é UUID v4 representado como string; IDs numéricos sequenciais são proibidos nas tabelas de domínio.

---

## 1. Por que essa separação existe

O Core Engine (banco de dados, entidades macro, árvore `actions`, Motor de Pontuação e Lista Diária) é **agnóstico de domínio nativo**: conhece `ACTION`/`HABIT` na raiz e `semantic_type` (`VALUABLE`/`VALUELESS`/`NOTE`) nos descendentes recursivos de `actions`. Não existe tabela `action_items`. O Core não sabe o que é "uma página de livro" ou "uma série de treino".

Módulos Nativos, por outro lado, têm **modelos de domínio próprios**: o Grimório acompanha progresso por página/capítulo, o Módulo de Treino calcula volume de treino e o Diário de Sonhos acompanha registros de sonhos. Essa lógica **não pertence ao Core**. O módulo transforma sua métrica em dados consolidados compatíveis com o contrato de injeção; o Core permanece responsável pelo cálculo canônico de pontos e Prana.

A ponte entre os dois mundos é o padrão **Adapter**, já parcialmente formalizado pela interface `IActionLike` do domínio.

### Definição de Módulo Nativo

Um **Módulo Nativo não é uma entidade de domínio alienígena ou independente**. É uma experiência funcional encapsulada sobre uma ou mais **Áreas** do sistema: apresenta UI especializada, fluxo de planejamento próprio e lógica de domínio adequada à atividade, mas classifica seus resultados usando as áreas, elementos e entidades estruturais do Core.

| Módulo | Área(s) de referência | Elemento(s) | Exemplo de especialização |
|---|---|---|---|
| **Grimório** | Leitura & Conteúdo (`area-leitura-conteudo`) | Ar | Planejamento de livros, sessões e progresso por páginas/capítulos. |
| **Módulo de Treino** | Saúde Física (`area-saude-fisica`, Terra) e Alta Performance (`area-alta-performance`, Fogo), conforme o foco definido pelo usuário | Terra e Fogo | Planejamento de exercícios, séries, repetições e carga. |
| **Hidratação** | Nutrição › Hidratação (`area-nutricao`, `sub-nutricao-hidratacao`) e, com 30%, Fonte › Beber água (`area-fonte`, `sub-fonte-beber`) | Terra e Água | Recipientes, registro por volume e meta diária calculada. Ver "Módulo de Hidratação" abaixo. |
| **Botica** (proposto, 05/12/2026; ainda não implementado) | Por item: Saúde Física › Medicamentos e tratamentos (subárea nova), Nutrição › Suplementação, Saúde Física › Saúde da pele, ou outra escolhida | Terra | Remédios, suplementos e cuidados: doses por horário, estoque calculado. Ver "Módulo Botica" abaixo. |
| **Maré** (proposto, 09/12/2026; ainda não implementado) | Emoções & Saúde Mental › Humor e emoções (`area-emocoes`, `sub-emocoes-humor`, subárea nova) | Água | Check-in de humor (régua de 7 degraus) e emoções, motivos e nota; ciclo opcional. Ver [ADR-007](../04-ADRs/ADR-007-Modulo-Mare.md). |
| **Alimentação** (proposto, 10/12/2026; ainda não implementado) | Nutrição › Alimentação saudável (`area-nutricao`, `sub-nutricao-alimentacao-saudavel`) | Terra | Registro por refeição com TACO, despensa pelo rótulo, código de barras, foto do rótulo e receitas; perfil corporal e metas de kcal e macros; ciclo pelo dia registrado. Ver [ADR-011](../04-ADRs/ADR-011-Modulo-Alimentacao.md). |

O módulo pode manter seus próprios dados operacionais (por exemplo, catálogo de livros ou séries e repetições), mas a atividade que participa da gamificação deve ser representada no Core por uma `Action` ou `Habit` com uma ou mais áreas válidas. O módulo não cria um novo Elemento nem uma entidade estrutural paralela para substituir `Action`/`Habit`.

O vínculo entre módulo e Área define contexto e experiência de planejamento; não altera as regras de pontuação. A área primária continua sujeita à distribuição multiárea do Core, e efeitos de Ressonância Elemental são calculados separadamente conforme [02-Motor-de-Pontuacao-e-Energia.md](../01-Domain-Core/02-Motor-de-Pontuacao-e-Energia.md).

### Planejamento nativo e ativação explícita no Core

O Módulo Nativo separa dois ambientes. **Planejamento** é a biblioteca interna de blueprints reutilizáveis; **Execução** é a ocorrência ativada no Core e exibida na Lista Diária/Ciclos. Criar ou editar conteúdo na biblioteca nunca gera ocorrências ou recompensas automaticamente. Sequências de planejamento são persistidas no Core, mas ficam ocultas da rotina. A ponte só é acionada por uma escolha explícita do usuário: executar agora, agendar, enviar para recorrência ou ativar uma sequência.

#### Glossário do Módulo de Treino

- **Modalidade**: classificação nativa do catálogo — por exemplo, Yoga, Calistenia ou Musculação. Não é uma `Area` do Core nem cria uma subárea elemental; o vínculo com áreas válidas é escolhido ao ativar a atividade.
- **`Exercise` (catálogo)**: referência reutilizável com instruções, mídia e valores sugeridos. É conteúdo de consulta; executar não altera o exercício de catálogo.
- **`WorkoutExercise<'planned'>` / `WorkoutExercise<'executed'>`**: instância de um exercício dentro de um plano ou sessão. Guarda snapshot identificável do exercício e agrega as séries configuradas ou realizadas.
- **`WorkoutSet`**: uma série. Pode registrar repetições dinâmicas ou duração/isometria, carga, conclusão e, no planejamento, valores-alvo. Séries puladas ou não concluídas não integram o volume executado.
- **`WorkoutTemplate` (treino)**: blueprint ordenado de instâncias planejadas de exercícios na biblioteca do módulo. Sua existência não cria uma `Action` ou `Habit`.
- **`WorkoutSequence` (sequência)**: visão de compatibilidade da entidade compartilhada `CycleSequence`/`HabitRotation`, com referências ordenadas a templates e restrição WORKOUT. O estado PLANNING mantém a sequência na biblioteca sem ocorrências.
- **`WorkoutSession` (execução nativa)**: snapshot dos exercícios e séries realmente registrados. `templateId` é opcional: sua ausência representa uma sessão avulsa, sem template. Catálogo e plano permanecem preservados.

#### Ativação solicitada e entidade estrutural

| Ação explícita do usuário | Resultado no Core | Efeito |
|---|---|---|
| Executar agora ou agendar um treino para uma data | `Action`, `lifecycle_type = 'ACTION'` | Uma ocorrência na data escolhida. O template continua reutilizável após a execução. |
| Enviar um treino para frequência regular | `Action`, `lifecycle_type = 'HABIT'` | O Core define e mantém a recorrência; o módulo mantém o template e seus dados ricos. |
| Ativar uma sequência | `HabitRotation` e um `Habit` vinculado para cada template ordenado | Ciclos aplica agenda, membro corrente e avanço da rotação. A sequência já existe no Core em planejamento; a ativação mantém seu ID e cria os hábitos vinculados apenas na primeira ativação. |

O Adapter mantém a relação entre o blueprint nativo e a entidade ativada no Core. Para treino, `source_module = 'modulo_treino'`. Na Action avulsa criada ao concluir uma sessão, `source_ref_id = session.id`; o vínculo ao blueprint permanece em `session.templateId`. Para ativação recorrente/agendada, a referência de planejamento deve permanecer separada da correlação de execução. IDs de template, sessão e entidade Core são UUID v4 distintos. O contrato de persistência/API precisa conservar essas relações sem sobrescrever a referência de planejamento.

#### Execução e consolidação

Uma sessão iniciada a partir de treino agendado conclui a ocorrência Core já vinculada; não cria uma segunda `Action`. A execução avulsa, sem template, também pode ser registrada. Nesse caso, concluir a sessão é a ativação explícita daquela ocorrência: o Adapter cria/resolve uma `Action` única para a data e registra um único `ExecutionLog` no Core. Nunca se cria um `Habit` por inferência de uma execução isolada.

O módulo guarda os detalhes nativos — exercícios, séries, repetições, duração/isometria e carga — e consolida somente séries efetivamente concluídas em ER e `base_value`, conforme [02-Motor-de-Pontuacao-e-Energia.md](../01-Domain-Core/02-Motor-de-Pontuacao-e-Energia.md#5-módulo-de-treino-equivalentes-de-repetição). Uma sessão completa produz exatamente um `ExecutionLog` no Core, não um por exercício ou série. O Core permanece responsável por pontuação, Prana, recorrência, data de execução e idempotência. A execução na Lista Diária/Ciclos e o histórico do módulo referenciam a mesma sessão, sem duplicar conclusão ou recompensa.

Templates e sequências permanecem na biblioteca ao ativar ou concluir um vínculo. Desativar/remover um vínculo do Core não apaga os blueprints nem as sessões do módulo.

Quando uma Action única originada de um Template é ignorada, o usuário pode escolher Snooze para alterar seu `due_date`; a política padrão de Snooze/Rollover e a exceção de Skip para ocorrências de Módulos Nativos estão em [03-A-Lista-Diaria.md](./03-A-Lista-Diaria.md).

### Planejamento de duração, esforço e feedback de Fitness

O template mantém esforço global opcional (1–5) e duração estimada em modo automático ou override manual. Formulários novos sugerem esforço 3; dados sem esforço explícito mantêm padrão Core 1. O autoestimador usa 4 segundos por repetição dinâmica, duração exata de séries por tempo, descansos e 60 segundos de transição após o primeiro exercício. Trata-se de heurística de planejamento, não medição clínica. Fórmula, arredondamento e hipótese de presença do preview estão nas seções 5.4 e 5.5 de [02-Motor-de-Pontuacao-e-Energia.md](../01-Domain-Core/02-Motor-de-Pontuacao-e-Energia.md).

Iniciar a sessão copia o esforço para o snapshot nativo. Na conclusão, o Adapter transmite o esforço e a duração real ao Core, junto com o base_value consolidado; no modo LIVE, duração estimada nunca substitui duração medida. No registro CHECKIN explícito, o usuário declara o cumprimento do planejamento; tempo declarado é identificado separadamente e não representa medição. O preview e o despacho compartilham multiplicadores e teto do Core; preview assume presença ×1.5, enquanto o despacho calcula presença pela faixa real. A biblioteca continua inerte: calcular preview não cria Action/Habit/ExecutionLog ou recompensa. Cards de histórico e modal de conclusão obtêm XP exclusivamente do log canônico, com destaque verde Terra 🌿 e ER secundário. Registros anteriores não são recalculados.

### Classificação de Rascunhos e Adapter de domínio

Quando Quick Edit ou Wizard classifica um Rascunho e atribui uma área controlada por um Módulo Nativo, o Dispatcher deve encaminhar o usuário ao modal especializado desse módulo. Também se aplica a edições de entidades criadas contextualmente. A seleção de área é o gatilho de roteamento; o modal coleta os dados ricos e validações de domínio.

Essa transição não cria um tipo estrutural paralelo no Core. O resultado continua sendo uma `Action` ou `Habit` de acordo com o ciclo de vida escolhido. Dados específicos (por exemplo, séries, repetições e carga) são persistidos nas tabelas isoladas do Módulo de Treino. O Adapter então devolve ao Core a entidade estrutural atualizada, preenchendo `source_module`, `source_ref_id` e o `base_value` fracionário calculado pelo módulo (no Treino, a partir de ER). O Core conserva a autoridade sobre pontuação, Prana, recorrência e exibição na Lista Diária.

```text
Rascunho genérico → usuário escolhe área controlada → Dispatcher abre modal nativo
                 → módulo persiste dados ricos → Adapter atualiza Action/Habit no Core
                 → Core recebe source_module + source_ref_id + base_value
```

---

## 2. O Padrão Adapter

```
┌──────────────────────────────────────────────────────────┐
│                     MÓDULOS NATIVOS                        │
│         (interfaces ricas, matemática própria)             │
├──────────────────────────────────────────────────────────┤
│   Grimório (Leitura)   │ Módulo de Treino  │  Diário de   │
│   • páginas lidas      │ • séries/reps     │  Sonhos      │
│   • progresso/capítulo │ • carga/volume    │  • lucidez   │
│   • base_value derivado│ • ER × 0.10       │  • temas     │
│                        │     por repetição  │  recorrentes │
└───────────┬────────────┴─────────┬──────────┴──────┬───────┘
            │                      │                 │
            │   injeta ACTION/HABIT consolidado       │
            │   (via adapter, formato IActionLike)    │
            ▼                      ▼                 ▼
┌──────────────────────────────────────────────────────────┐
│                        CORE ENGINE                          │
│   • Executáveis: `actions` (ACTION/HABIT)                    │
│   • Árvore de passos: `actions.parent_id`                    │
│   • Agregadores: `projects`, `quests`, `missions`            │
│   • Motor de Pontuação (base/planned/executed)               │
│   • Lista Diária (funil agnóstico)                            │
│   • Não sabe nada sobre "páginas" ou "séries" — só vê         │
│     um ACTION/HABIT com base_value, effort_level, área.       │
└──────────────────────────────────────────────────────────┘
```

### Responsabilidades do Core Engine
- Persistência da árvore Action/Habit em `actions`, agregadores em `projects`/`quests`/`missions` e histórico de `ExecutionLog`.
- Data Migration Service para conversões entre naturezas, com migração transacional de árvore, associações e referências históricas conforme [01-Hierarquia-e-Tipos.md](../01-Domain-Core/01-Hierarquia-e-Tipos.md#4-conversão-de-entidades-data-migration-service). Esse serviço pertence ao Core e não deve ser implementado como lógica de Adapter de Módulo Nativo.
- Motor de Pontuação e Energia (fórmulas de [02-Motor-de-Pontuacao-e-Energia.md](../01-Domain-Core/02-Motor-de-Pontuacao-e-Energia.md)).
- Lista Diária como funil de exibição (ver [03-A-Lista-Diaria.md](./03-A-Lista-Diaria.md)).
- Nunca conhece a lógica de domínio de nenhum Módulo Nativo.

### Responsabilidades de um Módulo Nativo
- UI e fluxo especializados (tela de leitura, tela de treino, diário de sonhos).
- Cálculo de progresso específico do domínio (páginas, séries, lucidez).
- Tradução do progresso interno em uma ou mais instâncias consolidadas de `ACTION` ou `HABIT` — usando `base_value` fracionário quando fizer sentido. Para o Módulo de Treino, a conversão normativa é por Equivalentes de Repetição (ER), conforme [02-Motor-de-Pontuacao-e-Energia.md](../01-Domain-Core/02-Motor-de-Pontuacao-e-Energia.md#5-módulo-de-treino-equivalentes-de-repetição).
- O Módulo de Treino permite encaminhar o treino consolidado à aba Ciclos como Hábito recorrente ou membro de uma `HabitRotation`; a recorrência e o ponteiro da rotação pertencem ao Core, não ao módulo de treino.
- Assinatura de eventos vindos do Core (ver seção 4) para atualizar seu próprio estado interno quando o usuário interage a partir da Lista Diária.

---

## 3. Contrato de Injeção (Adapter Interface)

O contrato reaproveita a interface `IActionLike` já definida no domínio — módulos nativos **produzem** objetos compatíveis com ela; o Core **consome** sem conhecer a origem.

```typescript
interface IActionLike {
  id: string;                         // UUID v4 textual
  lifecycle_type: 'ACTION' | 'HABIT' | null; // null em descendentes
  parent_id: string | null;          // UUID v4; null somente para raiz
  semantic_type: 'VALUABLE' | 'VALUELESS' | 'NOTE' | null; // preenchido nos descendentes
  project_id?: string | null;         // UUID v4 textual
  quest_id?: string | null;           // UUID v4 textual; use vínculo N:N se compartilhada
  mission_id?: string | null;         // UUID v4 textual
  title: string;
  description?: string;
  area_id: string | null;          // UUID v4 textual
  display_order: number;
  time: number;                 // minutos (planejado ou executado)
  score: number;                 // base_value consolidado (pode ser fracionário)
  completed: boolean;
  children: IActionLike[];            // projeção recursiva de actions.parent_id
  source_module?: NativeModuleId;    // NOVO: identifica o módulo de origem
  source_ref_id?: string;            // UUID v4 textual do registro interno do módulo
}

type NativeModuleId = 'grimorio' | 'modulo_treino' | 'diario_de_sonhos';
```

### Exemplo: Grimório (Leitura) injeta uma Action consolidada

```typescript
// Módulo Grimório calcula: usuário leu 32 páginas hoje no livro X
function buildDailyReadingAction(session: ReadingSession): IActionLike {
  return {
    id: uuid_v4(),
    lifecycle_type: 'ACTION',
    title: `Leitura: ${session.bookTitle} (${session.pagesRead} páginas)`,
    area_id: session.area_id, // UUID v4 da área de Leitura & Conteúdo
    display_order: 0,
    time: session.minutesSpent,
    score: session.pagesRead * 0.1,   // base_value fracionário (Motor de Pontuação, seç. 1)
    completed: true,
    parent_id: null,
    semantic_type: null,
    children: [],
    source_module: 'grimorio',
    source_ref_id: session.id, // UUID v4 textual
  };
}
```

O Core recebe esse objeto, normaliza-o para `Action`/`ExecutionLog` e o processa com **as mesmas fórmulas** de qualquer outro item — o Core não sabe (nem precisa saber) que a origem foi uma sessão de leitura.

---

## 4. Fluxo de Sincronização Inversa (Core → Módulo)

Quando o usuário interage com o item **a partir da Lista Diária** (ex.: conclui uma sessão consolidada pelo Módulo de Treino), o Core avisa o módulo de origem para que atualize seu estado de domínio. Este fluxo é detalhado em [03-A-Lista-Diaria.md](./03-A-Lista-Diaria.md) (seção "Webhook de Retorno").

```
[Usuário dá check na Lista Diária]
        ↓
[Core marca ExecutionLog + dispara evento]
        ↓
[Evento: { source_module: 'modulo_treino', source_ref_id: '...', completed_at }]
        ↓
[Módulo de Treino escuta o evento e atualiza seu histórico interno de sessão]
```

---

### Módulo de Hidratação (fase 1, 04/12/2026)

Rota `/hidratacao`, aberta pela subárea Hidratação (Terra › Nutrição) e pelo cartão do ciclo em Ciclos. Código: `src/lib/hidratacao/meta.ts` (regras puras), `src/stores/app/hydration.ts` (ações do módulo), `src/pages/Hidratacao.tsx`.

- **Onde ficam os dados.** Recipientes e perfil da meta em `user.hydration` (vai na linha `profile` da sincronização por registro; recipientes se juntam por id). Os registros de água são os `dailyEntries` do ciclo do módulo, com `quantity` em ml e `vesselId` (ausente num valor livre, digitado em "Outro valor" para parte de uma garrafa ou um copo fora da lista; vale a mesma faixa de volume dos recipientes, 20 a 2000 ml, e conta para a meta igual) e `target`, a meta daquele dia em ml (desde 04/12/2026; a meta de um dia é a do último registro dele, mudar a meta reescreve só os registros de hoje e lançar num dia passado usa a meta daquele dia): o mesmo contador diário dos Ciclos, sem persistência paralela e sem migração no servidor.
- **Bebidas e modos (04/12/2026, aprovado antes de publicar).** O catálogo é `src/lib/hidratacao/bebidas.ts` (água, café, chá, água com gás, suco de laranja ou de limão, matcha latte, leite). `quantity` guarda o que conta para a meta (volume × fator da bebida: café 0,98, suco de laranja 0,88, suco de limão 0,9, leite e matcha 0,9, demais 1). Outra bebida que não a água guarda também `drinkId` e `drinkVolumeMl`; um modo de servir diferente do usual da bebida guarda `drinkMode` (`frio`, `ambiente`, `quente`). A caneca fica com o café e o chá: recipientes do tipo `caneca` não aparecem na água (continuam salvos, para nomear registros antigos). Os três campos são opcionais e registros antigos seguem válidos. Como outras bebidas passam a contar, o ciclo (e o XP de ciclo concluído) pode ser alcançado com elas; fatores e cafeína/kcal são médias de bem-estar.
- **O ciclo.** Um `HABIT` diário com `sourceModule: 'modulo_hidratacao'`, criado no primeiro registro, em `area-nutricao`/`sub-nutricao-hidratacao`, esforço 1. A meta do dia é o `dailyTracking.target`. Alcançar a meta conclui o ciclo daquele dia pela conclusão comum de ciclo; desfazer um registro e ficar abaixo dela desfaz a conclusão. Mudar a meta para baixo conclui se o que já foi bebido alcança a nova meta; nunca tira uma conclusão. Os Ciclos não reconfiguram a meta dele. Ele fica fora da Harmonia do dia (regra B, Matheus, 04/12/2026; [02-Motor-de-Pontuacao-e-Energia.md](../01-Domain-Core/02-Motor-de-Pontuacao-e-Energia.md) §9.3): beber menos que a meta não impede o dia Impecável. A página mostra a hora em que a meta foi alcançada, marca o registro que a cruzou e quanto o dia passou dela; registrar acima da meta é livre.
- **O histórico (Matheus, 24/12/2026).** Na folha "Sua água": barras dos últimos 7 ou 30 dias, lidas dos mesmos registros (`src/lib/hidratacao/historico.ts`, puro), cada uma com a meta que valeu no dia; dia sem meta salva usa a atual. A média conta só os dias anotados. Lança-se e desfaz-se em hoje e nos 7 dias anteriores, desde o início do ciclo; antes disso é só leitura. O registro de um dia passado guarda a hora em que foi feito e aparece como "Lançado depois". Concluir e desfazer seguem a regra do dia em Ciclos.
- **O cartão nos Ciclos (Matheus, 07/12/2026).** O cartão do ciclo do módulo enche como um copo e registra ali mesmo (três recipientes mais usados, valor livre, desfazer o último), nos mesmos `dailyEntries` da página. Marcar o checkbox significa ter bebido o que faltava: o app lança essa diferença (`fromCheck: true`, em partes de até 2000 ml) e conclui o ciclo; esses lançamentos não contam no aviso de 1 L por hora. Desmarcar apaga os lançamentos da marcação; se os goles registrados à mão ainda alcançam a meta, os mais recentes saem até ficar abaixo dela, só com confirmação. O cartão não tem "Executar". Um segundo ciclo de Hidratação vindo de outro aparelho segue comum.
- **Pontuação e Prana.** O XP é o de qualquer ciclo concluído, dividido pela regra comum de áreas (Matheus, 23/12/2026): 70% em Terra › Nutrição › Hidratação e 30% em Água › Fonte › Beber água, com o mesmo total (de 5, 3,5 e 1,5). O ciclo de antes ganha a segunda área no primeiro registro novo; conclusões antigas não mudam, e as áreas que a pessoa trocou à mão ficam. O Prana não muda. Prana da Água (por volume, Ushapan, espaçamento, secura no fechamento do dia) é a fase 3 e depende de aprovação de Matheus em ADR próprio.
- **Meta.** 35 ml/kg limitados a 1,5–4 L (2 L sem peso informado), +10%/+20% para clima quente/muito quente, +300 ml gestação, +700 ml amamentação (EFSA), teto de 5 L; meta manual de 0,5 a 6 L substitui o cálculo. Aviso quando a última hora passa de 1 L. É estimativa de bem-estar; a tela diz que não substitui orientação médica.
- **Dependência.** O módulo chama as ações do Core (`addHabit`, `recordHabitQuantity`, `completeHabit`, `uncompleteHabit`); o Core não importa o módulo.

### Módulo Repouso (sono, fase 1, 10/12/2026)

Decisões e desenho em [ADR-010](../04-ADRs/ADR-010-Modulo-Sono.md). Os registros (noite e cochilo) são do módulo (`sleepEntries`, tabela `sleep_entries`); a meta e a data de nascimento ficam em `user.repouso`. O ciclo opcional "Sono da noite" (`modulo_sono`) é o único caminho dos pontos.

**Padrões (24/12/2026).** `src/lib/repouso/padroes.ts` só lê: compara dias com noite na meta e com noite curta usando Maré, Ofício, Treino, Hidratação e os sonhos, com 3 dias no mínimo de cada lado. O Ofício usa a mesma conta (`trabalhoDepoisDoSono`). O arquivo exportado (`exportar.ts`) só leva notas e sonhos se a pessoa marcar.

### Módulo Caldeirão (alimentação, fase 1, 10/12/2026)

Decisões e desenho em [ADR-011](../04-ADRs/ADR-011-Modulo-Alimentacao.md). O diário (`foodEntries`, tabela `food_entries`) e a despensa (`pantryFoods`, tabela `pantry_foods`) são do módulo; perfil, refeições e favoritos ficam em `user.alimentacao`. O peso e as medidas moram no Treino (`bodyMeasurements`), e a Hidratação lê o peso dali. A TACO é um arquivo estático do app (`public/dados/taco.json`, fonte NEPA/Unicamp citada na tela). O ciclo opcional "Sustento do dia" (`modulo_alimentacao`) é o único caminho dos pontos. Receitas são alimentos da despensa com os ingredientes guardados; refeições salvas ficam em `user.alimentacao`. Só o código de barras vai ao Open Food Facts; foto do rótulo e descrição vão à função `caldeirao-ler`, que só propõe: os valores nutricionais vêm do rótulo, da despensa ou da TACO. A leitura por IA está desligada na tela por ora. Um suplemento da Botica pode apontar para um alimento ou refeição daqui (`item.mesa`); a dose só abre a pergunta, e o lançamento guarda `dose` para ser desfeito junto.

### Módulo Botica (fase 1 em implementação, 05/12/2026)

Desenho combinado com Matheus em 05/12/2026; backlog em [PENDENCIAS.md](../PENDENCIAS.md), seção H. Segue o caminho da Hidratação: um módulo, um ciclo comum por item, registros do dia no próprio ciclo. Código: `src/lib/botica/itens.ts` (regras puras), `src/stores/app/botica.ts` (ações), `src/pages/Botica.tsx`. A visão Horário (uma linha por dose) e a escolha de área no cadastro existem. Entre aparelhos, `user.botica` viaja na linha do perfil, mas a sincronização (três vias, `account-merge.ts`) junta por id as listas de itens, compras, usos e pulos, e as doses tomadas são `dailyEntries` do ciclo (eventos, por id); não precisa de tabela nem migração nova. Dois aparelhos que lançam offline ficam com tudo; um item editado nos dois no mesmo campo fica com o valor do lado preferido (`updatedAt` mais novo, senão este aparelho). Dois "Ajustar estoque" simultâneos somam os dois ajustes.

- **Um módulo para tudo.** Remédio, suplemento e cuidado (tópico, higiene) ficam juntos na Botica; a categoria só filtra a tela e sugere a área. Cada item tem sua área/subárea, e é por ela que aparece nos Pilares e na visão Elementos dos Ciclos. Áreas padrão propostas: remédio → `area-saude-fisica` › subárea nova "Medicamentos e tratamentos"; suplemento → `area-nutricao` › `sub-nutricao-suplementacao`; cuidado → `area-saude-fisica` › `sub-saude-fisica-pele`. Conferir como uma subárea nova chega às contas existentes.
- **O item.** Nome que a pessoa usa e princípio ativo/genérico (busca pelos dois), concentração, forma (comprimido, cápsula, líquido, gotas, spray, inalador, pó, sachê, creme/pomada, gel, shampoo, colírio, adesivo, injeção), unidade da dose dada pela forma (unidade com ½, gotas, ml, g/medida, aplicação), instruções curtas, observação. Fase 2: aparência (formato e uma ou duas cores). Guardado no perfil, como `user.hydration`, com itens, horários e compras juntados por id na sincronização por registro.
- **Agenda.** Frequência do Core (`recurrenceType`/`recurrenceConfig`, incluindo "a cada X dias", item G.3, e `until` para o fim do tratamento; duração vira data final). Os horários e a dose de cada horário moram no item; o `recurrenceConfig.time` do ciclo leva o primeiro horário, para ordenar. **Dias de pausa (24/12/2026):** `onDays` e `restDays` no `recurrenceConfig`, contados de `restAnchor` (o primeiro dia da cartela atual, que pode ser antes do início no app). Quem decide é `recurrenceMatchesDate`, então Ciclos, Harmonia, sequência, avisos e recados veem a mesma pausa; vale só em `DAILY` e `WEEKLY`, e só a Botica a oferece. Um aparelho na versão anterior mostra doses nos dias de pausa até atualizar. **De N em N horas** é só preenchimento no cadastro (`horariosACada`): o item guarda os horários, não o intervalo. **Dose por fase (24/12/2026):** `fases` no item (`src/lib/botica/fases.ts`), cada uma com o dia em que começa e a dose por horário; `horarios` guarda a primeira dose. Quem precisa da dose de um dia lê `horariosNoDia`, nunca `item.horarios`. O número de doses do dia não muda, então alvo e pontos do ciclo também não. Com fases ou data final, `situacaoDoEstoque` conta dia a dia. Um aparelho na versão anterior mostra a primeira dose até atualizar.
- **Sugestões de remédio (24/12/2026).** `public/dados/medicamentos.json` (uns 170 KB, buscado só quando a pessoa digita) sai de `scripts/importar-medicamentos.mjs`: registros ativos da ANVISA com composição, sem homeopáticos nem radiofármacos, com a mesma substância juntada. A procura é local (`src/lib/botica/medicamentos.ts`) e a tela cita a fonte e a data. Só nome e compostos: a base não traz concentração nem dose, e o app não as sugere.
- **O ciclo.** Um `HABIT` por item agendado, com `sourceModule: 'modulo_botica'` e `sourceRefId` = id do item. `dailyTracking.target` = número de doses do dia; cada dose marcada é um `dailyEntry` com `quantity: 1`, o horário a que pertence e a quantidade tomada (para o estoque). Todas as doses marcadas concluem o dia pela conclusão comum; desmarcar uma desfaz. "Pular" não conta como dose. Os Ciclos não reconfiguram a meta dele (como na Hidratação).
- **Em Ciclos.** Visões comuns: um card só, desenhado como cartela, com um alvéolo por horário, marcável ali (07/12/2026); a dose a mais de 30 minutos do horário fica apagada e pede confirmação; o checkbox do cartão marca ou desmarca todas as doses do dia; sem "Executar". Os alvéolos não são subitens do Core: a pontuação continua sendo a do ciclo do item, uma vez por dia. Visão Horário: uma linha por dose, cada uma no seu horário/parte do dia, marcável ali.
- **"Quando necessário".** Uso avulso, sem agenda (ex.: analgésico numa dor de cabeça). Não cria ciclo nem pontua (Matheus, 05/12/2026; não incentivar dose a mais); cada uso é um registro no item, que desconta do estoque e entra no histórico.
- **Estoque.** Nunca um número gravado: é a soma das compras menos as doses tomadas (dos `dailyEntries` e dos usos avulsos), mais ajustes manuais registrados como lançamentos. Assim dois aparelhos descontando ao mesmo tempo se juntam sem conflito. Duração estimada = estoque ÷ consumo diário previsto; aviso quando faltar o número de dias escolhido no item (padrão 7). Item não contável (creme, shampoo): fase 2, datas de "abri" e "acabou" dão a duração média de um frasco.
- **Pontuação** (Matheus, 05/12/2026; base revista em 07/12/2026). O ciclo de cada item com agenda (remédio, suplemento ou cuidado) vale 1 ponto por dose do dia (antes, os 5 de um ciclo comum), pago quando todas as doses são marcadas e entra na Harmonia do dia como qualquer ciclo, sem a exceção da água (revisável). Prana não muda.
- **Limites.** O app registra o que foi prescrito ou escolhido: não sugere dose, não confere interação, não substitui orientação médica (dizer isso na tela, como na Hidratação). Nome de remédio é dado de saúde: não vai em URL, log nem texto de notificação.
- **Avisos.** Dentro do app: lembretes de ocorrência já existentes em `src/lib/reminders/`. Com o app fechado (Web Push; servidor pronto desde 24/12/2026, **faltam as chaves**), para todos os módulos:
  - **O que sai do aparelho:** só instantes (72 h, no máximo 96). Nunca nome, dose, item, módulo nem a tela que o toque abre. O texto é sempre "Você tem um lembrete agora."
  - **Quem avisa:** as doses da Botica (`src/lib/push/avisos.ts`), a hora de dormir, a Maré, a água por intervalo (`agua.ts`) e os recados de atenção do Santuário (`santuario.ts`, ADR-023). As horas escolhidas ficam só no aparelho.
  - **Uma agenda só:** `components/avisos/agenda-do-aparelho.ts` junta tudo e `AgendaDosAvisos.tsx`, montado no `App`, envia ao abrir, quando algo muda e quando o app vai para o fundo, em qualquer tela. Sem abrir o app por três dias, os avisos acabam.
  - **O toque** abre a tela certa por uma lista guardada no aparelho (cache `ce-avisos-v1`), lida pelo service worker. Dois módulos no mesmo minuto abrem o Santuário.
  - **Servidor:** o agendador (pg_cron) chama `supabase/functions/send-push` a cada minuto, só quando há aviso vencido, com um segredo que nasce no cofre do banco. A função apaga assinaturas mortas (404 e 410) e só envia para os serviços dos navegadores (`destinos.ts`). Tabelas `push_assinaturas` e `push_avisos` com RLS por dono.
  - **Sair da conta** desliga os avisos deste aparelho na hora.
  - Sem `VITE_VAPID_PUBLIC_KEY`, os ajustes novos nem aparecem e nada é pedido ao navegador. No iPhone só funciona com o app instalado na tela inicial (iOS 16.4 ou mais).
  - **Para ligar em produção**, nesta ordem: (1) gerar o par de chaves com `npx web-push generate-vapid-keys`; (2) guardar `VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY` nos segredos das Edge Functions; (3) [feito em 24/12/2026] publicar `send-push` sem a conferência de JWT; (4) [feito em 24/12/2026, com o "sim" de Matheus] aplicar `20270113120000_avisos_app_fechado.sql`; (5) pôr `VITE_VAPID_PUBLIC_KEY` na Vercel, com a mesma chave pública, e publicar. A chave privada nunca vai para a Vercel, para o repositório nem para uma conversa. Para parar: `select cron.unschedule('avisos-app-fechado');`.
  - **Custo.** O protocolo Web Push e as chaves VAPID são gratuitos. A função só é chamada nos minutos em que há aviso vencido; mesmo a cada minuto seriam 43 mil chamadas por mês, abaixo do limite gratuito de Edge Functions do Supabase (500 mil); pg_cron e pg_net não têm custo à parte. Pontos a confirmar no painel do projeto: o plano atual e se há pausa por inatividade.

## 5. Regras Invariantes

- ✅ Módulos Nativos **nunca** escrevem diretamente nas tabelas de agregação do Core além de criar/atualizar a `Action`/`Habit` consolidada via adapter — toda pontuação passa pelo Motor de Pontuação central.
- ✅ O Core **nunca** importa código ou tipos específicos de um Módulo Nativo — a dependência é unidirecional (módulo → Core), nunca o inverso.
- ✅ Cada Módulo Nativo é responsável por manter `source_module` + `source_ref_id` consistentes para permitir o webhook de retorno.
- ✅ `base_value` fracionário pode ser fornecido por módulo nativo identificado em `source_module`; o Core valida e aplica o teto de pontuação por esforço e a distribuição de orçamento constante.

## 6. Referências

- Fórmulas de pontuação e `base_value` fracionário → [../01-Domain-Core/02-Motor-de-Pontuacao-e-Energia.md](../01-Domain-Core/02-Motor-de-Pontuacao-e-Energia.md)
- Lista Diária como funil agnóstico → [03-A-Lista-Diaria.md](./03-A-Lista-Diaria.md)
- Interface `IActionLike` (base para Action/Habit unificados) → [02-Acoes-e-Habitos.md](./02-Acoes-e-Habitos.md)

### Ativação semanal de template Fitness (2026-10-10)
Tornar Ciclo pede dias 0–6 (domingo–sábado), todos inicialmente selecionados e ao menos um obrigatório. WorkoutStore delega ao Adapter scheduleWorkoutAsHabit, que resolve Exercício Físico/Terra no catálogo global/customizado e cria raiz HABIT neutra via addHabit. Estado TypeScript usa camelCase (recurrenceConfig.daysOfWeek, sourceModule/sourceRefId), equivalente ao contrato snake_case. BaseValue é ER×0.10, esforço ausente assume3 nesta ativação, tempo planejado vem do template. Core grava actions e projeção habits com mesmo UUIDv4. Vínculo aponta ao template; repetição da ativação retorna ciclo existente sem duplicar. Criação não gera ExecutionLog, XP ou Prana. Treino/valores são snapshot na ativação; editar ou excluir blueprint não modifica ciclo já criado. IDs de área seguem catálogo existente (ainda legado, sem migração nesta etapa).

### Rich Widget de execução em Ciclos
TreinoNoCiclo lê template pelo sourceRefId e mantém séries exclusivamente na sessão nativa. Na conclusão, finishSession(habitId) vincula o log ao HABIT existente; Core registra HabitCompletion e energia/XP no mesmo despacho. Não cria Action extra ou subtarefas, nem concede uma segunda recompensa via completeHabit. Log mantém sourceRefId da sessão, hábito mantém sourceRefId do template. Execução inline somente no dia atual; histórico mostra snapshots reais, preview usa multiplicadores Core. Criar sessão ou editar séries não pontua.

### Ativação de sequências Fitness (2026-10-11)
WorkoutSequence é blueprint local com pelo menos dois templates distintos em ordem. Criar/salvar não altera Core. scheduleSequenceAsRotation valida conta, resolve todos os templates e área Terra e chama createRotationWithMembers. Um set do Core grava CycleSequence (projeção atual de HabitRotation), Actions/Habits raiz neutros e SequenceMemberships (projeção de rotation_memberships), com UUIDv4 e posições0..n-1. Rotação mantém sourceModule modulo_treino/sourceRefId da sequência; membros mantêm sourceRefId de cada template e controlledBySequenceId da rotação. Dias0–6, esforço default3, baseValue ER×0.10 e duração derivada/manual do template; XP continua calculado pelo Core, sem recompensa ao ativar. Membros novos não reutilizam nem retiram ciclos individuais/outras rotações. Ativação repetida da mesma sequência retorna rotação existente. Estado persistido segue arrays atuais por conta. A execução segue resolução existente da rotação por dia e o TreinoNoCiclo já integrado; este lote não altera a máquina temporal legada, cuja divergência de ponteiro com a seção3 canônica precisa de lote próprio. Editar blueprint não reescreve membros ativados.

### Sequência compartilhada: planejamento e execução (F20)
CycleSequence é a entidade única persistida em cycle_sequences/payload, com status PLANNING/ACTIVE/PAUSED e memberRestriction ANY/WORKOUT. WORKOUT guarda templateIds ordenados; sequence_memberships vincula os hábitos de execução após ativação. WorkoutSequence é apenas DTO de compatibilidade dos formulários. Criação em Fitness grava planejamento sem hábitos/ocorrências; ativação conserva UUID e materializa hábitos apenas uma vez. Reativação reutiliza memberships e histórico; desativação volta a PLANNING mantendo posse dos hábitos, impedindo ocorrências avulsas. Criação em Ciclos nasce ACTIVE com restrição escolhida. Importação local de sequências antigas preserva IDs de rotações já existentes e seus membros; limpa apenas a antiga coleção de sequências no WorkoutStore depois da importação. Templates/sessões Fitness continuam locais nesta etapa. Edição explícita reconcilia a composição com os membros Core: mantém hábitos e histórico dos templates retidos, cria membros para novos templates, libera os removidos preservando agenda e registros individuais; status e recorrência da sequência são preservados. Exclusão da sequência Core mantém comportamento de liberar os hábitos, distinto da desativação para planejamento.


### Registro direto versus execução cronometrada (F22)
Checkbox de série não inicia sessão ativa nem cronômetro. Registra rascunho CHECKIN persistido por conta/hábito/dia, com valores previstos editáveis. Checkbox pai sem séries marcadas declara todas cumpridas; havendo marcações, consolida só séries concluídas e marca restantes skipped. Todas as séries marcadas concluem automaticamente. Alterações de reps/segundos/fator recalculam ER×0.10. Tempo declarado utiliza duração planejada, proporcional à heurística de duração do volume realizado versus planejado, incluindo pausas/transições; plano integral sem alterações mantém tempo planejado. Core aplica esforço/tempo/cap e presença máxima quando há tempo declarado, conforme autorização de produto, sem fingir cronômetro real. Sessão/log guardam durationSource DECLARED_PLANNED e fullCompletion distingue parcial. Executar cria/retoma LIVE, pode aproveitar marcações do dia e mede tempo desde início explícito; séries futuras mantêm valores planejados até edição, sem zerar. Ambas as vias usam um único Adapter/log/recompensa e histórico nativo; catálogo/template não são alterados.

F23: Widget pode exibir XP acumulado provisório de séries marcadas antes de concluir, sem premiar por série. Helper projectWorkoutProgress reutiliza a consolidação CHECKIN; parcelas por exercício são proporcionais ao ER dentro do total limitado pelo Core. O crédito continua único na conclusão; após ela, total mostrado vem do log/snapshot real. Alterações das séries marcadas recalculam os badges sem modificar o template.

F25: Desmarcar treino concluído no dia remove sessão do histórico e conclusão/log Core, reverte XP e delta de Prana pelo extrato original e restaura rotação quando aplicável. Séries/valores permanecem em rascunho CHECKIN sem recompensa; nova conclusão recebe nova referência. Sessões novas preservam coreReceipt para desfazer mesmo após hidratação cloud sem logs. Registros antigos sem extrato verificável não são revertidos por pontuação recalculada; operação informa indisponibilidade e preserva estado.

F31: Marcar checkbox de exercício com parte de suas séries realizadas encerra o exercício parcialmente; demais séries ficam skipped e não pontuam. Sem marcações anteriores, checkbox declara todas realizadas. Checkbox do exercício deriva de todas séries resolvidas (completed ou skipped), e treino pode autoconcluir quando todos exercícios estão resolvidos. Registros/ER/tempo continuam considerando apenas completed&&!skipped.


### Decisão de Matheus: sessão consolidada restaurada (13/10/2026)
Regra vigente novamente segue b1575e4: apenas séries realizadas entram no ER (reps ou segundos/2, multiplicados pelo fator0.8/1/1.5); baseValue=ERtotal×0.10 para todos os modos. Core aplica esforço global1–5, presença, multiplicador de tempo da sessão e teto único; um log por sessão. LIVE usa tempo entre startedAt/completedAt conforme comportamento anterior; CHECKIN usa tempo declarado proporcional ao planejamento, sem cronômetro. RPE por série e tempo ativo podem ser informativos, mas não alimentam a pontuação atual. Novos recibos usam core-native-leaf-v3. Recibos v1/v2 anteriores preservados sem recálculo. Relação de pausa/tempo pontuado, observações RPE e dashboards são temas de debate separados.
