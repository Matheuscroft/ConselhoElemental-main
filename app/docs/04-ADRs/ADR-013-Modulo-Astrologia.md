---
title: "ADR-013: Módulo Astrologia"
date: "2026-12-10"
status: "Aceito — desenho, ordem, padrões e nomes aprovados por Matheus em 10/12/2026; fase 1 publicada em 10/12/2026; fase 2 publicada em 11/12/2026; fase 3 publicada em 11/12/2026"
---

# ADR-013: Módulo Astrologia

## Contexto

Matheus quer começar os módulos de **Espiritualidade** (`area-espiritualidade`, Água): astrologia, chakras e outros. A astrologia vem primeiro, numa página nova.

A página Astrolábio de hoje é análise de dados (ritmo, equilíbrio dos elementos, encargos concluídos). De astrologia ela só tem o signo do Sol, embora o menu a descreva como "Seu mapa astral e o céu". A análise continua existindo, em página própria.

## Decisões de Matheus (10/12/2026)

1. Página **nova** para astrologia, separada da análise de dados.
2. Ordem: **(1)** Meu mapa e Céu de hoje; **(2)** Trânsitos; **(3)** Relações; **(4)** o resto. Chakras é um módulo próprio, depois.
3. Padrões: zodíaco tropical, casas Placidus, tom de reflexão sem previsão, **nenhum ponto**.
4. Nomes: a astrologia fica com **Astrolábio** e a análise de dados passa a se chamar **Panorama**.

## Os nomes (decisão 4)

Um astrolábio é um instrumento antigo que mostra a posição dos astros. Servia para saber a hora, orientar-se e calcular o Ascendente de um mapa astral.

| Página | Nome | Rota |
|---|---|---|
| Astrologia (nova) | **Astrolábio** | `/astrolabio` |
| Análise de dados (a que hoje se chama Astrolábio) | **Panorama** | `/panorama` |

Motivos: o nome passa a dizer o que a página é; a descrição que já está no menu ("Seu mapa astral e o céu") fica verdadeira; a prova "O Céu Que Te Acompanha" do Diário do Aprendiz já trata o Astrolábio como página do céu; e a análise já abre com o título "Seu panorama atual".

A análise muda de nome, rota, ícone e capa, sem perder nada: mesmas abas, mesmos números. Quem tiver o endereço antigo salvo cai na astrologia, que traz um link para o Panorama. A troca foi feita junto com a fase 1, para `/astrolabio` nunca ficar vazio.

## Desenho

### Meu mapa (fase 1)

- Cadastro: data (a que o app já tem), **hora**, opção "não sei a hora" e **cidade** de nascimento.
- Roda com os 10 astros (Sol, Lua, Mercúrio a Plutão), signos, 12 casas, Ascendente, Meio do Céu e aspectos. Sol, Lua e Ascendente em destaque.
- Equilíbrio de elementos e modalidades do mapa. É uma leitura do mapa, separada dos pontos elementais do app: não somar nem comparar como se fossem a mesma coisa.
- Tocar num item abre o texto. Toda a informação da roda também existe em lista, para leitor de tela e celular pequeno.
- **Sem a hora:** mostra os astros e os aspectos, esconde Ascendente, Meio do Céu e casas, e avisa quando a Lua mudou de signo naquele dia (ela anda cerca de 13° por dia). Nunca supor meio-dia em silêncio.

### Céu de hoje (fase 1)

- Posição de cada astro, quais estão retrógrados, signo e fase da Lua, aspectos do dia e próximas mudanças de signo.
- Funciona sem cadastro nenhum.
- Reaproveita `getZodiacIngresses` (`src/constants/index.ts`) e `lunar-presentation.ts`.

### Trânsitos (fase 2)

- Aspectos dos astros de hoje com os do nascimento, com início, pico e fim. Um astro retrógrado pode passar três vezes pelo mesmo ponto: é um trânsito só, com três picos.
- Ordenar por duração e importância, e mostrar poucos por vez.

### Relações (fase 3)

- Mapas de outras pessoas e comparação com o da pessoa: afinidades e tensões. **Sem nota de compatibilidade.**
- São dados de nascimento de terceiros: só na conta de quem cadastrou, apelido no lugar do nome completo como sugestão, apagar a qualquer momento.

### Depois (fase 4)

Revolução solar, retornos, diário do céu e cruzamento com a Maré (fases 4a e 4b, publicadas). Quíron não está na biblioteca; entrou em 14/12/2026 por uma tabela do JPL Horizons (ver "Outros pontos").

## Como a fase 1 ficou

- **Código:** cálculo, fuso, cidades e textos em `src/lib/astrologia/`; telas em `src/components/astrologia/` e `src/pages/Astrolabio.tsx`; a análise em `src/pages/Panorama.tsx` e `src/components/panorama/`.
- **Menu:** o Astrolábio fica na constelação da Água (Espiritualidade); o Panorama ficou no Ar, onde a análise já estava. O Panorama ganhou ícone próprio e reusa a arte do Mapa na capa.
- **Dados:** `user.astrologia` (data, hora, "não sei a hora", cidade), sem migração. A data é a preferência de sempre; a cópia na conta serve aos outros aparelhos. Apagar remove hora e cidade e, se a pessoa marcar, também a data, inclusive as cópias do Repouso e do Caldeirão.
- **Cidades:** `src/data/astrologia/cidades.json`, gerado por `scripts/gerar-cidades.mjs` a partir do GeoNames (CC BY 4.0; crédito no cadastro e em `public/astrologia/`). São 11.376 lugares: Brasil (os 5.570 municípios; 9 vieram do centro do município no IBGE, porque o GeoNames não os traz com esse nome), Portugal e as maiores cidades do mundo.
- **Sem a hora:** posições do meio do dia local, ditas na tela; astro que trocou de signo no dia e aspecto que não vale o dia inteiro são marcados. A cidade é opcional nesse caso.
- **Textos:** Sol, Lua e Ascendente escritos signo a signo (36), e desde 14/12/2026 também Mercúrio a Plutão nos signos (96, `textos-planetas.ts`) e os dez astros nas casas (120, `textos-casas.ts`); os aspectos entre Sol, Lua, Mercúrio, Vênus e Marte têm texto próprio (39, `textos-aspectos.ts`), e os deles com Júpiter, Saturno, Urano, Netuno e Plutão também (125, `textos-aspectos-lentos.ts`), e os dos cinco lentos entre si (50, `textos-aspectos-geracionais.ts`), e os de Quíron e Lilith com os dez astros e entre si (105, `textos-aspectos-pontos.ts`); Quíron, Lilith e a Parte da Fortuna têm texto próprio em cada signo e em cada casa (72, `textos-pontos-extras.ts`; os Nodos têm a própria área); os trânsitos usam o texto do aspecto, o tom do astro que transita (11), o trânsito sobre o Ascendente e o Meio do Céu (22) e o de um astro sobre o próprio ponto do nascimento (52), em `textos-transitos.ts`; as comparações têm texto próprio em todos os 105 pares de pontos entre duas pessoas: 11 pares com um texto por aspecto (55, `textos-relacoes.ts`), 67 pares com um texto por grupo da tela, afinidade, encontro e tensão (201, `textos-ligacoes-*.ts`), e 27 pares com o Ascendente ou o Meio do Céu, um texto para os cinco aspectos (`textos-ligacoes-angulos.ts`). Só a frase "Entre vocês" fica como reserva. O retrógrado de Mercúrio a Plutão e de Quíron tem texto próprio por signo (108, `textos-retrogrados.ts`), depois do texto do signo; o céu de hoje tem uma frase de passagem. Todos marcados "em revisão". No Céu de hoje há um texto próprio de passagem.

### Conferência com o Swiss Ephemeris (10/12/2026)

Quatro mapas fictícios (São Paulo 1987 em horário de verão, Manaus 1962, Lisboa 1995, Reykjavik 2004) contra o `swetest` 3.00.01 de astro.com, a partir da hora universal. Ficam em `tests/astrologia/referencia.mjs`.

| Item | Maior diferença |
|---|---|
| Sol, Lua | 0,8″ |
| Mercúrio, Vênus, Marte, Plutão | 3″ |
| Júpiter, Saturno, Urano | 8″ |
| Netuno | 14″ |
| Ascendente, Meio do Céu e casas Placidus | 0,08″ |

Retrógrados e casa de cada astro iguais nos quatro. A conversão de hora local para universal é testada à parte: o `swetest` recebe a hora já convertida.

## Como a fase 2 ficou

Terceira aba do Astrolábio, "Trânsitos", com o cálculo em `src/lib/astrologia/transitos.ts`. Sem dado novo, sem migração e sem pontos.

- **Pontos do nascimento:** os 10 astros, o Ascendente e o Meio do Céu. Sem a hora saem a Lua (pode estar a até 7° do lugar), o Ascendente e o Meio do Céu, e a tela diz que as datas são aproximadas.
- **Astros de hoje:** do Sol a Plutão. A Lua fica de fora, porque o trânsito dela dura horas.
- **Tolerância:** 1° do ângulo exato para todos. É a escolha da implementação, mais justa que a do mapa; mudar é uma constante (`ORBE_DE_TRANSITO`).
- **Um trânsito só:** as idas e voltas do mesmo astro sobre o mesmo ponto são reunidas, com todos os picos. Quando o astro para e volta sem encostar, o ponto mais próximo aparece como pico "perto".
- **Na tela:** "De fundo, por meses" (dura mais de 45 dias), "Passando por estes dias" e "Começam nos próximos 30 dias", ordenados por importância (astro e ponto), quatro por vez. Cada linha tem uma régua do começo ao fim, com os picos e o dia de hoje.
- **Textos:** montados com o tema do astro, o do ponto e o tipo de aspecto, com uma pergunta para refletir. "Em revisão", como os demais.

## Como a fase 3 ficou

Quarta aba do Astrolábio, "Relações". Cálculo em `src/lib/astrologia/relacoes.ts`, tela em `src/components/astrologia/Relacoes.tsx`. Sem pontos.

- **Dados:** cada pessoa é uma linha em `astro_entries` (`kind = 'pessoa'`; `'diario'` fica reservado para a fase 4), migração `20261211190000_sync_astrologia.sql`, com as mesmas proteções das outras tabelas do sync. Entra na cópia de segurança. Apelido de até 40 letras; o cadastro pede o conhecimento da pessoa e diz que fica só na conta.
- **Comparação:** os 10 astros, o Ascendente e o Meio do Céu dos dois lados. Pares em que os dois são astros lentos ficam de fora, porque valem para uma geração inteira. Tolerância de 6° com Sol, Lua ou Ascendente, 4° entre os demais e 3° no sextil (escolha da implementação). Sem a hora de um lado, saem a Lua, o Ascendente e o Meio do Céu desse lado.
- **Na tela:** Sol, Lua e Ascendente lado a lado; "Afinidades" (trígono e sextil), "Encontros" (conjunção) e "Tensões" (quadratura e oposição), cinco por vez e **sem contagem nem nota**; "Onde um chega no outro" (Sol, Lua, Vênus e Marte de um nas casas do outro); e o mapa completo da pessoa, que pode ser alterado ou apagado.
- **Textos:** montados com os temas dos dois pontos e uma pergunta para conversar, "em revisão".

## Como a fase 4a ficou

Dicas do dia, revolução solar e retornos, sem tabela nova e sem pontos.

- **Dicas do dia** (`src/lib/astrologia/dicas.ts`, `src/components/astrologia/Dicas.tsx`): no Céu de hoje, a Lua do dia (um texto por signo), os aspectos a até 3° com Sol, Lua, Mercúrio, Vênus ou Marte (no máximo 2 de atrito, 1 conjunção e 2 de fluxo) e Mercúrio, Vênus ou Marte retrógrados. Nos Trânsitos, as três dicas mais fortes dos trânsitos em curso do mapa. Cada dica tem o conselho ("Evite conflitos"), o aspecto de onde vem ("Marte em quadratura com Saturno"), o que pode trazer e um gesto. Atrito (quadratura, oposição) pede cuidado, trígono e sextil são fluxo, conjunção é atenção. O título vem do astro que "manda" no par (Marte no atrito, Vênus no fluxo). Escolha da implementação: texto montado por astro (o excesso, o que favorece e um gesto), em vez de um texto por par de astros.
- **Limites de tom:** reflexão, sem previsão, saúde, dinheiro ou destino; o teste varre o ano inteiro atrás de palavras proibidas. Aparece "Um convite à reflexão, não uma previsão" e "Textos em revisão".
- **Revolução solar** (`ciclos.ts`): o instante exato em que o Sol volta à longitude do nascimento, no aniversário do ano (ou do ano seguinte, 30 dias depois dele), na hora do relógio do aparelho, com a Lua do instante e o céu do instante. Sem a hora de nascimento é dito que o instante varia até 12 horas. O Ascendente da revolução depende de onde a pessoa estiver e fica de fora.
- **Retornos de Saturno e de Júpiter** (`ciclos.ts`): as passagens do astro pelo ponto do nascimento até os 90 anos, agrupadas quando ele vai e volta (até três). Conferidos contra as posições do próprio motor (menos de 0,01°).
- Ambos ficam no fim da aba Trânsitos.

## Como a fase 4b ficou

Diário do céu e humor pela Lua, no fim do Céu de hoje. Sem pontos e sem migração.

- **Diário** (`diario.ts`, `DiarioDoCeu.tsx`): uma nota por dia, de até 2.000 letras, com o id igual ao dia (as edições do mesmo dia viram uma nota só em todos os aparelhos). Mostra a Lua, a fase e os retrógrados daquele dia, que são calculados, não guardados; dá para escrever sobre um dia que passou. Fica em `astro_entries` (`kind = 'diario'`), entra na cópia de segurança e no sync, e some com "Apagar". Não vai para serviço externo nem para IA.
- **Humor e Lua** (`mareECeu`): a média do humor da Maré (valor do dia) pelo signo e pelo elemento da Lua ao meio-dia de cada dia registrado. Só entram grupos com pelo menos 3 dias e só aparece com 9 dias ou mais no total ("coincide com, não causa"). A fase da Lua já era cruzada na própria Maré.
- Escolha da implementação: o diário e o cruzamento ficam no Céu de hoje, e não numa quinta aba, para não apertar as abas no celular.

## Outros pontos (14/12/2026)

Pedido de Matheus: Quíron, Lilith, Parte da Fortuna, Nodos, percentuais e o signo em cada casa. Sem migração e sem pontos.

- **Onde aparecem:** junto dos astros, na lista e na roda, no céu de hoje (sem casas nem Parte da Fortuna), no meu mapa e no mapa de cada pessoa. Todos entram nos percentuais (abaixo). Só Quíron e Lilith fazem aspectos, e por isso entram também nos trânsitos (nos dois papéis), nas dicas, na comparação entre pessoas (a até 4°, 3° no sextil, sempre com um lado pessoal) e na lista do céu da revolução solar; Quíron tem ainda o seu retorno, por volta dos 50 anos.
- **Nodos e Lilith** (`pontos.ts`): Nodo médio e apogeu médio da Lua pelas fórmulas de Meeus, o apogeu projetado na eclíptica. Conferidos com o Swiss Ephemeris (menos de 0,02° e 0,05°).
- **Parte da Fortuna:** Ascendente + Lua − Sol de dia e Ascendente + Sol − Lua de noite (Sol nas casas 7 a 12 é dia). Precisa da hora.
- **Quíron:** `quiron-dados.ts`, gerado da longitude eclíptica geocêntrica do JPL Horizons (solução JPL#171), de 1900 a 2100 a cada 20 dias, interpolada por quatro pontos. Conferido com o Swiss Ephemeris (menos de 0,02°). Fonte citada na tela. Os termos do JPL não tratam especificamente de tabelas numéricas; usamos com crédito.
- **Percentuais** (`equilibrio.ts`, decisão de Matheus em 14/12/2026): por peso. Sol e Lua 7; Ascendente, Meio do Céu e os dois Nodos 5; de Mercúrio a Plutão 4; Parte da Fortuna e Vértex 3; Quíron e Lilith 1. Os pesos foram ajustados para reproduzir a divisão que ele vê em outro serviço (um mapa só, não é a regra declarada deles) e não aparecem na tela. O Vértex é calculado só para esta conta, conferido com a Swiss Ephemeris, e não é desenhado nem listado. Sem a hora, Ascendente, Meio do Céu, Fortuna e Vértex ficam de fora.
- **Aspectos de Quíron e Lilith** (`aspectosDosPontos`): com os 10 astros e entre si, a até 5° (3° no sextil; escolha da implementação), numa lista à parte que a tela junta à dos astros. Sem a hora, marcados como incertos quando não valem o dia inteiro.
- **A jornada dos Nodos** (`JornadaDosNodos.tsx`, no meu mapa): o Sul como ponto de partida e o Norte como direção de crescimento, um texto por signo de cada lado, o eixo das casas e as idades dos retornos nodais (texto fixo). Reflexão, não destino.
- Textos novos "em revisão".

## Órbitas

Pedido de Matheus em 16/12/2026 (item 10 da seção Q), com um protótipo aprovado fora do código. Sem migração, sem servidor, sem IA e sem pontos.

- **Onde abre:** dentro do Astrolábio, sem quinta aba. "Ver as órbitas", no Céu de hoje, e "Ver a órbita", na leitura de um dos dez astros aberta ali. Meu mapa, Trânsitos e Relações não têm a entrada, porque a data deles pode não ser hoje.
- **Rota:** `/astrolabio/orbitas` (todos) e `/astrolabio/orbitas?astro=marte` (um só), em página carregada sob demanda. Antes de abrir, o app grava `?aba=ceu` no endereço, para o "voltar" cair no Céu de hoje. Trocar de astro substitui o endereço: um só "voltar" sai da tela.
- **Um motor só:** longitude, signo e retrógrado saem de `astros.ts`, e o "Agora" é o mesmo instante do Céu de hoje (`instanteDoCeu`, o meio da hora corrente). `orbitas.ts` acrescenta distâncias, posições em volta do Sol, trechos retrógrados, próxima mudança de signo, constelação e a Lua.
- **Visto do Sol:** órbitas num eixo fixo (a eclíptica de dezembro de 2026), para fecharem. Na visão geral, distância comprimida (logarítmica) ou real. Num astro só, em escala, com a linha que sai da Terra, passa por ele e aponta o signo. **Sem anel de signos:** o signo é a direção vista da Terra, e o anel em volta do Sol mostraria o errado.
- **Visto da Terra:** eclíptica da data, anel dos 12 signos com Áries à esquerda, como na roda. Num astro só, o caminho em um período próprio (de um ano, no Sol, a 248, em Plutão), com os trechos retrógrados em destaque.
- **Lua:** a Terra no centro, a direção do Sol, onde ela está, distância, próximas fases e os pontos mais perto e mais longe. A fase desenhada segue a preferência de hemisfério. A Lua do mapa mostra a mesma fase vista da Terra, e não o lado iluminado visto de cima (pedido de Matheus em 16/12/2026).
- **Tempo:** de 1800 a 2200, com barra, mover e pausar, um dia para trás ou para a frente, "Agora", data e período curto ou longo. Só anda a pedido. Com o tempo correndo em período de mais de 5 anos, a tela mostra o essencial e deixa as datas do retrógrado para a pausa.
- **Sem sobrepor:** o nome de cada astro vai para o primeiro lado livre; quem não couber fica só na lista. Tudo o que o mapa mostra está também em texto.
- **Coluna única:** como o app todo, no computador é a tela do celular no centro.
- **Testes** (`tests/astrologia/orbitas.test.mjs`): posições e retrógrados iguais aos do Céu de hoje, Júpiter e Marte retrógrados em 2026–2027, Plutão em Peixes em março de 2043 e a Lua cheia de 23/12/2026.

## Cálculo

- Biblioteca **`astronomy-engine`**, já instalada e usada na Lua. `Ecliptic(GeoVector(corpo, data, true))` devolve a longitude na eclíptica da data, que é a do zodíaco tropical.
- **Conferido em 10/12/2026:** Sol a 0,0000° no equinócio de março de 2026. Meio do Céu e Ascendente comparados com o trânsito e o nascer geométrico do Sol em 4 cidades (São Paulo, Manaus, Porto Alegre, Lisboa), em 16 datas de 1950 a 2026: erro máximo de 0,0001° e 0,0052°. Os mapas completos, com casas, estão na tabela acima.
- Fórmulas, com θ = tempo sideral local e ε = obliquidade verdadeira (`e_tilt(tempo).tobl`):
  - Meio do Céu = `atan2(sen θ, cos θ · cos ε)`
  - Ascendente = `atan2(cos θ, −(sen θ · cos ε + tan latitude · sen ε))`
- O Ascendente andou 0,9° em 4 minutos no teste (varia com o lugar e a hora). Por isso a hora e o fuso importam.
- **Fuso histórico:** converter a hora local pelo fuso IANA da cidade com `Intl`, que conhece os horários de verão brasileiros antigos (conferido para São Paulo em 1986, 1998 e 2018). Nunca usar o fuso do aparelho. Tratar a hora que não existiu e a que se repetiu na virada do horário de verão.
- **Placidus** não existe perto dos polos: nesses casos, casas de signo inteiro, com aviso.
- **Aspectos:** conjunção, sextil, quadratura, trígono e oposição. Tolerância proposta: 8° com Sol ou Lua, 6° entre os demais, 4° no sextil.
- Tudo é calculado no aparelho. Dado de nascimento não vai para serviço externo nem para IA.

## Cidades

Hoje o app só conhece Recife e Olinda (`src/lib/temporal/sanctuary-city.ts`). O módulo precisa de uma lista com latitude, longitude e fuso: todos os municípios do Brasil e as maiores cidades do mundo, dentro do app e carregada só nessa página. Candidata: GeoNames; **conferir a licença e a atribuição antes de usar**. Quem não achar a cidade informa coordenadas e fuso à mão.

Desde 24/12/2026 a mesma lista serve ao lugar de onde a pessoa olha o céu (`src/lib/temporal/localizacao.ts`), que continua sendo outra preferência.

## Textos

- Escritos para o app, nunca copiados de sites ou livros. Marcados "em revisão" até alguém conferir, como o mapa de inglês.
- Tom de reflexão ("pode aparecer como…"). Nada de previsão, saúde, dinheiro ou destino.
- Fase 1: astro em signo (120), astro em casa (120), Ascendente em signo (12) e aspectos. Para não segurar a entrega: primeiro Sol, Lua e Ascendente; nos demais, um texto montado com o que o astro, o signo e a casa representam.
- Arquivos estáticos em `src/lib/astrologia/`, fora do servidor.

## Dados

- A data de nascimento já vive em `src/lib/sanctuary/zodiac.ts` (no aparelho) e em cópias de `user.repouso` e da alimentação. **Não criar outra cópia editável:** o módulo lê e grava a mesma preferência.
- Hora, cidade, coordenadas e fuso vão para a conta, para o mapa aparecer em todos os aparelhos. O mapa calculado não é guardado.
- Fase 1: avaliar um campo no perfil, como `user.repouso`, que pode dispensar migração. Fase 3: tabela por registro no `progress_sync`. **Todo SQL é mostrado a Matheus antes de ser aplicado.**
- Dado sensível: botão para apagar, que remove do aparelho e da conta.

## Pontuação

Nenhuma. Abrir a página, cadastrar o mapa ou ler um texto não paga, e o céu não altera pontos, Prana nem tetos ([capítulo 03](../01-Domain-Core/03-Astrology-Engine.md)). Se um dia houver prática que pague (diário do céu, meditação), a regra é decisão de Matheus.

## Fases

1. **Meu mapa e Céu de hoje:** rotas, cadastro, lista de cidades, cálculo com testes, roda, lista, textos. Inclui passar a análise atual para Panorama.
2. **Trânsitos.**
3. **Relações.**
4. **Revolução solar, diário do céu e cruzamentos.**
