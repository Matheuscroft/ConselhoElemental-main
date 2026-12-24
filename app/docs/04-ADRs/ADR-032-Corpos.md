---
title: "ADR-032: Corpos (os corpos sutis em volta do mago)"
date: "2026-12-24"
status: "Proposto. Matheus pediu os quatro corpos com visual em 23/12/2026; a base (leitura, quatro sistemas, desenho provisório) foi construída em 24/12/2026. Faltam as regras da mancha da aura (Matheus) e o desenho (Fábio)."
---

# ADR-032: Corpos (os corpos sutis em volta do mago)

Nasce da fase 6 do [ADR-031](ADR-031-Modulo-Altar.md), que já trazia o que Matheus definiu: quatro corpos com visual, outros sistemas, aura, éter no centro e a marca das sombras no mago.

## Em uma frase

Uma página que mostra, em volta do seu mago, o que você tem vivido nas últimas quatro semanas.

## Princípios

1. **O agora, não a soma.** Os Pilares mostram o que já foi feito; aqui a luz sobe e desce com as semanas.
2. **Sem registro é neutro.** Nunca apagado, fraco ou doente. Quem não usa um módulo não perde nada, e a tela diz isso.
3. **Não paga e não cobra.** Sem ponto, sem nível, sem meta, sem recado e sem cartão no Santuário.
4. **Não é diagnóstico.** A luz conta dias com registro no app, só isso.
5. **Só a pessoa vê.** Nada vai para painel nem exportação à parte.

## Os quatro corpos do app

De dentro para fora. O éter é o centro: uma estrela, sem luz para medir.

| Corpo | Elemento | Lê | Forma |
|---|---|---|---|
| Físico | Terra | Repouso, Hidratação, Caldeirão, Treinos | envolve a figura |
| Emocional | Água | Maré, Laços, Arcádia | envolve a figura |
| Mental | Ar | Biblioteca, Liceu, Idiomas | geométrica |
| Da vontade | Fogo | Ofício, encargos concluídos, Altar | envolve a figura |

**A luz:** em quantos dos últimos 28 dias o app viu algo daquele corpo. Vários registros no mesmo dia contam um dia.

| Dias | Luz |
|---|---|
| 0 | Neutro (contorno tracejado) |
| 1 a 9 | De leve |
| 10 a 18 | Presente |
| 19 a 28 | Vivo |

Os dias vêm do que os módulos já registram. Nada novo é guardado na conta, e não há SQL.

## Outros sistemas

A pessoa troca de sistema na própria página. Cada camada toma a luz do corpo do app que mais se parece com ela. Onde o app não tem o que ler, a camada fica pontilhada e diz "O app não lê". As correspondências são uma leitura do app, em rascunho.

| Sistema | Camadas |
|---|---|
| Quatro (app) | físico, emocional, mental, da vontade |
| Três (espiritismo) | corpo, perispírito, espírito |
| Cinco (Vedanta) | annamaya, pranamaya, manomaya, vijnanamaya, anandamaya |
| Sete (teosofia) | físico, etérico, astral, mental, causal, búdico, átmico |

Os Chakras aparecem por cima, se a pessoa ligar.

## Marca das sombras

Cada sombra integrada ([ADR-031, seção 10](ADR-031-Modulo-Altar.md)) é um traço escuro com o brilho do seu elemento, a começar por um braço. Aparecem até seis. Dá para esconder, e a escolha fica no aparelho. Voltar atrás na integração tira o traço.

## Aura e mancha (não construída)

A aura do Santuário continua como é: a cor do signo e o tamanho do nível. A mancha espera Matheus confirmar as quatro regras:

1. só nasce do que a pessoa **escolheu cuidar e largou**;
2. sai ao retomar, sem dívida acumulada;
3. **nunca** vem de tristeza, doença, vício, recaída, falta de dinheiro ou de não ter fé;
4. dá para desligar, e só a própria pessoa vê.

Falta também definir o que é "largar" em cada módulo e em quanto tempo.

**O que as fontes dizem (pesquisa pedida por Matheus em 24/12/2026).** Em Leadbeater, a mancha vem de emoção e de hábito, não de tarefa largada: raiva em vermelho, ódio em nuvens pretas, depressão em cinza-chumbo. A emoção passa e a cor some, mas cada explosão deixa um pequeno acréscimo. À parte há a "aura da saúde", de linhas retas, que se embaralham ou caem com a doença e se alinham na recuperação; cansaço excessivo, ferimento, abatimento extremo e excessos a enfraquecem ([*Man Visible and Invisible*](https://www.anandgholap.net/Man_Visible_And_Invisible-CWL.htm)). São crenças da teosofia; testes controlados não comprovaram auras ([Aura](https://en.wikipedia.org/wiki/Aura_(paranormal))). Seguir a fonte ao pé da letra contraria a regra 3, que protege quem está triste ou doente. A regra continua até Matheus decidir.

## Onde fica

Página `/corpos`, no menu de Água, ao lado de Chakras e Altar. A leitura está em `src/lib/corpos/corpos.ts`; os testes, em `tests/corpos/`.

## Fases

| Fase | Entrega | Depende de |
|---|---|---|
| **1. Base** (construída em 24/12/2026) | leitura dos quatro corpos, quatro sistemas, Chakras por cima, marcas, desenho provisório | nada |
| **2. Desenho** | os corpos, o éter e as marcas com a arte definitiva | Fábio |
| **3. Aura** | a mancha, com as regras acima | Matheus |

## Decisões em aberto

1. **Matheus:** as regras da mancha; os limites da luz (10 e 19 dias em 28); se os ciclos comuns, que não vêm de um módulo, também devem contar, cada um no corpo do seu elemento.
2. **Fábio:** o desenho.
3. **Quem revisa** os textos dos três sistemas de fora.
