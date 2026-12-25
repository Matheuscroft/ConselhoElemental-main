---
title: "ADR-022: Módulo Ateliê (artes)"
date: "2026-12-18"
status: "Aceito — Matheus, 18/12/2026: ideia, as três regras para não pagar duas vezes, os pontos e as sugestões da seção 'Respostas'; nome Ateliê, com as musas dentro. SQL das tabelas e regra atelie-v1 aprovados por ele em 18/12/2026; fase 1 construída. Em 19/12/2026: área nova Terra › Técnica para a prática, divisão pela atividade e telas novas (fase 5, construída no ramo feat/atelie-fase5)"
---

# ADR-022: Módulo Ateliê (artes)

## Contexto

Matheus quer um módulo para as artes: desenho, pintura, canto, instrumentos, dança, teatro, escrita, fotografia e outras. Cada arte é personalizada, tem um plano de ensino e acompanha estudo, prática, criação, ensaios, aulas, apresentações, shows e mostras. Celular primeiro, sem IA (funcionalidade futura no app inteiro).

**XP e pontuação só mudam com aprovação explícita de Matheus.** Os pontos deste ADR foram aprovados por ele em 18/12/2026; qualquer mudança neles pede um novo sim.

## Arte é Fogo?

As tradições não põem a arte num elemento só:

| Elemento | Na tradição | Face da arte |
|---|---|---|
| Fogo | Paus no tarô hermético; Leão e a casa 5 (criação, expressão, palco) | Expressão e apresentação |
| Água | Chakra sacral (elemento Água, criatividade); Netuno e Peixes (música, imaginação, dança); Copas | Emoção, imaginação e inspiração |
| Terra | Touro (voz, mãos, escultura); o ofício artesanal | Técnica, repetição, corpo |
| Ar | Libra (estética, harmonia); Mercúrio (escrita) | Teoria e composição |

Decisão (Matheus, 18/12/2026), seguindo o padrão do Ofício: **área primária sempre Fogo › Arte & Expressão** (`area-arte`, que já existe em Fogo) e **secundária pela natureza do que foi feito**, na divisão que já existe (divide, não soma).

| Tipo de sessão | Secundária |
|---|---|
| Prática técnica (escalas, estudos de traço, aquecimento) | Terra: Técnica (área nova, de 19/12/2026), em todas as artes |
| Criação autoral, improviso, composição livre | Água: Emoções |
| Estudo de teoria (harmonia, partitura, perspectiva, roteiro) | Ar: Estudos |
| Ensaio | Fogo inteiro |

Os 30% caem só na área, sem subárea, como a parte secundária no Liceu, no Ofício e na Leitura.

**Até 19/12/2026** a prática ia para Saúde Física (dança, teatro, circo e demais) ou Casa (artesanato, cerâmica, escultura). Matheus trocou as duas: no app, Saúde Física é cuidado clínico (check-up, dentes, pele) e Casa é limpeza, organização e decoração; nenhuma fala de técnica. Exercício Físico e Disciplina e Rotina também foram vistos e recusados: as subáreas de um são modalidades de treino, as do outro são rotinas e construção de hábitos. As sessões já registradas ficam onde caíram; o app não recalcula o passado.

### Área nova: Técnica (Matheus, 19/12/2026)

- **Terra › Técnica**, `area-tecnica`, descrição "Aperfeiçoar a execução pela repetição". Na tradição, a técnica é a face de Terra da arte (repetição, corpo, mãos, matéria), e nenhuma área de Terra falava disso. Não é subárea de Arte porque aí os 30% não sairiam de Fogo.
- **Subáreas**, pelo que se treina: Corpo e voz, Instrumento, Mãos e materiais, Equipamento e edição, Escrita.
- **Catálogo universal:** entra em `src/constants/areas-with-subareas.ts`, junto das outras áreas de Terra. O catálogo é constante de código, igual para todas as contas, então a área aparece para quem já tem conta e para quem ainda vai criar, sem SQL e sem passo de migração. Serve também a ciclos e encargos que a pessoa criar fora do Ateliê.
- Precisa de um glifo próprio em `src/components/elemental/glifos-area.ts`, como as outras áreas. Conferir os testes que listam ou contam áreas e a página do elemento.
- Água continua em Emoções e Ar em Estudos, sem subárea nova. Uma área de Água para a criação ("Imaginação") bateria com Ar › Criatividade, que já existe.

### A divisão sai da atividade

A pessoa não escolhe os 30% na sessão. Cada tipo de arte tem as suas **atividades**, em botões, e a atividade já diz o tipo de sessão. No canto: aquecimento vocal e técnica (prática), repertório (prática), teoria e percepção (estudo), composição e improviso (criação), ensaio. A folha da sessão mostra a divisão numa linha só de leitura ("70% Fogo · Canto / 30% Terra · Técnica"). O seletor "Os 30% de fora de Fogo" sai.

## Nome e musas

**Ateliê** (Matheus, 18/12/2026), rota `/atelie` e cada arte em `/atelie/:arteId`.

As musas ficam dentro do Ateliê: cada tipo de arte tem uma musa como padroeira, nos textos, no visual e no cartão da arte. Euterpe (música e instrumentos), Polímnia (canto), Terpsícore (dança), Melpômene e Tália (teatro), Calíope e Érato (escrita e poesia). Artes visuais e artesanato não têm musa clássica; sugestão: Atena Ergane, padroeira dos ofícios manuais. Textos em rascunho.

## Sem pagar duas vezes (aprovado por Matheus, 18/12/2026)

Uma atividade paga num lugar só. O outro módulo mostra, liga e não paga.

1. **Ofício, para quem vive de arte.** O que é trabalho (show pago, cachê, aula dada, encomenda) paga no Ofício, num trabalho de natureza "Ação / liderança / criação" com `area-arte` (já é uma opção em `src/lib/oficio/jornada.ts`). Um evento do Palco marcado "foi trabalho" fica ligado ao trabalho do Ofício e não paga no Ateliê; o app oferece criar o registro no Ofício a partir dele (regime flexível). Tempo dentro de um turno do Ofício não paga no Ateliê. A prática fora do trabalho paga no Ateliê normalmente.
2. **Treinos, para a dança.** Uma aula ou prática de dança é registrada uma vez só. No Ateliê, é arte, e paga ali. Quem faz dança como exercício (ritmos de academia) registra no Treinos, e o Ateliê não a vê. Ligação opcional (fase 4): os minutos de dança do Ateliê aparecem no "Corpo trabalhado" do Treinos (ADR-021) como cardio, sem pagar.
3. **Liceu, para curso de música, dança, teatro ou desenho.** As aulas regulares (escola de música, de dança, de teatro, professor particular com horário fixo) são cadastradas no Liceu, como curso ligado a uma arte. A disciplina ganha o campo "arte ligada", como já tem "idioma ligado". **A aula marcada "fui" paga pelo Liceu**; o Ateliê mostra as aulas de hoje sem pagar. **A sessão de estudo ou prática dessa disciplina paga no Ateliê** e o Liceu só mostra os minutos, como Idiomas faz hoje (ADR-018, resposta 5). O Ateliê não tem grade de aulas própria: um modelo de aulas só no app.

## Desenho

### O que o app não faz

- Não ensina a arte nem avalia a obra: registra, organiza e mostra a evolução.
- Não paga talento, prêmio, público ou venda.
- Sem IA nesta versão.

### Arte da pessoa

Cada arte é um cadastro próprio, a partir de um tipo do catálogo. O tipo sugere os campos e a musa; tudo é editável.

| Grupo | Tipos | Campos próprios | Subárea de Arte |
|---|---|---|---|
| Música | Instrumento (qual), canto | Afinação, BPM de referência, repertório; extensão vocal no canto | Música; Canto (nova) |
| Cênicas | Teatro, dança (estilo), circo, stand-up | Personagens, textos, coreografias, estilos | Teatro; Dança |
| Visuais | Desenho, pintura, escultura, cerâmica, artesanato | Materiais, técnicas, séries | Pintura vira "Desenho e pintura"; Artesanato (nova) |
| Imagem | Fotografia, audiovisual | Equipamento, gêneros | Fotografia; Audiovisual (nova) |
| Escrita | Poesia, ficção, roteiro, letra de música | Gêneros, projetos | Escrita artística |

- **Escrita** (Matheus, 18/12/2026): a obra escrita (poema, conto, roteiro, letra) fica no Ateliê, em Fogo › Escrita artística. Ar › Criatividade continua com ideias e brainstorm.
- **Grupo** (banda, companhia, coral): só um campo de texto na arte por enquanto; as pessoas ficam no Laços.
- Situação da arte: quero começar, praticando, pausada, deixei. Pausar não pune nem avisa atraso.
- O que veio antes do cadastro entra como resumo e não paga (regra do Liceu).

### Plano de ensino

Funciona como o mapa do Idiomas (ADR-012): tópicos de fundamentos por nível, com os estados não vi, estudando, domino e revisar, e a revisão espaçada que já existe (1, 3, 7, 14, 30 e 60 dias).

- Rascunhos de mapa escritos à mão, por tipo: violão, piano e teclado, canto, desenho, dança (base comum e estilos), teatro. Pedem revisão de alguém da área, como a lista de saúde da Enfermaria.
- Nivelamento simples no começo, para marcar o que a pessoa já sabe.
- A pessoa, ou o professor, pode montar um plano próprio: tópicos com título, nível e ordem.
- Marcar "domino" não paga (regra do Idiomas).

**Como ficou (fase 2, 18/12/2026):** sem SQL novo e sem mudança de pontos.

- Os mapas são arquivo estático (`src/lib/atelie/mapas.ts`), como os de Idiomas, e todos nascem `rascunho`: violão, piano e teclado, canto, desenho, dança (base comum e oito estilos) e teatro, em três níveis (base, intermediário, avançado) e trilhas (técnica, teoria, ouvido, corpo e voz, criação, repertório, estilos). A tela avisa "em revisão". Arte sem mapa pronto monta o próprio plano.
- A arte carrega o mapa por um botão. Cada tópico vira um item `topico` com id fixo (`topico:<arte>:<id do mapa>`), então dois aparelhos que carregam o mesmo mapa sem rede não duplicam. Carregar de novo só traz o que falta. O id do tópico nunca muda.
- Estados e revisão espaçada são os de Idiomas e do Liceu (1, 3, 7, 14, 30 e 60 dias): "domino" volta amanhã, lembrar espaça, esquecer volta amanhã. "Para revisar" aparece na arte e em `/atelie`.
- "Domino todo o nível" e o **nivelamento** (marcar o que já sabe numa lista) usam o mesmo caminho do estado. Tópico do mapa que a pessoa tira fica escondido (volta por "mostrar escondidos"); o tópico da pessoa é apagado.
- A sessão pode citar um tópico do plano, que vai para o detalhe da conclusão (`atelie.partes`). O valor da sessão não muda.

### Repertório e obras

Músicas, coreografias, cenas, desenhos, poemas: título, situação (quero, aprendendo, pronto, no repertório, aposentado), notas e links. Como os livros da Leitura, sem pontos.

### Sessões

Uma sessão tem a arte, o tipo (prática, estudo, criação, ensaio), os minutos e, opcionais, a obra, o tópico do plano e o foco. Pelo Executar, com cronômetro, ou pelo checkbox, com o tempo previsto.

- **Ensaio** é o de grupo ou de preparação de um evento, fora do Liceu.
- **Diário de ideias** (sem pontos): uma ideia rápida ligada à arte ou à obra, para não perder a inspiração.

### Palco

Eventos: apresentação, show, recital, mostra, exposição, audição, concurso, publicação de obra. Cada evento tem data, local, papel da pessoa (solo, grupo, convidado, figurante, organização), obras apresentadas e os ensaios ligados.

- O evento é um **encargo** ligado à arte (`sourceModule: 'modulo_atelie'`), como as provas do Liceu: a data mora no encargo. Sem tabela nova para o pagamento.
- Evento marcado "foi trabalho" fica ligado ao Ofício e não paga aqui (regra 1).
- Projeto grande (álbum, espetáculo, temporada, exposição individual) é uma **Grande Obra** ou **Jornada** que já existe, com os eventos e as sessões ligados. Não se cria motor paralelo.

**Como ficou (fase 3, 18/12/2026):** sem SQL novo (o `kind` `evento` já entrava em `art_items`) e com os pontos aprovados.

- **Evento do Palco** (`evento` em `art_items`, mais um encargo comum em `tasks` com `sourceModule: 'modulo_atelie'`, `sourceRefId` = id do evento): Fogo › Arte na subárea da arte, data no encargo, tempo de palco e esforço (o da arte, se não se disser outro). Editar o evento refaz o encargo; evento já concluído ou lançado no Ofício não se edita. Concluir e desfazer usam o encargo comum. Apagar a arte leva os eventos e os encargos.
- **Ensaio ligado:** a sessão de ensaio pode citar o evento que prepara (`eventoId`); o valor dela não muda.
- **Grande Obra ou Jornada:** o evento pode morar dentro de uma que já existe. O encargo entra nela e sai com o evento; o bônus de concluir é o dela.
- **"Foi trabalho":** não cria encargo, não paga no Ateliê. O app oferece "Lançar no Ofício", que cria um turno avulso (`registrarTurnoAvulso`) no dia do evento, com o tempo de palco, e o Ofício paga. Apagar o turno devolve.
- **Liceu:** a disciplina ganha "arte ligada" (`arteId`). A aula "fui" e os encargos dividem 70% Fogo › Arte e 30% Estudos (regra 9 do ADR-018). O estudo da disciplina ligada se registra no Ateliê; o Liceu recusa. O Ateliê mostra as aulas de hoje das disciplinas ligadas, sem pagar.
- **Temporal:** o evento aparece como qualquer encargo com data.

### Evolução e ferramentas

- **Evolução:** fotos de trabalhos e gravações da mesma obra ao longo do tempo, lado a lado, para comparar. Fotos num espaço privado, como as do Liceu (SQL a aprovar). Áudio e vídeo começam como link externo, porque pesam no armazenamento.
- **Ferramentas no navegador:** metrônomo, afinador pelo microfone, cronômetro de prática com blocos, timer de croqui rápido (poses de 30 s, 1 min, 5 min).

**Como ficou (fase 4, 18/12/2026):** um SQL, aprovado e aplicado por Matheus no mesmo dia (`20261218180000_fotos_do_atelie.sql`), e nenhum ponto novo.

- **Espaço privado `atelie`** no Storage, no molde do `liceu`: só JPEG, até 1 MiB, uma pasta por conta, e cada conta só vê, envia e apaga o que é seu. O app reduz a foto para 1600 px antes de enviar. A cópia de segurança e a exportação não levam as fotos, só a referência. Ao excluir a conta, o app apaga a pasta antes.
- **Evolução:** o item `midia` (de `art_items`) é uma foto de trabalho (`foto:<pasta>/<arquivo>`) ou um link http(s) de áudio, vídeo ou página, numa obra ou direto na arte, com a data e um nome opcional. A tela lista em ordem de data e compara duas fotos lado a lado. Tirar a obra ou a arte leva as mídias (e o app apaga as fotos do servidor). Não paga.
- **Ferramentas** (rodam no aparelho, não pagam): metrônomo (30 a 300 BPM, compasso, acento, andamento batido no botão), afinador pelo microfone (nada sai do aparelho; Lá central ajustável), cronômetro de prática com blocos e timer de croqui (30 s, 1 min ou 5 min). Cada tipo de arte vê as suas, e o cronômetro serve a todas. Ao fim, o cronômetro só preenche a sessão do dia; quem paga é a sessão, como sempre.
- **Dança no Treinos:** opcional, desligada até a pessoa marcar, e só naquele aparelho. Os minutos de prática e ensaio das artes de dança entram como cardio no Corpo trabalhado (ADR-021), com um perfil de pernas e tronco que é estimativa minha, sem estudo por trás. Não paga e não vira treino.

### Tela

- `/atelie`: as artes em cartões, cada um com a sua musa, horas da semana, obras em andamento e o próximo evento.
- `/atelie/:arteId`: plano de ensino, repertório, sessões recentes, palco, evolução e ferramentas do tipo.
- Cartão no Santuário, cartões nos Ciclos e eventos no Temporal.

### Telas novas (Matheus, 19/12/2026)

Matheus achou a tela inicial simples (só o botão de cadastrar) e a tela da arte confusa: dez seções uma embaixo da outra, a musa só numa frase, o ciclo escondido no Editar e o nivelamento como um modo de caixas de marcar. O novo desenho:

- **`/atelie`, painel do dia:**
  - **Friso das musas** no topo: acesas as das artes da pessoa, apagadas as outras. Tocar numa apagada começa uma arte daquele grupo. Sem nenhuma arte, o friso é a própria tela vazia.
  - **Hoje:** as artes do dia, com "Começar" (cronômetro) ou feito.
  - **Semana:** minutos por arte e a sequência de dias.
  - **Próximo palco:** quantos dias faltam e os ensaios feitos.
  - **Para revisar** (já existe), num cartão menor, e **ideia rápida**.
- **`/atelie/:arteId`:**
  - **Cabeçalho** com o desenho da musa, o nível no plano, as horas da semana e o próximo evento.
  - **Um botão principal, "Começar sessão"**, que abre uma folha com cronômetro e as atividades da arte; obra, tópico e foco ficam opcionais no fim. O formulário sempre aberto sai.
  - **Abas:** Hoje · Plano · Repertório · Palco · Evolução. As ferramentas ficam em Hoje; ideias e "sobre a arte" vão para lugares menores.
  - **Cartão "Ritmo"**, com três escolhas: **dias fixos** (o ciclo, nos Ciclos), **livre** (registra quando fizer, sem cobrança) e **meta com data** (por exemplo "aprender Asa Branca até 20/01"), que vira um encargo ligado à arte e paga como encargo comum, em Fogo › Arte na subárea da arte, como o evento do Palco.
  - **Nivelamento guiado:** ao carregar o mapa, cartões um por um ("Já sabe isso?": sei, mais ou menos, ainda não). O plano vira uma trilha com o próximo tópico em destaque, no espírito da torre do Idiomas.
- **Desenho das musas:** sugestão de ilustrações próprias em SVG, no estilo dos glifos de área (leves e coloridas pelo elemento). Obras clássicas em domínio público só depois de conferir a licença de cada imagem, como no tarô de 1909. O visual passa por Fábio antes de construir.

**Como ficou (fase 5, 19/12/2026):** sem SQL novo; a divisão muda só no destino da prática, como Matheus decidiu.

- **Área Técnica:** `area-tecnica` (Terra, cor `#8D6E63`) entrou em `AREAS_WITH_SUBAREAS`, com as cinco subáreas e um glifo próprio (um esquadro com régua). Vale para toda conta, nova ou antiga, sem migração. O catálogo passou de 30 para 31 áreas e o teste dos glifos conta 31.
- **Atividades:** `src/lib/atelie/atividades.ts` lista as atividades de cada tipo de arte (escalas, repertório, aquecimento vocal, coreografia, croqui, revisão de texto e outras); cada uma tem um tipo de sessão, e o tipo decide o destino: prática → Técnica, estudo → Estudos, criação → Emoções, ensaio → todo em Fogo. A sessão guarda `atividade` e `pratica: 'area-tecnica'`. O seletor de secundária saiu; uma `secundaria` enviada por código antigo é ignorada.
- **Sessões antigas:** as gravadas antes guardam `pratica` (Saúde Física ou Casa) e, se houve troca, `secundaria`. O recálculo ao abrir e ao sincronizar respeita esses valores: nenhum ponto já dado muda de área. Teste próprio.
- **Aparelho desatualizado:** não conhece `area-tecnica`, então calcula 100% Fogo para a prática nova e pode disputar a conclusão do dia com o aparelho novo até os dois atualizarem. Como na fase 1, os aparelhos precisam atualizar antes de usar o Ateliê.
- **Meta com data:** encargo comum (`addMetaDaArte`), em Fogo › Arte na subárea da arte, com o esforço da arte, `sourceModule: 'modulo_atelie'` e `sourceRefId` igual ao id da arte (o evento aponta para o id do evento, por isso os dois não se confundem). Paga como qualquer encargo, inclusive a Clareza do Planejamento (+1 do ADR-009, por ser criada para um dia futuro), como o evento; tirar a arte leva as metas não feitas; meta feita não se tira.
- **Telas:** `/atelie` ganhou o friso das musas (`Musas.tsx`), Hoje (com "Começar", que abre a folha com o cronômetro já correndo), Semana (minutos contra o que o ritmo pede e a sequência), Próximo palco, ideia rápida e Para revisar; os cartões das artes ficam no fim. A tela da arte tem cabeçalho com o medalhão da musa, nível, horas da semana e próximo palco; "Começar sessão" abre `FolhaDaSessao` (cronômetro, atividades em fichas, a divisão só de leitura com a barra dos elementos, obra, tópico, evento e foco opcionais); abas Hoje · Plano · Repertório · Palco · Evolução; cartão Ritmo (`Ritmo.tsx`: dias fixos, livre, metas). O cronômetro das ferramentas registra pela atividade.
- **Nivelamento guiado:** `NivelamentoGuiado.tsx`, uma folha com um tópico por vez (sei → domino, mais ou menos → estudando, ainda não → fica). Abre sozinho ao carregar o primeiro mapa e pelo botão do plano; a marcação em caixas continua como "Marcar vários de uma vez". O próximo tópico (`proximoTopico`: em estudo, depois revisar, depois o primeiro não visto, do nível mais básico) aparece em destaque em Hoje e no Plano.
- **Musas (24/12/2026, pedido de Matheus):** desenhos próprios das oito, em dois estilos que ele escolheu entre três: o **camafeu**, com o rosto de perfil, nos medalhões (friso, Hoje, sessão); e a **figura de vaso grego**, de corpo inteiro, nas cartas do leque e no alto da página da arte. Quem ainda não tem arte aparece em cinza. Cada musa tem perfil, tom de pele, penteado, coroa e atributo próprios: Euterpe e a flauta dupla, Polímnia e o véu, Terpsícore e a fita, Melpômene e a máscara trágica, Tália e a máscara que ri, Calíope e a tabuinha, Érato e as rosas, Atena Ergane, o fuso e a coruja. A mesma cabeça serve aos dois estilos. Saem de `scripts/desenhos/desenhar-musas.mjs` para `public/atelie/musas/`; o teste `tests/atelie/musas.test.mjs` acusa desenho desatualizado. Sem licença de terceiros. O olhar de Fábio continua valendo.

### Parede de quadros, caderno e palavras de cada arte (Matheus, 25/12/2026)

Quatro mudanças na página da arte, sem regra nova de pontos e sem SQL:

- **Hoje mais curta:** ficam as sessões do dia, o ritmo, o próximo passo do plano, o que há para revisar e as ferramentas. As sessões anteriores (agora com "Ver todas") e "Sobre a arte" passam para Evolução, e as ideias, para o Caderno.
- **Obras como quadros** (`Galeria.tsx`, `lib/atelie/galeria.ts`): cada obra tem moldura, com a foto mais nova do trabalho ou, sem foto, uma capa desenhada pelo próprio app (pauta, palco, paisagem, diafragma ou página escrita, conforme o grupo da arte). A capa sai do id da obra: é a mesma em todo aparelho e não ocupa espaço. As em andamento vêm primeiro, e um filtro mostra uma situação por vez. Tocar no quadro abre a página da obra, com título, situação, notas, tempo dedicado, ideias ligadas, "Começar sessão" já com ela escolhida e "Fotos e links".
- **Caderno de ideias** (`Caderno.tsx`): aba própria. A ideia pode ser corrigida, presa no alto, ligada a uma obra ou **virar obra**: entra como algo que a pessoa quer fazer e continua no caderno, ligada. Guardar, editar e transformar não pagam. O campo novo da ideia, `fixada`, é opcional.
- **Palavras de cada arte** (`lib/atelie/palavras.ts`): as abas e as situações falam a língua da arte. Quem pinta vê Quadros e Mostras; quem escreve, Poemas, Rascunhos e Publicações ("Escrevendo", "Publiquei", "Na gaveta"). Só muda o que a tela diz: os valores guardados são os mesmos.

O relógio da sessão passa a guardar também a obra escolhida, para fechar a janela não perder a escolha. **Falta:** o olhar de Fábio e um celular de verdade.

## Como entra no motor

- **Um ciclo por arte** (Matheus, 18/12/2026), `sourceModule: 'modulo_atelie'`, `sourceRefId` com o id da arte, porque cada arte tem dias e minutos próprios.
- **Uma conclusão por dia em cada ciclo**, calculada a partir das sessões do dia. Marcar, desmarcar ou corrigir refaz a conclusão (como o `acertarDia` do Ofício).
- A conclusão guarda o detalhe (`atelie.partes`: tipo, obra, tópico, minutos, pontos) para o histórico.
- A régua de tempo vale uma vez sobre o total do dia, repartida na proporção dos minutos de cada tipo (regra do Liceu).
- **Limite de parcelas (aprovado por Matheus, 18/12/2026):** `recordedShares` (`src/lib/cycles/area-split.ts`) aceita até três parcelas, e um dia podia ter Fogo mais até quatro destinos (Saúde Física, Casa, Emoções e Estudos; desde 19/12/2026 são três: Técnica, Emoções e Estudos). A regra de conclusão `atelie-v1` aceita de **1 a 5** parcelas (uma só no ensaio, que fica todo em Fogo), como o `liceu-v1` fez com 1 a 40; as demais regras seguem de 2 a 3 e a soma tem de dar o total. Conclusões antigas não mudam. **Efeito em aparelho desatualizado:** ele não reconhece `atelie-v1` e trata a conclusão como incompatível (recibo de XP e divisão por área), e não lê as tabelas novas; os aparelhos precisam atualizar antes de usar o Ateliê.

## Pontos (aprovados por Matheus, 18/12/2026)

1. **Sessão de prática, estudo ou criação:** base 5 e a régua de tempo dos Ciclos, como Idiomas e a sessão do Liceu. Função de pontos existente; `calculateTaskScore` não muda.
2. **Ensaio:** como a sessão.
3. **Divisão:** 70% Fogo › Arte (na subárea da arte) e 30% pela natureza do tipo de sessão (tabela de "Arte é Fogo?"). Ensaio fica 100% em Fogo.
4. **Evento do Palco:** paga como encargo comum, pelo tempo de palco e o esforço. Evento "foi trabalho" não paga aqui.
5. **Projeto concluído:** o bônus da Grande Obra a que está ligado, sem bônus próprio do Ateliê.
6. **Harmonia, Faísca, marcos e Dia Impecável:** a sessão entra em tudo, como Idiomas; o evento conta como encargo.
7. **Prana:** nada por enquanto.
8. **Não pagam:** tópico marcado como "domino", nível, nivelamento, obra marcada "pronta", prêmio, nota de concurso, público, curtidas, seguidores e vendas.
9. **Aula de arte no Liceu:** a disciplina ligada a uma arte inverte a divisão do Liceu: **70% Fogo › Arte (subárea da arte) e 30% Ar › Estudos**. Muda a regra 3 do ADR-018 só para essas disciplinas; as demais continuam 70% Estudos e 30% tema. Aulas já marcadas não se recalculam.

Ao construir, a linha do Ateliê entra na seção 1.1 do [capítulo 02](../01-Domain-Core/02-Motor-de-Pontuacao-e-Energia.md), e a regra 9 entra no ADR-018.

## Dados (proposta)

Duas tabelas por registro (ADR-005), como `study_items` e `study_records`.

| Tabela | `kind` | `parent_id` | Campos principais em `data` |
|---|---|---|---|
| `art_items` | `arte` | — | nome, tipo, grupo, musa, subárea, situação, esforço, dias e minutos do ciclo, grupo artístico, resumo anterior, campos do tipo |
| | `topico` | arte | título, nível, ordem, estado, revisão |
| | `obra` | arte | título, situação, notas, links |
| | `evento` | arte | tipo, local, papel, obras, ensaios, foi trabalho, trabalho do Ofício ligado |
| | `midia` | arte ou obra | data, tipo (foto, link), referência |
| | `ideia` | arte ou obra | texto, data |
| `art_records` | `sessao` | arte | dia, tipo, minutos, obra, tópico, foco |

- O encargo do evento é o próprio registro em `actions`, com `sourceModule: 'modulo_atelie'`.
- "Arte ligada" na disciplina do Liceu e no trabalho do Ofício: só um campo no `data` de cada um, sem migração.
- Subáreas novas de Arte (Canto, Artesanato, Audiovisual) e o novo nome de Pintura: só código.
- **SQL aprovado por Matheus em 18/12/2026:** `20261218120000_sync_atelie.sql`, no molde do `sync_liceu`. Os seis `kind` de `art_items` (`arte`, `topico`, `obra`, `evento`, `midia`, `ideia`) já entram, para as fases 2 a 4 não pedirem outra migração; `art_records` só tem `sessao`. O espaço privado das fotos (fase 4) é outro SQL, mostrado antes de aplicar.
- Na fase 1 o código usa `arte`, `obra` e `ideia` (`atelieItens`) e `sessao` (`atelieRegistros`). A migração `sync_atelie` foi aplicada no Supabase em 18/12/2026, com o "sim" de Matheus para o SQL.

## Fases

0. **Aprovação:** feita em 18/12/2026 (nome, pontos, divisão, ciclo por arte, escrita, SQL das tabelas e regra `atelie-v1`).
1. **Base (construída em 18/12/2026, no ramo `feat/atelie`):** cadastro de artes por tipo com a musa, subáreas novas, ciclo, sessões com a divisão, repertório, diário de ideias, telas, cartões no Santuário e nos Ciclos, sincronização e testes.
2. **Plano de ensino:** rascunhos de mapa por tipo, estados, revisão espaçada, nivelamento, plano próprio.
3. **Palco e ligações:** eventos como encargos, ensaios ligados, Grandes Obras, "arte ligada" no Liceu (aulas de hoje no Ateliê, sessão paga aqui, divisão invertida) e no Ofício (evento "foi trabalho").
4. **Evolução e ferramentas:** fotos em espaço privado (SQL a aprovar), gravações por link lado a lado, metrônomo, afinador, cronômetro, timer de croqui; minutos de dança no "Corpo trabalhado" do Treinos.
5. **Área Técnica e telas novas** (decididas e construídas em 19/12/2026): a área Terra › Técnica no catálogo universal, com glifo; a prática de todas as artes indo para ela; as atividades por tipo de arte e a divisão só de leitura; o painel de `/atelie`, a tela da arte com cabeçalho, botão de sessão, abas e Ritmo (com a meta com data como encargo); o nivelamento guiado e o desenho das musas, que passa por Fábio.

## Respostas de Matheus (19/12/2026)

1. **Prática técnica:** vai para uma área nova, Terra › Técnica, em todas as artes, no lugar de Saúde Física e Casa. Subáreas: Corpo e voz, Instrumento, Mãos e materiais, Equipamento e edição, Escrita.
2. **Catálogo:** a área nova fica no catálogo universal de áreas, para quem já tem conta e para quem ainda não tem.
3. **Estudo e criação:** continuam em Estudos e Emoções, só a área, sem subárea nova.
4. **Divisão:** sai da atividade escolhida, sem seletor na sessão.
5. **Meta com data:** vira encargo ligado à arte e paga como encargo comum.
6. **Telas:** as da seção "Telas novas".

## Respostas de Matheus (18/12/2026)

Aprovadas as sugestões de cada pergunta, com o nome trocado:

1. **Nome:** Ateliê, com as musas dentro como padroeiras de cada arte.
2. **Pontos da sessão, do ensaio e do evento:** os da seção "Pontos".
3. **Divisão 70/30 com a secundária pelo tipo de sessão:** sim.
4. **Destinos em Terra e Água:** Saúde Física (dança, teatro e demais), Casa (artesanato, cerâmica, escultura), Emoções (criação).
5. **Aula de arte no Liceu:** 70% Fogo › Arte e 30% Estudos.
6. **Ciclo:** um por arte.
7. **Escrita:** obra escrita no Ateliê, em Fogo; Criatividade em Ar fica com ideias e brainstorm.
8. **Grupo artístico:** campo de texto na arte; pessoas no Laços.
