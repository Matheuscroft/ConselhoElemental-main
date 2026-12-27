---
title: "ADR-032: Corpos (os corpos sutis em volta do mago)"
date: "2026-12-24"
status: "Proposto. Matheus pediu os quatro corpos com visual em 23/12/2026; a base (leitura, quatro sistemas, desenho provisório) foi construída em 24/12/2026. As regras da aura foram aprovadas e construídas no mesmo dia. Falta o desenho (Fábio)."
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

## Aura e mancha

**Aprovadas por Matheus em 24/12/2026** e construídas no mesmo dia. A aura do Santuário continua como é: a cor do signo e o tamanho do nível. Só a página Corpos mostra estas:

1. **A cor da Maré passa.** Vem do último registro de hoje; sem ele, do de ontem, mais fraca; depois some. A cor é da primeira emoção marcada, ou do ponto da régua. Nunca vira mancha: tristeza e medo têm cores limpas.
2. **A mancha leve** vem só de largar um cuidado que a pessoa escolheu. Sai na primeira vez que ela o retoma, sem dívida.
3. **Vício só entra se a própria pessoa marcar**, na folha de uma Sombra. Sai quando ela desmarca, dá a sombra por integrada ou a tira da lista. O app não conta dias nem recaídas.

A mancha **nunca** vem de tristeza, doença, falta de dinheiro ou de não ter fé. A cor e as manchas se desligam em separado, só a pessoa vê, e nada disso paga ou tira pontos.

**O que conta como largar.** Números aprovados por Matheus em 24/12/2026; ficam em `src/lib/corpos/aura.ts`:

| Condição | Valor |
|---|---|
| Feito antes, para ser cuidado e não tentativa | 3 dias |
| Sem fazer | 14 dias |
| Ocasiões previstas que passaram | 3 |
| Ficou para trás, e a mancha some sozinha | depois de 90 dias |

- **De onde pode vir:** Hidratação, Treinos, Biblioteca, Liceu, Idiomas e os ciclos criados pela pessoa. Ciclo sem dia marcado ("da última vez" ou "uma vez por período") e ciclo de sequência não mancham.
- **De onde não vem:** sono, comida, Maré, Laços, Ofício, Altar, lazer, Enfermaria, Botica e Cofre. Também ficam de fora os ciclos com uma área de saúde física, nutrição, sono, finanças, trabalho, emoções, vínculos ou espiritualidade, mesmo secundária.
- **Fase difícil:** nenhuma mancha de ciclo aparece com cinco dias seguidos de humor desagradável na Maré, a mesma medida do cartão de apoio, nem com um problema de saúde aberto há até 90 dias na Enfermaria. O ciclo ligado a um tratamento não mancha.
- **"Deixei de lado":** quem mudou de ideia tira a mancha sem fazer o ciclo. A escolha fica no aparelho e vale até a pessoa retomar.
- **O desenho:** uma mancha por corpo, sempre do mesmo tamanho, no corpo do módulo ou do elemento. Sombra sem elemento fica no físico.

**O que as fontes dizem (pesquisa pedida por Matheus em 24/12/2026).** Em Leadbeater, a mancha vem de emoção e de hábito, não de tarefa largada: raiva em vermelho, ódio em nuvens pretas, depressão em cinza-chumbo. A emoção passa e a cor some, mas cada explosão deixa um pequeno acréscimo. À parte há a "aura da saúde", de linhas retas, que se embaralham ou caem com a doença e se alinham na recuperação; cansaço excessivo, ferimento, abatimento extremo e excessos a enfraquecem ([*Man Visible and Invisible*](https://www.anandgholap.net/Man_Visible_And_Invisible-CWL.htm)). São crenças da teosofia; testes controlados não comprovaram auras ([Aura](https://en.wikipedia.org/wiki/Aura_(paranormal))). Seguir a fonte ao pé da letra mancharia quem está triste ou doente; por isso, aqui, a emoção só dá cor.

**Vício, falta de ação e dever (segunda pesquisa, 24/12/2026).** Há tradição que liga mancha a eles:

- **Vício.** Uma aula do Lar Fraterno Nosso Lar, espírita, diz que as drogas "introduzem impurezas no Perispírito", vistas por médiuns como manchas escuras sobre os órgãos; no fumo, levaria em geral o tempo do hábito para sair ([Vícios e dependências](https://www.nossolar.org.br/courses/aula-30---v%C3%ADcios-e-depend%C3%AAncias-)). O livro de origem não foi conferido.
- **Inércia.** No hinduísmo, *tamas* quer dizer escuridão e é a qualidade da inércia e da preguiça ([Tamas](https://en.wikipedia.org/wiki/Tamas_(philosophy)), [Bhagavad Gita 14:8](https://www.holy-bhagavad-gita.org/chapter/14/verse/8)). Não fala de mancha na aura.
- **Omissão.** No catolicismo há a "mancha do pecado" na alma ([Suma Teológica I-II, q. 86](https://www.newadvent.org/summa/2086.htm)), e a preguiça é pecado capital ([Sloth](https://en.wikipedia.org/wiki/Sloth_(deadly_sin))). Também é ideia próxima, não a mesma.

Nenhuma fala de tarefa de aplicativo: ligar a mancha a um cuidado largado é escolha do app. As cores das emoções também são leitura do app.

## Eu por inteiro

Pedido de Matheus em 26/12/2026: "eu sou, eu sinto, eu penso, eu faço, eu quero" e o caminho do pensamento ao hábito. É uma página dentro de Corpos, em `/corpos?eu=<voz, história ou desencontro>`.

| Voz | Corpo | Elemento | Toca |
|---|---|---|---|
| Eu penso | mental | Ar | a cabeça |
| Eu sinto | emocional | Água | o peito |
| Eu quero | da vontade | Fogo | o ventre |
| Eu faço | físico | Terra | a mão |
| Eu sou | nenhum: é o éter | nenhum | a estrela do centro |

- **As cinco vozes:** em volta do mago, com um fio até o corpo. Cada uma diz o que é, como perceber, com o que se confunde e a luz do corpo dela, a mesma desta página.
- **Agora, de uma vez:** quatro frases que a pessoa completa. Se o sentimento começa por "que", a tela avisa que parece pensamento.
- **Do pensamento ao hábito:** três histórias numa roda de quatro pontos. Tocar num ponto mostra o que muda ao mexer ali. Há também um plano "se, então", que pode ir para os Encargos.
- **Quando um puxa para um lado:** cinco desencontros, com três gestos cada.
- **Quem já dividiu assim:** oito origens, cada uma com o que é parecido e o que é diferente.

**Regras:** não paga, não mede e não guarda nada; só vira registro o gesto que a pessoa leva para os Encargos. Juntar as vozes aos elementos é escolha do app, e a tela diz isso. Não é teste nem diagnóstico, e a página traz o 188.

Textos em `src/lib/corpos/eu.ts`, tela em `src/components/corpos/EuPorInteiro.tsx`, testes em `tests/corpos/eu.test.mjs`.

## Onde fica

Página `/corpos`, no menu de Água, ao lado de Chakras e Altar. A leitura está em `src/lib/corpos/corpos.ts` e a aura, em `aura.ts`; os testes, em `tests/corpos/`.

## Fases

| Fase | Entrega | Depende de |
|---|---|---|
| **1. Base** (construída em 24/12/2026) | leitura dos quatro corpos, quatro sistemas, Chakras por cima, marcas, desenho provisório | nada |
| **2. Desenho** | os corpos, o éter e as marcas com a arte definitiva | Fábio |
| **3. Aura** (construída em 24/12/2026) | a cor da Maré e a mancha leve, com as regras acima | nada |

## Decisões em aberto

1. **Matheus: decidido em 24/12/2026.** Os limites da luz (10 e 19 dias em 28), as regras da aura e os números de "largar"; e os ciclos comuns, que não vêm de um módulo, também contam, cada um no corpo do seu elemento.
2. **Fábio:** o desenho.
3. **Quem revisa** os textos dos três sistemas de fora.
