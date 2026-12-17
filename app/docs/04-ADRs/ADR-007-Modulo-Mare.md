---
title: "ADR-007: Módulo Maré (humor e emoções)"
date: "2026-12-09"
status: "Aceito — Matheus, 09/12/2026"
---

# ADR-007: Módulo Maré (humor e emoções)

## Contexto

Matheus quer um módulo de check-in emocional, com referência no Samsung Health (como estou me sentindo, emoções, motivos, nota, resultado com a visão semanal) e principalmente no "State of Mind" da Apple: uma régua que se arrasta para o lado e muda a cor e a forma de um desenho no centro. A área já existe: **Emoções & Saúde Mental** (`area-emocoes`, Água).

**Humor** é o tom de fundo, difuso, de horas a dias. **Emoção** é a reação a algo, de segundos a minutos. **Sentimento** é a emoção percebida e nomeada. O módulo registra o humor (a régua) e as emoções (as etiquetas). No nome, maré é o humor e onda é a emoção.

O capítulo [07-Principios-de-UX-e-Fluxos](../02-Platform-Architecture/07-Principios-de-UX-e-Fluxos.md) vale aqui: registro voluntário, dono é o usuário, nada de diagnóstico, nada inferido por gamificação ou pelo assistente.

## Decisões de Matheus (09/12/2026)

1. **Nome: Maré**, definitivo por ora (Matheus, 09/12/2026).
2. **Régua de 7 degraus**: Muito desagradável, Desagradável, Um pouco desagradável, Neutro, Um pouco agradável, Agradável, Muito agradável. Guardada como inteiro de −3 a +3.
3. **Subárea nova** em Emoções & Saúde Mental: **"Humor e emoções"** (`sub-emocoes-humor`, Água).
4. **Pontos: +5 de Água na área Emoções (subárea Humor e emoções), seja qual for o registro.** O valor da régua, as emoções e os motivos nunca mudam os pontos.
5. **Tabela nova** no servidor para os registros. O "sim" é para a tabela; o SQL ainda é mostrado a Matheus antes de ser aplicado (regra da raiz).

### Como a decisão 4 entra no motor

Sem regra nova: os +5 são a base do ciclo comum. O ciclo **"Maré do dia"** (`sourceModule: 'modulo_mare'`) paga quando é concluído, uma vez por dia, como qualquer ciclo. Não tem tempo previsto nem "Executar", então paga os 5 sem a régua de tempo. Registrar sem o ciclo nos Ciclos não paga (um motor de pontuação só).

**Confirmado por Matheus (09/12/2026):**
- (a) Os +5 saem **uma vez por dia**, pelo ciclo concluído.
- (b) O ciclo **entra na Harmonia do dia como ciclo comum** (como a Botica).
- (c) **Meta de 1 registro por dia**, sem ajuste.

## Desenho

### Registro (uma tela por passo)

0. ~~Onda de agora ou Maré do dia~~ — **Matheus, 09/12/2026: uma só avaliação**, que vale para o dia inteiro; sem a tela de escolha. Os registros novos são `dia`; os antigos de `agora` seguem válidos. Botão "i" no topo explica humor × emoção.
1. **Régua.** O usuário arrasta para o lado e a figura do centro, que é água, muda de cor e forma em 7 degraus: tempestade (violeta-escuro, pontiaguda, gotas) → lago parado (azul-acinzentado, liso) → flor d'água (dourado-turquesa, pétalas, brilho). Sem vermelho para "ruim". O celular vibra a cada degrau. Com movimento reduzido, só a cor muda. Funciona pelo teclado, com `aria-valuetext` com o nome do degrau. Pode aproveitar os shaders das orbes do Santuário (`src/components/sanctuary/orbes-shaders.ts`).
2. **Emoções.** Etiquetas filtradas pela região da régua, com "ver todas". Mais de uma permitida. Catálogo fixo com IDs estáveis, fora da conta:
   - Desagradáveis: ansioso, preocupado, estressado, sobrecarregado, irritado, com raiva, frustrado, triste, decepcionado, solitário, desanimado, cansado, com medo, culpado, envergonhado, com ciúme, inseguro.
   - Neutras: indiferente, pensativo, distraído, entediado, surpreso.
   - Agradáveis: calmo, em paz, aliviado, satisfeito, grato, contente, feliz, animado, empolgado, confiante, orgulhoso, esperançoso, amado, inspirado, corajoso, divertido.
3. **Motivos.** Etiquetas, mais de uma permitida. Cada uma aponta para uma área padrão, para cruzar depois:
   - saúde → `area-saude-fisica`;
   - sono → `area-sono`;
   - corpo e treino → `area-saude`;
   - alimentação → `area-nutricao`;
   - família → `area-familia`;
   - parceria, amizades → `area-relacionamentos`;
   - trabalho → `area-carreira`;
   - estudos → `area-estudos`;
   - dinheiro → `area-financas`;
   - casa → `area-casa`;
   - espiritualidade → `area-espiritualidade`;
   - comunidade → `area-comunidade`;
   - hobbies → `area-arte`;
   - autocuidado → `area-emocoes`;
   - clima, notícias → sem área.
4. **Nota** livre, opcional (voz opcional, se o app já oferecer).
5. **Resultado:** a figura, as emoções escolhidas e a semana em 7 bolinhas coloridas com o número de registros.

### Tela inicial (`/mare`)

- Faixa de dias, a mesma dos Ciclos: voltar e ver os registros de cada dia numa linha do tempo, com editar e apagar.
- Semana em bolinhas. Na fase 2, o mês num calendário colorido pelas marés.
- Atalho a partir da subárea "Humor e emoções" nos Pilares.

### Santuário

Cartão `mare` no painel (`src/lib/santuario/painel.ts`, `src/components/santuario/`):
- 1×1: a figura de hoje ou um convite; um toque abre o registro;
- 2×1: soma a semana;
- 2×2: soma as emoções do dia.

### Ciclos

- O módulo funciona sem o ciclo. **Registrar paga os +5 de Água do dia de qualquer jeito**, na Maré ou pelo cartão dos Ciclos; estar nos Ciclos só decide se ele **conta na Harmonia do dia** (Matheus, 09/12/2026). Pode ser tirado a qualquer momento.
- Botões "Colocar nos Ciclos" e "Tirar dos Ciclos" no topo da tela da Maré, sem seção própria.
- Com o ciclo, o cartão nos Ciclos mostra a cor e as emoções do dia e tem o botão "Registrar". Esse botão abre o fluxo, no estilo do link da Hidratação.
- O primeiro registro do dia conclui o ciclo naquela data, inclusive em dia passado registrado pela faixa de dias.
- Apagar o último registro do dia desfaz a conclusão.

### Dados

- Tabela própria por registro, no esquema `progress_sync`, como `books` (migração `20261208120000_sync_books.sql`, lista em `src/lib/sync/records.ts`).
- Campos de cada registro:
  - `id`;
  - instante do registro;
  - dia local (`YYYY-MM-DD`);
  - tipo (`agora` | `dia`);
  - valor (−3..+3);
  - energia (nulo até a fase 2);
  - IDs de emoções;
  - IDs de motivos;
  - nota.
- Dado sensível (saúde, pela LGPD):
  - apagar todos os registros;
  - a nota nunca aparece em notificação;
  - nada vai para a IA sem pedido do usuário;
  - nenhum texto do app sugere diagnóstico.

## Fases

1. **Base:** subárea, tabela, registro em cinco passos, tela inicial com faixa de dias e semana, cartão no Santuário, ciclo opcional com os +5.
2. **Padrões:**
   - mês;
   - emoções e motivos mais frequentes;
   - motivos dos dias agradáveis e dos desagradáveis;
   - cruzamentos com treino, hidratação, Botica e Leitura;
   - fase da Lua como curiosidade, sem efeito mecânico (capítulo de astrologia);
   - eixo de energia: segunda régua opcional (não é arrasto 2D), que também muda a água; emoções filtradas pelo quadrante, com "Mostrar mais"; padrões de energia (quadrantes e cruzamentos);
   - lembrete opcional à noite: fica para o Web Push de todos os módulos, em outra ocasião (Matheus, 09/12/2026). Em 17/12/2026 (Fábio) a hora já se escolhe nos ajustes, guardada só no aparelho; o aviso chega quando o Web Push for ligado.
   - interface nova (Fábio, 17/12/2026): a figura é uma flor viva que também serve de controle, um eixo por gesto (lados = humor, vertical = energia); as réguas continuam, e o registro passa a ter três passos em tela cheia.
3. **Extras (Matheus aprovou os três em 09/12/2026):**
   - **Exportar** em CSV ou JSON, só por ação da pessoa; a nota fica fora, a menos que ela marque.
   - **Reflexão com IA** a pedido: o botão existe e mostra "ainda não está disponível" enquanto o app não tiver IA (`IA_DISPONIVEL` em `lib/mare/reflexao.ts`). Quando houver: mostrar antes o que vai, nota só se marcada, sem diagnóstico, resposta não guardada. **Matheus, 14/12/2026: a IA será implementada futuramente; até lá, funcionalidade futura.**
   - **Apoio discreto:** 5 dias seguidos de humor −2 ou pior (hoje sem registro não quebra) mostram, só na tela da Maré, um cartão com o CVV (188, 24 h) e o SAMU (192); "Agora não" o esconde por 14 dias neste aparelho. Nunca notificação, nunca em outro módulo.
