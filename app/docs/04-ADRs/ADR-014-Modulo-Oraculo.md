---
title: "ADR-014: Módulo Oráculo (tarô)"
date: "2026-12-10"
status: "Aceito — decisões aprovadas por Matheus em 10/12/2026; fase 1 publicada em 11/12/2026, com a arte de 1909; fase 2 publicada em 14/12/2026; fase 3 publicada em 14/12/2026; fase 4 publicada em 14/12/2026, com a IA a pedido como funcionalidade futura"
---

# ADR-014: Módulo Oráculo (tarô)

## Contexto

Matheus quer um módulo de tarô: salvar leituras físicas, fazer leituras virtuais, informações das cartas, paralelos, modelos de tiragem, anotações e rituais de leitura. Entra em **Espiritualidade** (`area-espiritualidade`, Água), ao lado da astrologia ([ADR-013](ADR-013-Modulo-Astrologia.md)).

O tarô já se divide nos quatro elementos do app: **Paus é Fogo, Copas é Água, Espadas é Ar e Ouros é Terra**. Os 22 arcanos maiores ficam acima dos naipes.

O centro do módulo é o **diário de leituras**. Sortear cartas é a parte fácil; o valor está em reler o que saiu, com a própria anotação, ao lado do resto da vida registrada no app.

## Decisões de Matheus (10/12/2026)

1. **Nome: Oráculo** (`/oraculo`). Deixa espaço para runas e I Ching. "Arcano" confundiria com o Cassino Arcano.
2. **Pontos: nenhum.** Abrir, sortear, registrar, anotar ou estudar não paga e não mexe em Prana. Assim ninguém tira carta por XP.
3. **Tom de reflexão, sem previsão**, o mesmo do Astrolábio.
4. **Arte: Rider-Waite-Smith de 1909**, a partir de digitalizações da edição original.
5. **IA só a pedido**, leitura por leitura, e só na última fase.
6. **O Oráculo vem antes dos Chakras.** A construção começa depois de publicada a fase 1 do Astrolábio.

## Desenho

### Leituras (fase 1)

- **Física:** a pessoa escolhe a tiragem, toca na posição e procura a carta por naipe ou nome. Cada carta pode ser normal ou invertida. A mesma carta não entra duas vezes. A data pode ser passada.
- **Virtual:** embaralhar, cortar, escolher do leque e virar uma a uma.
  - Sorteio com `crypto.getRandomValues` e embaralhamento de Fisher-Yates sem viés, nunca `Math.random`.
  - A ordem do baralho e as inversões são definidas ao embaralhar. Cada carta escolhida é **gravada antes de virar**: fechar o app e voltar continua a mesma leitura, sem novo sorteio.
  - Dá para embaralhar e cortar quantas vezes quiser até escolher a primeira carta; depois dela, o baralho não muda mais.
  - Dá para abandonar uma leitura. Ela fica no diário como "não terminada", e a pessoa pode apagá-la.
  - Invertidas são opcionais (preferência da pessoa).
  - Com movimento reduzido, as cartas só trocam de face. Tudo funciona pelo teclado e tem texto para leitor de tela.
- **Carta do dia:** uma por dia local, virtual ou física. Cartão `oraculo` no Santuário (`src/lib/santuario/painel.ts`).
- **O que cada leitura guarda:** data, pergunta (opcional), tiragem, cartas e posições, anotação por carta e anotação geral.
- **Diário:** lista por data, com busca por carta e por texto da pergunta.

### Tiragens

- **Prontas na fase 1 (6):** uma carta; três cartas (situação, obstáculo, conselho; com a opção passado, presente, futuro); dois caminhos; ferradura; cruz celta; **Quatro Elementos**, própria do app (o que agir, saber, sentir e sustentar, com os verbos da rosa do menu).
- **Fase 2:** lua nova, lua cheia, ano em 12 casas e o **editor**, em que a pessoa cria posições, nomes e perguntas.
  - **Como ficou (14/12/2026):** Lua nova (5 cartas, em arco: semente, solo, cuidado, obstáculo, primeiro passo), Lua cheia (5: o que a luz mostra, colheita, soltar, gratidão, seguir) e O ano (13: o tema no centro e doze em volta), em duas versões: as doze casas, na roda do mapa (casa 1 à esquerda, 10 no alto), ou os doze meses, como o relógio. Perto da lua nova ou da cheia (uns dois dias antes e depois, pela mesma efeméride do app), a nova leitura sugere a tiragem da fase, sem escolher por você.
  - **O editor (14/12/2026):** nome, descrição opcional e de 1 a 13 posições, cada uma com nome e pergunta opcional; dá para partir de uma tiragem pronta, subir, descer e tirar posições. Fica em `tiragensDoOraculo` (`src/lib/oraculo/tiragens-proprias.ts`) e vira linhas de `kind` `tiragem`, com id `propria-<uuid>`, que nunca coincide com o de uma pronta. Sem migração. A tiragem própria não tem desenho de mesa: as cartas vão em fileiras de quatro. Editar mantém o id das posições que já existiam.
- A leitura guarda uma **cópia** das posições. Editar ou apagar uma tiragem não muda leituras antigas.
- No celular, a cruz celta e o ano não cabem com todas as cartas legíveis: a mesa mostra o desenho, e uma lista ao lado ou embaixo traz cada posição.

### As cartas

- Ficha com imagem, palavras-chave, significado normal e invertido, símbolos, elemento e, na fase 3, a astrologia.
- **Minha anotação** sobre cada carta (fase 2), com as leituras em que ela apareceu. Com o tempo vira o livro de tarô da própria pessoa.
- A carta é identificada por um ID estável (`maior-forca`, `copas-03`), nunca pelo número: Força e Justiça trocam de lugar (8 e 11) conforme a tradição do baralho.

### Ritual de leitura (fase 2)

- Roteiro opcional, com cada passo podendo ser pulado: respirar, formular a pergunta, embaralhar, abrir, interpretar, encerrar.
- Ajuda com a pergunta: sugerir trocar "vai dar certo?" por "o que preciso enxergar?". É só sugestão; o app não bloqueia nem analisa a pergunta.
- Cuidado do baralho: limpeza, consagração e descanso, com data. Se a pessoa quiser um lembrete recorrente, ela cria um ciclo comum; o módulo não cria hábito paralelo.

**Como ficou (12/12/2026):** "Fazer com ritual" é uma marca na nova leitura, lembrada só neste aparelho. Respirar e formular a pergunta vêm antes de abrir a leitura, com cinco ideias de pergunta e a sugestão de trocar "vai dar certo?" por "o que preciso enxergar?"; os outros quatro passos aparecem num quadro na mesa, que segue o momento da leitura (`src/lib/oraculo/ritual.ts`). Todo passo tem "pular", e o quadro tem "Esconder o ritual". A leitura guarda `ritual: true`, sem migração. Os textos ficam "em revisão".

**O cuidado do baralho (14/12/2026):** fica na aba Cartas, abaixo das 78. Cada registro tem o tipo (limpeza, consagração ou descanso), o dia (até hoje) e uma nota opcional de até 500 caracteres. Mostra a última data de cada tipo e a lista, do mais novo ao mais antigo. Fica em `cuidadosDoBaralho` (`src/lib/oraculo/cuidado.ts`) e vira linhas de `kind` `baralho`, uma por registro, com id `cuidado-<uuid>`. Sem migração, sem lembrete próprio e sem pontos; o texto da tela sugere criar um ciclo comum para lembrar.

### Revisitar (fase 2)

Ao salvar, a pessoa pode marcar 7 ou 30 dias. Na data, o Oráculo mostra a leitura e pergunta "o que fez sentido?". A resposta é texto livre, **sem nota de acerto**. O aviso aparece dentro do app; notificação depende do Web Push e, se houver, nunca mostra a pergunta nem as cartas.

**Como ficou (11/12/2026):** a revisita fica dentro da própria leitura (`revisita: { prazo, dia, resposta?, respondidaEm? }`), então vai junto no sync e na cópia, sem migração. Os dias contam de quando a pessoa marca. A escolha aparece no fim da leitura, também antes de guardar; no dia, a leitura entra em "Para revisitar" na aba Ler e mostra a pergunta, com "Lembrar de novo em 7 dias" e "Não revisitar". Depois de respondida, a data não muda; a resposta pode ser reescrita. Ainda sem aviso fora do Oráculo.

### Paralelos (fase 3)

- **Dentro da leitura:** elemento dominante e ausente, quantidade de arcanos maiores, números repetidos, figuras da corte. O equilíbrio é da leitura e não se soma nem se compara com os pontos elementais do app.
- **Ao longo do tempo:** cartas mais e menos frequentes. Com poucas leituras, repetição é comum só por acaso: mostrar a partir de um mínimo de cartas tiradas, com o total ao lado, e nunca dizer que a frequência significa algo.
- **Com o app:**
  - Maré do dia, só leitura;
  - fase da Lua (`src/components/temporal/celestial/lunar-presentation.ts`);
  - Astrolábio: as cartas do Sol, da Lua e do Ascendente da pessoa, e a carta do decanato em que o Sol está hoje. O Ascendente só aparece com a hora de nascimento informada.
- São curiosidades lado a lado, sem afirmar causa.

**Como ficou dentro da leitura (14/12/2026):** em "A leitura inteira", a contagem por naipe (Paus, Espadas, Copas, Ouros, na ordem da rosa) e de arcanos maiores, e frases com "pode" para: elemento dominante (só com dois ou mais e sem empate), naipes ausentes (a partir de quatro cartas e com algum menor), maiores (metade ou mais, todos, ou nenhum a partir de cinco cartas), números repetidos nos menores, duas ou mais figuras da corte e metade ou mais de invertidas. Só a partir de três cartas, e só com a mesa inteira virada ou a leitura encerrada, para não falar de ausência no meio. Calculado na hora (`src/lib/oraculo/paralelos.ts`), nada guardado e nada no servidor. A tela diz que não soma nem se compara com os pontos.

**Como ficou ao longo do tempo (14/12/2026):** no alto do Diário, fechado por padrão, "Cartas ao longo do tempo", com o período (tudo, 12 meses ou 3 meses). Só a partir de 40 cartas tiradas no período; antes disso, a tela diz quantas já saíram e por que espera. Depois: o total de cartas e de leituras, quantas vezes cada uma das 78 sairia em média, as que mais saíram (até cinco, só com duas vezes ou mais, com as invertidas; um empate no corte sai inteiro, para a lista não escolher entre cartas iguais), maiores e naipes em porcentagem ao lado da parte de cada um no baralho (28% e 18%), e a lista das que ainda não saíram. A tela diz que sair mais vezes não quer dizer mais importância e que nada soma pontos. Calculado na hora (`src/lib/oraculo/no-tempo.ts`), sem servidor.

**Como ficou com a Lua e a Maré (14/12/2026):** em "A leitura inteira", uma linha com a fase da Lua ao meio-dia do dia da leitura e a parte iluminada (`lunarSnapshot`), e o humor da Maré naquele dia, com a mesma média da Maré; quem não tem nenhum registro na Maré não ouve falar dela. No painel do Diário, no mesmo período das cartas: as leituras pelo quarto da Lua (nova, crescente, cheia, minguante; 90° cada, quase o mesmo tempo), só a partir de 12 leituras e com a lembrança de que, por igual, seria perto de 25% em cada; e o humor médio da Maré nos dias com leitura contra os outros dias com registro, pelo mesmo cruzamento da Maré (três dias de cada lado). O Oráculo só lê a Maré, nunca grava nela; a tela diz que nada afirma causa. Calculado na hora (`src/lib/oraculo/com-o-app.ts`), sem servidor.

**Como ficou com o Astrolábio (14/12/2026):** no alto da aba Cartas, fechado por padrão, "As cartas no céu": a carta do decanato em que o Sol está hoje e, com o mapa do Astrolábio, as cartas do Sol, da Lua e do Ascendente da pessoa (o trunfo do signo e a carta do decanato). Sem a hora, o mapa é do meio-dia: não há Ascendente, a Lua fica só no signo (dois, se trocou naquele dia) e o Sol, perto de uma troca, mostra os dois decanatos possíveis. A ficha de cada carta ganha o atributo: o signo, planeta ou elemento do trunfo e o decanato das cartas de 2 a 10; ases e figuras ficam sem, porque o Book T os divide de outro jeito. O Oráculo só lê o mapa, calculado no aparelho (`src/lib/oraculo/astrologia.ts`).

**Como ficou o modo estudo (14/12/2026):** na aba Cartas, "Estudar as cartas", com o resumo do que já foi estudado e do que pede revisão. Rodadas de dez cartas, de todas, dos maiores ou de um naipe: primeiro as que pedem revisão, das mais atrasadas, depois cartas ainda não vistas, embaralhadas com o mesmo acaso das leituras. A imagem vem primeiro; "Mostrar" traz o nome, as palavras e o atributo da Golden Dawn, e a pessoa diz se lembrou. A regra é a do vocabulário do Idiomas: lembrou, a carta volta em 1, 3, 7, 14, 30 e 60 dias; não lembrou, volta amanhã. A tela avisa que, nos maiores e nas figuras, a arte de 1909 traz o nome em inglês. Um registro por carta (`estudo-<carta>`, `src/lib/oraculo/estudo.ts`), no sync como `kind = 'estudo'` da `oracle_entries`, pela migração `20261214180000_oraculo_estudo.sql`, que só troca a regra do `kind`, aplicada em 14/12/2026 com o "sim" de Matheus. Estudar não dá pontos.

**Como ficou o exportar (14/12/2026):** no fim do Diário, "Exportar o Oráculo", só por ação da pessoa e com o arquivo no aparelho. CSV com BOM, uma linha por carta virada (a leitura sem carta virada sai numa linha só), com o campo que parece fórmula virando texto; JSON com as leituras, as tiragens próprias, as anotações das cartas, os cuidados do baralho e o estudo, com ids e nomes. Duas marcas, desligadas por padrão: "Incluir as perguntas" e "Incluir as anotações" (da leitura, de cada carta na mesa, da revisita, "minha anotação" e a nota do cuidado). O monte sorteado nunca sai. Código em `src/lib/oraculo/exportar.ts`.

**Como ficou a foto da mesa (14/12/2026):** na leitura física, "Foto da mesa", com guardar, trocar e apagar. Uma foto por leitura, só neste aparelho, no IndexedDB (`ce-oraculo`), como os Momentos: uma cópia WebP com o lado maior de 1600 px, sem o original e sem os dados escondidos da imagem. Não vai para a conta, não sincroniza e não entra na cópia de segurança nem no exportar; a tela diz isso. Apagar a leitura ou o diário apaga a foto, e excluir a conta apaga o banco junto com os outros. Uma leitura apagada em outro aparelho deixa a foto aqui até o diário ser apagado. Código em `src/lib/oraculo/foto-da-mesa.ts`.

**Como ficaram os vários baralhos (14/12/2026):** Matheus decidiu que são os baralhos físicos da pessoa, sem arte nova; outro baralho com arte no app (um Marselha antigo, por exemplo) pediria nova conferência de licença, textos próprios e não seguiria a Golden Dawn, e fica de fora. Na aba Cartas, "Meus baralhos": cadastrar pelo nome, com nota, editar, guardar (sai das escolhas e segue no histórico) e apagar. A leitura física e o cuidado dizem com qual, guardando o id e o nome como era, então uma leitura com um baralho apagado continua com o nome; dá para trocar depois, na própria leitura. A próxima leitura física já vem com o último baralho usado. O Diário e "ao longo do tempo" filtram por baralho, pelo baralho do app ou por "meu baralho, sem dizer qual"; o exportar leva o baralho. As cartas na tela seguem com a arte de 1909, como referência. No sync, cada baralho é uma linha do mesmo `kind = 'baralho'` do cuidado, separada pelo prefixo do id (`meu-baralho-`), sem migração; o app antigo lê essas linhas como cuidado inválido, não mostra e não apaga. Código em `src/lib/oraculo/meus-baralhos.ts`.

### Correspondências astrológicas

Sistema da tradição da Golden Dawn, com os sete planetas antigos (sem Urano, Netuno e Plutão, que são acréscimo moderno).

| Carta | Atributo | Carta | Atributo |
|---|---|---|---|
| Louco | Ar | Justiça | Libra |
| Mago | Mercúrio | Enforcado | Água |
| Sacerdotisa | Lua | Morte | Escorpião |
| Imperatriz | Vênus | Temperança | Sagitário |
| Imperador | Áries | Diabo | Capricórnio |
| Hierofante | Touro | Torre | Marte |
| Enamorados | Gêmeos | Estrela | Aquário |
| Carro | Câncer | Lua | Peixes |
| Força | Leão | Sol | Sol |
| Eremita | Virgem | Julgamento | Fogo |
| Roda da Fortuna | Júpiter | Mundo | Saturno |

As 36 cartas numeradas de 2 a 10 correspondem aos 36 decanatos (fatias de 10° do zodíaco), na ordem caldeia dos planetas: 2, 3 e 4 de cada naipe nos signos cardinais, 5, 6 e 7 nos fixos, 8, 9 e 10 nos mutáveis. O 2 de Paus, por exemplo, é Marte em Áries.

Tabela e decanatos consultados em 10/12/2026 no [guia da Kerykeion](https://www.kerykeion.net/content/learn-tarots/guides/Tarot_Astrology_Correspondences), que não diz de qual tradição os tirou. **Conferidos em 14/12/2026 no Book T** ("The Tarot", manuscritos da Golden Dawn): a tabela dos 22 trunfos com a letra e o atributo bate inteira, com o Julgamento como "Espírito e Fogo" e o Mundo como "Terra e Saturno"; a dos 36 decanatos, que o Book T começa no primeiro de Leão (5 de Paus, Saturno), bate carta por carta, inclusive Marte repetido no 10 de Copas e no 2 de Paus. O teste `tests/oraculo/astrologia.test.mjs` compara o código com a tabela do Book T. Outras tradições usam outras tabelas; a tela diz qual é esta.

## Arte das cartas

Conferido em 10/12/2026, lendo pela API da Wikimedia Commons a página de cada arquivo. É a leitura das fontes, não um parecer jurídico. As imagens entraram no app em 11/12/2026, conferidas a olho uma a uma.

**Os desenhos estão livres.** Pamela Colman Smith, a ilustradora, morreu em 1951, e Arthur Waite em 1942. Pelo prazo de 70 anos após a morte (no Brasil, arts. 41 e 45 da Lei 9.610/1998), estão em domínio público desde 2022. Nos Estados Unidos, pela data de publicação.

**Conjunto escolhido: ["Roses & Lilies"](https://commons.wikimedia.org/wiki/Category:Rider-Waite_tarot_deck_(Roses_%26_Lilies)), a edição de 1909.**
- As 78 cartas estão lá, sem falta nem repetição, com 812 a 860 px de largura, 23 MB ao todo.
- As 78 declaram a mesma licença (`PD-old-70-expired`), a mesma autora e a mesma origem: baralho da coleção de **Saskia Jansen**, digitalizado por ela, vindo de um blog japonês que não abre mais. Nenhuma tem aviso de disputa ou pedido de remoção.
- **O que falta:** a licença fala do desenho, não da digitalização, e o campo de permissão está vazio. Um vendedor declara ter recebido [autorização dela](https://www.makeplayingcards.com/sell/marketplace/1909-roses-lilies.html) para editar e vender as imagens, sinal de que ela pode considerá-las suas. A lei brasileira protege fotografias (art. 7º, VII) e não diz se a cópia fiel de um desenho livre conta como obra nova; não foi achada decisão que resolva isso.
- **Risco: baixo, não nulo.** O crédito a ela fica na tela "Sobre as cartas". **Matheus, 11/12/2026:** usar as imagens já e mandar a mensagem pedindo o aval depois, com o módulo consolidado. Se ela recusar, trocar o conjunto.

**Alternativas conferidas:**

| Conjunto | Situação |
|---|---|
| "Pam-A" (TaionWC), 78 cartas, cerca de 1.100 × 1.920 px | Reserva. Também vem de um blog, sem dizer quem digitalizou |
| "Geldard", 78 cartas, 2.100 × 3.600 px | Não usar: a origem declarada é só "Wikimedia Commons" |
| Biblioteca de Yale (ENG 38) | Não serve: baralho de cerca de 1937, com só 10 cartas digitalizadas |

**Regras:**
- **Versões recoloridas podem ter direitos próprios.** Não usar a edição da US Games nem imagem achada na internet sem origem.
- "Rider-Waite" pode ser marca registrada: não usar como nome do módulo nem do baralho na tela.
- O verso é desenho próprio do app. O verso original, com rosas e lírios, tem autoria incerta.
- Converter para WebP em dois tamanhos (miniatura e ficha) e carregar só quando aparecem, em `public/oraculo/`, com um arquivo de origem e licença ao lado. O nome do arquivo é o ID da carta, para trocar o conjunto sem mexer no código.
- Sem imagem, a carta mostra nome, naipe e número, e a leitura funciona.

## Textos

- Escritos para o app, nunca copiados de livros ou sites. Marcados "em revisão" até alguém conferir.
- "Pode falar de…", nunca "vai acontecer". Nada sobre saúde, morte, gravidez, dinheiro ou destino como previsão. Morte, Torre, Diabo e 10 de Espadas merecem cuidado extra: sem susto e sem suavizar até perder o sentido.
- São 156 textos (78 cartas, normal e invertida). Para não segurar a entrega:
  - **Fase 1, 100 textos:** os 22 maiores nos dois sentidos e os 56 menores no sentido normal. O menor invertido mostra o texto normal com uma explicação geral do que é ler invertido.
  - **Fase 2, 56 textos:** os menores invertidos. Publicados em 11/12/2026: as 78 cartas têm texto próprio nos dois sentidos, e a explicação geral saiu.
- Arquivos estáticos em `src/lib/oraculo/`, fora do servidor, carregados só nesta página.

## Dados

- Uma tabela nova por registro no `progress_sync`, no molde de `languages` (`20261210200000_sync_idiomas.sql`, lista em `src/lib/sync/records.ts`). Proposta: `oracle_entries`, com `kind` para `leitura`, `tiragem`, `nota` e `baralho`, para uma migração só atender às quatro fases. **O SQL é mostrado a Matheus antes de ser aplicado.**
- **Como ficou na fase 1:** as leituras ficam em `leiturasDoOraculo` (`src/stores/app/oraculo.ts`) e viram linhas de `kind` `leitura`. Cada gesto é aplicado à versão mais recente da leitura. O módulo abre pelo menu, pelo cartão do Santuário e pela subárea Autoconhecimento, em Espiritualidade.
- **Como ficou a anotação por carta (fase 2):** fica em `notasDoOraculo` (`src/lib/oraculo/notas.ts`) e vira linhas de `kind` `nota`, uma por carta, com o id `nota-<carta>`: dois aparelhos escrevendo sobre a mesma carta mexem na mesma linha. Sem migração. A ficha mostra a anotação e as leituras em que a carta saiu aberta; a leitura mostra a anotação junto do texto da carta. Apagar as leituras não apaga as anotações.
- Na migração, `progress_sync.tables()` é recriada com a lista inteira: partir da versão em vigor no dia, para não derrubar tabela criada depois deste texto.
- Fotos da mesa (fase 4): **Matheus, 14/12/2026: ficam no aparelho por enquanto.** Se um dia forem para a conta: bucket privado, no molde de `capas`, com as mesmas regras de acesso por conta e os arquivos apagados antes da conta, com o sim de Matheus.
- **Conteúdo íntimo:** perguntas e anotações não aparecem em notificação nem no cartão do Santuário (ele mostra só a carta do dia). Botão para apagar uma leitura ou todas.
- Exportar segue a regra da Maré: só por ação da pessoa, e perguntas e anotações ficam fora a menos que ela marque.

## IA (fase 4)

**Matheus, 14/12/2026: a IA será implementada futuramente; até lá, é funcionalidade futura.** As regras abaixo valem quando ela vier.

Vale a regra já decidida na Maré ([ADR-007](ADR-007-Modulo-Mare.md)): só a pedido, mostrando antes o que vai, texto da pessoa só se ela marcar, resposta não guardada. Nunca vão dados de nascimento. Reconhecer as cartas por foto também seria IA e segue a mesma regra, com a pessoa conferindo carta por carta.

## Fases

1. **Base:** rota, menu, 78 cartas com arte e textos, carta do dia, leitura física e virtual, 6 tiragens, diário, cartão no Santuário, tabela no sync, testes (baralho com 78 cartas únicas, sorteio sem repetição e sem viés, leitura retomada sem novo sorteio, ida e volta no sync).
2. **Profundidade:** ritual guiado, editor de tiragens, tiragens da Lua e do ano, minha anotação por carta, revisitar, menores invertidos.
3. **Paralelos:** padrões da leitura e do tempo, Maré, Lua e Astrolábio.
4. **Conveniência:** modo estudo com revisão espaçada, vários baralhos, foto da mesa, exportar, IA a pedido.

## Fora do escopo

Previsão, nota de acerto, leitura compartilhada ou pública, leitura sobre outra pessoa com os dados dela, e baralhos comerciais com arte protegida. Runas, I Ching e outras artes entraram em 24/12/2026 pela [ADR-031](ADR-031-Modulo-Altar.md), fase 9: uma linha por consulta em `oracle_entries`, de `kind` `consulta`.
