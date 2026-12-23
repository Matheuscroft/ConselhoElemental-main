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

## Fase 2 (09/12/2026, com a autorização de Matheus para seguir sem esperar)

Seguem as decisões 2 a 5 sem regra de pontos nova; cada conclusão paga como qualquer ciclo.

7. **N vezes por período.** O ciclo de período pode pedir **N dias diferentes** dentro da janela (`recurrenceConfig.times`, 1 quando ausente; até 7 por semana, 31 por mês e 52 por ano; com janela no mês, no máximo os dias da janela). Duas conclusões no mesmo dia contam como uma. A ocorrência do período só conta como feita no fechamento com os N dias; assim, 3× por semana em todas as semanas do mês ganha o marco mensal, e uma semana com 2 não. Continua fora da Harmonia. Na lista, a linha mostra "2 de 3" e o botão marca ou desmarca só o dia de hoje.
8. **A cada N dias, contando da última vez.** O ciclo "A cada N" pode contar **da última vez que foi feito** (`recurrenceConfig.fromLast`), em vez de uma data fixa: a creatina que dura 30 dias, a lâmina, o filtro. Vence N dias depois da última conclusão; sem nenhuma, na data escolhida em "Primeira vez em". Não é "do dia": não entra no fechamento do dia, na Harmonia nem nos marcos, e atrasar não custa nada; a próxima conta da nova data. Aparece na lista "Desta semana" quando vence até domingo (e no topo dos Ciclos a partir do dia em que vence) e, feito, mostra a próxima data. Só nos ciclos comuns; a Botica continua com sua contagem própria.

## Em aberto

- **Ar por criar um treino ou um ciclo pela primeira vez** — ideia de Matheus (09/12/2026), deixada desligada por enquanto.

## Consequências

- Sem migração no servidor: os campos novos ficam no registro do encargo ou do ciclo, e o carimbo do planejamento viaja no mesmo evento da Clareza (`clarity`), que já existe.
- `recurrenceMatchesDate` nunca dá um ciclo de período como "do dia"; quem lista o que está pendente no período é `src/lib/temporal/periodo.ts`.
- No livro-razão, os pontos do planejamento têm origem própria (`planning`), fora das áreas.
- Onde aparece: o campo **Prazo** (Dia, Semana, Mês, Ano; "esta" ou "próxima") no Invocar e na edição do encargo; a opção **"Por período"** (quantas vezes, por semana, mês ou ano) e o **"Contar da última vez que fiz"** do "A cada N" no editor de agenda dos ciclos (Ciclos e Invocar; a Botica e a Leitura não oferecem); a **lista do período** em Temporal · Semana (com a semana inteira, dia a dia), · Mês e · Ano; e o que está pendente no topo da rotina dos Ciclos, no dia de hoje. A lista de um período que não é o atual é só leitura. Entram também os ciclos "da última vez" dos módulos: os cuidados e as listas de limpeza da Morada (ADR-026), as manutenções do Espelho (ADR-024) e, na Boca, a troca do alinhador (ADR-027). A troca da escova fica de fora: é só um aviso na Boca (Matheus, 23/12/2026). O toque passa pela ação do módulo; a faxina e o serviço com profissional só se concluem lá, e a linha leva até eles (`src/components/temporal/cuidados-dos-modulos.ts`).
