---
title: "ADR-009: Tarefas de período (semana, mês, ano) e Clareza do Planejamento"
date: "2026-12-09"
status: "Aceito — Matheus, 09/12/2026; Ar por criar treino ou ciclo fica desligado (seção 'Em aberto')"
---

# ADR-009: Tarefas de período e Clareza do Planejamento

## Contexto

Matheus anota no papel três listas:

- **da semana**: coisas que se faz uma vez, umas com dia certo (prova de solfejo quinta, dentista quinta, buscar documento sexta) e outras só "nesta semana" (entregar o relatório, estudar tal conteúdo, fazer a tarefa da disciplina);
- **do mês**: o que se repete todo mês, sem dia certo (pagar internet, pagar a net móvel, comprar creatina, shampoo);
- **do ano**: o que se repete uma vez por ano, numa época (renovar a PSN em novembro ou dezembro).

O app já tinha o encargo com data e o ciclo com dias fixos. Faltavam o prazo que vale para um período inteiro e a repetição "uma vez no período, em qualquer dia", sem punir quem ainda não fez. Ele também quer que planejar a semana renda Ar.

Pelo critério das entidades ([00-Entidades §2](../01-Domain-Core/00-Entidades.md)), nada disso é entidade nova: o que se faz uma vez é **Encargo**, o que se repete é **Ciclo**.

**XP e pontuação só mudam com aprovação de Matheus.** As regras abaixo foram discutidas e aprovadas por ele em 09/12/2026.

## Decisões de Matheus (09/12/2026)

1. **Encargo de período.** Um encargo pode ter prazo de dia (como hoje) ou de **semana, mês ou ano** (`dueScope`: `week`, `month`, `year`; ausente é dia). `dueDate` guarda o último dia do período. A semana é fixa, de segunda a domingo, para o prazo ser o mesmo em todos os aparelhos (como nos marcos). Se a semana passa e o encargo não foi feito, ele continua aparecendo, marcado como "de uma semana anterior", até ser feito, ganhar um dia ou voltar para a Forja. Sem custo.
2. **Ciclo de período.** Um ciclo pode repetir **1× por semana, por mês ou por ano**, em qualquer dia (`recurrenceType: 'PERIOD'`, `recurrenceConfig.per`). Tem janela opcional: no mês, do dia X ao dia Y (internet "até dia 10" é do dia 1 ao 10); no ano, do mês X ao mês Y (PSN de novembro a dezembro). Antes da janela não aparece; no último dia dela mostra "vence hoje"; depois, continua até o fim do período, marcado como atrasado, sem custo. O período seguinte começa limpo.
3. **Fora do dia impecável.** Encargos e ciclos de período nunca entram na Harmonia do dia, nem no último dia da janela. Encargo de período que ganha um dia vira encargo com data e entra no dia como qualquer outro.
4. **Marcos sem mudança.** O ciclo de período entra no fechamento como uma ocorrência por período, no último dia do período (domingo, último dia do mês, 31/12), e conta como feito se houver conclusão do começo da janela até o fim do período (atrasado também conta). Pela regra que já existe (§9.4, mínimo de 2 ocorrências), o ciclo de 1× por semana feito em todas as semanas de um mês ganha o marco mensal; o de 1× por mês ou por ano não ganha marco.
5. **Pontos da execução sem mudança.** Concluir paga o valor executado no elemento e na área do item, mais a Faísca de Fogo.
6. **Clareza do Planejamento (Ar, opção mista).**
   - *Planejar:* **+1 em Ar** quando um encargo ganha, pela primeira vez, um dia futuro ou um período (ao criar ou ao editar). Uma vez por encargo, **até 10 por semana** (segunda a domingo da hora em que se planejou). Apagar o encargo leva o ponto junto.
   - *Cumprir:* ao concluir um encargo planejado com antecedência (mesmo os que passaram do teto de 10), **+10% do valor pago, em Ar**, em cada passo pontuável que pagou. Não importa se foi feito no dia, antes ou depois.
   - Vale só para encargos: o ciclo é planejado uma vez e se repete. Continua valendo o +1 da Clareza do Ar ao classificar um rascunho da Forja.
   - Vale do que for planejado a partir de 09/12/2026.

## Em aberto

- **Ar por criar um treino ou um ciclo pela primeira vez** — ideia de Matheus (09/12/2026), deixada desligada por enquanto.
- **"N vezes por período"** (3× por semana em qualquer dia) e **"N dias depois da última vez"** (creatina) — o modelo cabe (`recurrenceConfig`), mas não entram nesta versão.

## Consequências

- Sem migração no servidor: os campos novos ficam no registro do encargo ou do ciclo, e o carimbo do planejamento viaja no mesmo evento da Clareza (`clarity`), que já existe.
- `recurrenceMatchesDate` nunca dá um ciclo de período como "do dia"; quem lista o que está pendente no período é `src/lib/temporal/periodo.ts`.
- No livro-razão, os pontos do planejamento têm origem própria (`planning`), fora das áreas.
- Onde aparece: o campo **Prazo** (Dia, Semana, Mês, Ano; "esta" ou "próxima") no Invocar e na edição do encargo; a opção **"1× por…"** no editor de agenda dos ciclos (Ciclos e Invocar; a Botica e a Leitura não oferecem); a **lista do período** em Temporal · Semana (com a semana inteira, dia a dia), · Mês e · Ano; e o que está pendente no topo da rotina dos Ciclos, no dia de hoje. A lista de um período que não é o atual é só leitura.
