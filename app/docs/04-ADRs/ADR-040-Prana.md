---
title: "ADR-040: Prana, o que enche e o que gasta"
date: "2026-12-26"
status: "Fase 1 construída em 26/12/2026: Matheus preferiu já ligar a barra e ajustar usando. Os números são o ponto de partida, em teste"
---

# ADR-040: Prana

## Contexto

O Prana estava parado desde 02/12/2026 (item D.5): aparecia nas telas, mas nada o aumentava nem diminuía. A regra que a seção 4 do [Motor de Pontuação e Energia](../01-Domain-Core/02-Motor-de-Pontuacao-e-Energia.md) trazia não servia para um dia real:

- cobrava por tarefa, sem olhar o tempo: 8 horas de trabalho gastam o mesmo que 5 minutos com esforço igual, e 20 tarefas leves zeram o dia;
- 1 minuto de respiração devolvia o mesmo que 9, e uma noite de sono o mesmo que 1 hora de ioga;
- não dizia o que acontece em zero.

Matheus pediu que a regra nova parta das fontes que falam de prana.

## O que as fontes dizem

| Fonte | O que diz | Como foi conferido |
|---|---|---|
| [Charaka Samhita, Vimana 5.10](https://www.carakasamhitaonline.com/index.php/Sroto_Vimana) | Os canais do prana se desequilibram com desgaste, impulsos do corpo segurados, secura e exercício com fome. | Lido na página |
| [Charaka Samhita, Sutra 11.35](https://www.carakasamhitaonline.com/index.php/Tistraishaniya) | Comida, sono e domínio dos sentidos são os três pilares da vida. | Lido na página |
| [Charaka Samhita, Sutra 17.76 em diante](https://www.siva.sh/caraka-samhita/sutra-sthana/17/76-80) | O ojas, reserva de vitalidade, diminui com exercício demais, jejum, preocupação, medo, tristeza e noite sem dormir. Ojas não é o mesmo que prana. | Só resumo de busca |
| [Chandogya Upanishad 6.5 a 6.7](https://www.wisdomlib.org/hinduism/book/chandogya-upanishad-english/d/doc239294.html) | O prana vem da água, e a mente, da comida. Quem jejua bebendo água vive, mas perde a memória até comer. | Só resumo de busca |
| [Prashna Upanishad 1.5 a 1.8](https://shlokam.org/prashnopanishad-all-verses) | O Sol é o prana dos seres. | Só resumo de busca |
| [Hatha Yoga Pradipika 1.15](https://www.wisdomlib.org/hinduism/book/hatha-yoga-pradipika-english/d/doc7974.html) | Comer, se esforçar e falar demais atrapalham a ioga. O verso não fala em perder prana. | Só resumo de busca |

O que veio só de resumo de busca precisa ser lido na fonte antes de virar texto no app; por isso as telas não citam fonte nenhuma. A medicina chinesa (Suwen, capítulos 23 e 39) parece dizer algo próximo, mas não foi confirmada e não sustenta nada aqui.

As fontes não dão número nenhum. **Os valores abaixo são escolha de jogo**, não tradição nem medida de saúde.

## Decisão

Em 26/12/2026 Matheus preferiu ligar a barra de verdade, com as áreas vinculadas, e ver como fica no uso, em vez de uma conta escondida. Pediu também para mostrar quando se ganha e quando se perde.

O Prana vai de 0 a 100 e mostra **como está a energia**. Não muda pontos.

### O que enche

| Fonte | Até, por dia | Conta | De onde sai |
|---|---:|---|---|
| Sono | 60 | 60 × dormido ÷ meta, sem passar de 60 | Repouso |
| Comida | 15 | 5 por refeição principal com algo lançado | Caldeirão |
| Água | 10 | 10 × bebido ÷ meta, sem passar de 10 | Hidratação |
| Respiração e meditação | 15 | 1 por minuto anotado | Sopro, Altar e Chakras |
| Sol, natureza ou lazer | 10 | 1 a cada 6 minutos; sem duração anotada, vale meia hora | Altar (banho de sol, saudar o Sol, caminhada), Arcádia e Luz da manhã |

Ciclo ou encargo comum numa área de descanso também enche, e não gasta: Respiração e Meditação contam como respirar; Lazer, Natureza e Descanso ativo contam como lazer.

O limite por dia impede encher a barra só respirando. Prática forte não vale mais do que prática calma.

### O que gasta

| Gasto | Por hora |
|---|---:|
| Estar acordado | 2 |
| Atividade de esforço 1 | mais 2 |
| Atividade de esforço 2 | mais 3 |
| Atividade de esforço 3 | mais 5 |
| Atividade de esforço 4 | mais 10 |
| Atividade de esforço 5 | mais 15 |

Vale para trabalho, estudo, treino, ciclos e encargos, na proporção dos minutos reais. Sem tempo real, usa o planejado; sem nenhum dos dois, não gasta. O que enche não paga custo de atividade. Um mesmo tempo não é cobrado duas vezes: ciclo e encargo com passos contam pelos passos.

### Três dias seguidos

Meta de sono de 8 horas; 16 horas acordado, e 18 no dia puxado; trabalho e tarefas em casa nos esforços 3 e 2, treino de 1 hora no 4, estudo no 2.

| Dia | Acorda | Enche | Gasta | À noite | Depois de dormir |
|---|---:|---:|---:|---:|---:|
| **Comum:** 8 h de trabalho, treino, 1 h de estudo, 30 min de tarefas leves, 3 refeições, água na meta, 3 min de respiração | 90 | 15 + 10 + 3 = 28 | 32 + 40 + 10 + 3 + 1 = 86 | 32 | 92 |
| **Puxado:** 10 h de trabalho, treino, 2 h de estudo, 2 refeições, meia meta de água, 5 h de sono | 92 | 10 + 5 = 15 | 36 + 50 + 10 + 6 = 102 | 5 | 42 |
| **Descanso:** 1 h de tarefa em casa, 3 refeições, água na meta, 10 min de respiração, 1 h de lazer | 42 | 15 + 10 + 10 + 10 = 45 | 32 + 3 = 35 | 52 | 100 |

## Cuidados

- **Zero não castiga:** não tira pontos, não trava nada e não fecha tela. O app só sugere descanso, com texto genérico.
- **Jejum não desconta:** só deixa de encher. O app não cobra quem jejua por fé nem incentiva pular ou forçar refeição.
- **Tristeza, medo e preocupação não descontam**, embora a Charaka os cite: o app puniria quem já está mal. O Sopro e a Maré podem oferecer uma prática.
- **O que não foi anotado não conta contra a pessoa:** sem registro de sono, comida ou água no dia, vale o dia normal daquela fonte. A exceção é hoje, para quem anotou comida ou água nos últimos 7 dias: conta só o anotado, para o valor subir a cada registro; se o dia acabar sem registro, vale o normal.
- **Não é medida de saúde.** A tela diz isso.

## Como funciona no app

- O Prana é **calculado** em `src/lib/prana/prana.ts` a partir do que os módulos já guardam. Não há tabela, SQL nem valor salvo: desfazer um registro corrige o Prana sozinho. `user.pranaLevel` e `pranaDeltaApplied` ficam parados, só por compatibilidade.
- A conta começa em `PRANA_DESDE` (26/12/2026), com a barra cheia. Mudar um número pede uma data nova, para não reescrever os dias passados.
- O sono entra na manhã, e o resto do dia é somado de uma vez: a ordem dos registros não muda o resultado. De madrugada, sem noite anotada, o sono ainda não entrou.
- **Onde aparece:** no anel do topo, no Grimório e na Saúde. Tocar no cartão do Prana, na barra do topo, abre **"Prana de hoje"**: o que encheu, com o caminho para cada módulo, o que gastou, linha por linha, e os últimos 7 dias.
- **Ganho e perda:** anotar algo que enche mostra um aviso curto, como "+5 Prana". A perda aparece na lista e no número, sem aviso a cada tarefa, para o app não ficar cobrando.

## Em aberto, com Matheus

1. Os números, depois de uns dias de uso.
2. Se o dia sem registro deve mesmo valer um dia normal: assim ninguém é cobrado por não anotar, mas quem anota uma noite curta fica com menos do que quem não anota nada.
3. Se o Prana um dia muda os pontos. Hoje não muda.
4. Se a perda também deve ter aviso na hora.
