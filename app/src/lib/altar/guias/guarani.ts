/**
 * Guarani (ADR-031, seção 71; Matheus, 27/12/2026): a segunda das páginas dos povos indígenas do Brasil, depois de `ceu.ts`.
 * Quem conta são autores guaranis, quase todos formados na Licenciatura Intercultural Indígena da UFSC. Cada parte diz de quem veio.
 * Cantos, rezas, o cachimbo e o que se faz dentro da casa de reza ficam de fora de propósito. Nada daqui dá pontos nem fica guardado. Falta a leitura de alguém guarani.
 */
const MOREIRA = 'http://licenciaturaindigena.paginas.ufsc.br/files/2015/04/Geraldo-Moreira-e-Wanderlei-Cardoso-Moreira.pdf', BENITES = 'http://licenciaturaindigena.ufsc.br/files/2015/07/Sandra-Benites_TCC.pdf', BARBOSA = 'https://licenciaturaindigena.ufsc.br/files/2015/04/Ronaldo-Antonio-Barbosa.pdf',
  CECILIA = 'http://licenciaturaindigena.paginas.ufsc.br/files/2015/04/Maria-Cec%C3%ADlia-Barbosa.pdf', SOUZA = 'http://licenciaturaindigena.paginas.ufsc.br/files/2015/04/Samuel-de-Souza.pdf', ADELINO = 'http://licenciaturaindigena.ufsc.br/files/2015/07/Adelino-Gon%C3%A7alves_REVISADO.pdf',
  POPYGUA = 'https://outraspalavras.net/poeticas/ayvu-rapta-ara-yma-o-testamento-ancestral-guarani/', MBYA = 'https://pib.socioambiental.org/pt/Povo:Guarani_Mbya', KAIOWA = 'https://pib.socioambiental.org/pt/Povo:Guarani_Kaiow%C3%A1', NHANDEVA = 'https://pib.socioambiental.org/pt/Povo:Guarani_%C3%91andeva';

/** A noite que se acende: cada passo tem o seu desenho, `noite-<id>`, que guarda o que já veio. */
export interface PassoDaNoite { id: string; nome: string; guarani: string; texto: string }
export const NOITE: readonly PassoDaNoite[] = [
  { id: 'escuro', nome: 'O escuro', guarani: 'Nhanderu Tenonde', texto: 'Não havia terra nem dia. No meio do escuro, o primeiro pai cria o próprio corpo. Com ele surge o Apyka, um bastão que guarda a sabedoria.' },
  { id: 'luz', nome: 'A luz', guarani: 'Nhamandu', texto: 'Do Apyka vem Nhamandu, o Sol. Ele não conhece a escuridão, porque a luz sai do coração dele.' },
  { id: 'primeiro-passaro', nome: 'O beija-flor', guarani: "Maino'i", texto: 'Vêm o orvalho, a chuva e o primeiro pássaro. É o beija-flor que leva alimento aos seres divinos, quando ainda não há mais nada.' },
  { id: 'guardia', nome: 'A coruja', guarani: "Urukure'a", texto: 'Surge o vento. Lembrando-se da noite, o pai cria a coruja, para que o canto dela tome conta do escuro.' },
  { id: 'ipe', nome: 'O ipê', guarani: 'Tajy', texto: 'Tupã cria o ipê, a árvore sagrada. Com ela começam os ciclos: o vento novo, o tempo novo, o tempo velho e o tempo do meio.' },
  { id: 'terra', nome: 'A Terra', guarani: 'Yvy', texto: 'A Terra ganha mata e bichos. A serpente é a primeira a rastejar. A cigarra vermelha agradece cantando, o girino cuida das nascentes, o gafanhoto azul faz brotar os campos, e o tatu cava o primeiro buraco.' },
];
export const passoDaNoite = (id: string | null | undefined) => NOITE.find(item => item.id === id);

/** As quatro moradas do céu, para quem olha para o norte: o nascente fica à direita. `x` e `y` em cem partes do desenho. */
export interface Morada { id: string; nome: string; o: string; onde: string; texto: string; pense: string; x: number; y: number; gestos: readonly string[] }
export const MORADAS: readonly Morada[] = [
  { id: 'nhamandu', nome: 'Nhamandu', o: 'O Sol', onde: 'Onde o Sol nasce', texto: 'A luz do coração dele ilumina tudo. No relato dos Moreira, cada pessoa é uma parte pequena do Sol, para que todo coração na Terra brilhe junto com ele.', pense: 'O que em você continua aceso, mesmo num dia escuro?', x: 87, y: 62, gestos: ['Ver o Sol nascer um dia desta semana', 'Agradecer pelo dia antes de pegar o celular', 'Dizer a alguém o que brilha nessa pessoa'] },
  { id: 'karai', nome: 'Karai', o: 'A chama', onde: 'Também no leste, perto de Nhamandu', texto: 'É quem foi preparado para ensinar os que ainda iam nascer. Na aldeia, karai é também o nome de quem conduz a reza e aconselha.', pense: 'Quem ensinou você a viver? E a quem você ensina?', x: 67, y: 35, gestos: ['Perguntar a alguém mais velho como era antes', 'Ensinar a alguém uma coisa que eu sei', 'Contar uma história perto do fogo ou de uma vela'] },
  { id: 'jakaira', nome: 'Jakaira', o: 'A neblina', onde: 'No centro', texto: 'É a neblina que cobre tudo de manhã. Foi criado junto com Tupã, e logo depois veio o vento.', pense: 'O que ainda está coberto e pede um pouco mais de tempo?', x: 45, y: 20, gestos: ['Respirar o ar da manhã por dois minutos', 'Deixar uma decisão para amanhã', 'Caminhar devagar, sem fone de ouvido'] },
  { id: 'tupa', nome: 'Tupã', o: 'O trovão, a chuva e o vento', onde: 'Para o lado do poente', texto: 'Quando troveja e quase não chove, os mais velhos dizem que eles estão brincando. É hora de ficar em casa, em silêncio. Os padres usaram o nome dele para dizer "Deus". Aqui, ele é um dos quatro.', pense: 'O que muda quando você só escuta a chuva?', x: 14, y: 48, gestos: ['Escutar a chuva sem fazer mais nada', 'Guardar um pouco de água da chuva para as plantas', 'Ficar cinco minutos em silêncio'] },
];
export const morada = (id: string | null | undefined) => MORADAS.find(item => item.id === id);

export interface ParteDaPessoa { id: string; nome: string; o: string; texto: string; x: number; y: number }
export const PESSOA: readonly ParteDaPessoa[] = [
  { id: 'nhee', nome: "Nhe'ẽ", o: 'O espírito que é nome', texto: "Vem de uma das quatro moradas e assenta no py'a, o coração. É a base da pessoa. Muitos livros traduzem como \"palavra-alma\". Sandra Benites, que é guarani, diz que isso é um engano, e sugere \"espírito-nome\".", x: 50, y: 48 },
  { id: 'sombra', nome: 'Ã', o: 'A alma que anda junto', texto: 'Está com você o tempo todo, como uma sombra. É coisa desta terra: a criança só passa a ter a sua quando começa a andar.', x: 74, y: 80 },
  { id: 'rastro', nome: 'Angue', o: 'O que fica por onde você passa', texto: 'Um pouco dele fica em cada lugar e depois volta. Pode ser leve ou pesado. Por isso os mais velhos pedem voz baixa, paciência e que não se responda grosseria com grosseria.', x: 25, y: 87 },
];
export const parteDaPessoa = (id: string | null | undefined) => PESSOA.find(item => item.id === id);
export const USAR_A_PESSOA = { nome: 'Deixar o lugar leve', observe: 'Como fica um lugar depois que você sai dele?', gestos: ['Falar mais baixo hoje, mesmo com pressa', 'Escutar até o fim antes de responder', 'Não devolver uma grosseria'] } as const;

/** Como o nome chega, contado por Sandra Benites. */
export const O_NOME_CHEGA = [
  { nome: 'No sonho', texto: 'Antes da gravidez, a mãe ou o pai sonha com quem vem.' },
  { nome: 'Nos conselhos', texto: 'O casal ouve os mais velhos. O pai também se prepara: acorda cedo, controla a raiva, fala baixo.' },
  { nome: 'Nos primeiros passos', texto: 'Quando a criança tomba, ninguém se assusta. Levantam com calma, para ela gostar de viver aqui.' },
  { nome: 'No nhemongarai', texto: 'É o batismo. O karai descobre de que morada ela veio, e diz o nome.' },
] as const;
export const NOMES = [
  { nome: 'Karai', texto: 'Costuma liderar e não tem medo. O cuidado é não mandar demais: "o perigo está no poder".' },
  { nome: 'Ara', texto: 'Mulher que também lidera, com calma. Muitas vezes vira parteira.' },
  { nome: 'Jekupe', texto: 'Anda muito e conversa com todo tipo de gente. Por isso é mais fácil de influenciar.' },
  { nome: 'Kerexu', texto: 'Sente mais e fala menos. O humor muda depressa.' },
] as const;

/** O ano em dois tempos. `mes`: onde o passo fica na roda, com janeiro no alto, em 0, e dezembro em 11. `meses`: os que ele cobre. */
export interface PassoDoAno { id: string; mes: number; meses: readonly number[]; quando: string; tempo: 'novo' | 'velho'; nome: string; texto: string }
export const ANO: readonly PassoDoAno[] = [
  { id: 'vento-novo', mes: 7.5, meses: [7, 8], quando: 'Agosto e setembro', tempo: 'novo', nome: 'O vento novo', texto: 'O vento muda e o tempo novo chega. O beija-flor marca essa passagem. É hora de preparar a terra e de tirar o barro para a cerâmica.' },
  { id: 'plantio', mes: 9.5, meses: [9, 10], quando: 'Até novembro', tempo: 'novo', nome: 'O plantio', texto: 'A roça vai de agosto a novembro. As sementes são consagradas antes de ir para a terra. Rosa Rodrigues conta que elas ficavam guardadas em cabaças.' },
  { id: 'verao-guarani', mes: 11, meses: [11], quando: 'Dezembro', tempo: 'novo', nome: 'O calor', texto: 'O tangará muda o canto e avisa que o verão e o ano novo estão perto. Vêm os temporais.' },
  { id: 'milho-verde', mes: 0, meses: [0], quando: 'Janeiro', tempo: 'novo', nome: 'O milho e os nomes', texto: 'É a colheita. As famílias levam milho, mel e erva-mate à casa de reza, para agradecer. As crianças recebem o nome, e as aldeias trocam sementes.' },
  { id: 'semente', mes: 1, meses: [1], quando: 'Fevereiro', tempo: 'novo', nome: 'A semente guardada', texto: 'Uma roça pequena, só para ter semente no ano seguinte. As espigas ficam amarradas em cima do fogo, e a fumaça protege.' },
  { id: 'tempo-velho', mes: 4, meses: [2, 3, 4, 5, 6], quando: 'Outono e inverno', tempo: 'velho', nome: 'O tempo velho', texto: 'Chega o frio, yro’y. Bem no meio há o ara mbyte, o tempo do meio. O que estava aberto se junta, para depois recomeçar.' },
];
export const passoDoAno = (id: string | null | undefined) => ANO.find(item => item.id === id);
export const passoDoMes = (mes: number) => ANO.find(item => item.meses.includes(mes)) ?? ANO[ANO.length - 1];
export const USAR_O_ANO = { nome: 'O ano em dois tempos', observe: 'O que em você está no tempo novo, e o que está no tempo velho?', gestos: ['Guardar a semente de uma fruta que eu comi', 'Plantar milho num vaso ou no quintal', 'Trocar uma muda ou uma semente com alguém'] } as const;
/** As cores de cada espiga, em ordem de repetição. `altura`: a da planta, em cem partes. */
export const MILHOS = [
  { id: 'mirim', nome: 'Avatchi mirim', o: 'O pequeno, de pipoca', meses: 3, altura: 42, cores: ['#f6dc8c', '#efc766'], texto: 'Fica com meio metro e vem em três meses.' },
  { id: 'minta', nome: 'Avatchi mintã', o: 'O anão, amarelo', meses: 4, altura: 60, cores: ['#ffc83a', '#f2a81e', '#ffd968'], texto: 'Planta baixa, espiga pequena. Quatro meses.' },
  { id: 'para', nome: 'Avatchi pará', o: 'O pintado', meses: 5, altura: 86, cores: ['#fff3d6', '#8e2440', '#ffc83a', '#33407e', '#c4506a', '#fff3d6', '#e8a92c'], texto: 'Cinco meses. Dele se separam as sementes por cor: vermelha, quase preta, branca e amarela.' },
] as const;

export interface HistoriaGuarani { id: string; nome: string; quem: string; texto: string; fim: string; pense: string; gestos: readonly string[] }
export const HISTORIAS: readonly HistoriaGuarani[] = [
  { id: 'tangara', nome: 'O tangará que ensina a dançar', quem: 'Maria Cecília Barbosa Kerexu, com o xeramoi Macimino Mariano de Morais Angatu. Aldeia Araxaí, Chapecó',
    texto: 'É um passarinho azul de cabeça vermelha, que o povo chama de tótói. Primeiro eles conversam. Depois os machos fazem fila num cipó torcido e dançam em roda, enquanto a fêmea canta e vigia. Quem anda na mata presta atenção: um canto diz que o dia está bom, outro diz para voltar para casa.',
    fim: 'As pessoas aprenderam com ele. Dança-se cedo e à tardinha, homens, mulheres e crianças, e o corpo fica atento e leve. É a mãe das danças, e serve até para pedir em casamento.', pense: 'Que sinal avisa você de que é melhor voltar?', gestos: ['Dançar uma música inteira hoje', 'Reparar em um canto de pássaro no caminho', 'Conversar antes de começar algo em grupo'] },
  { id: 'milho', nome: 'O menino que virou milho', quem: 'Samuel de Souza, que juntou duas versões ouvidas dos mais velhos',
    texto: 'Avaxin nasceu diferente, de pele clara e cabelo amarelo, numa aldeia que tinha pouca comida. Ninguém gostava dele. Apaixonou-se pela filha do chefe, que não deixou. De tanta tristeza, ele morreu, e foi enterrado sozinho. A irmã pequena ia rezar ali todos os dias.',
    fim: 'Semanas depois, nasceram no lugar umas plantas que ninguém conhecia. Eram o milho. A aldeia plantou de novo as sementes e não passou mais fome. Como ele tinha pedido, todos passaram a gostar dele.', pense: 'Quem perto de você está sendo deixado de lado?', gestos: ['Chamar para perto quem anda sozinho', 'Agradecer pela comida de hoje', 'Visitar ou ligar para quem está triste'] },
  { id: 'urutau', nome: 'A estrela e o urutau', quem: 'Samuel de Souza, da memória dos mais velhos',
    texto: "Para'i era bonita e tomava os namorados da irmã, Kerexu. Quando faltou comida, pediu ajuda à estrela Tainakã. Ele desceu com corpo de velhinho, e ela riu dele. Kerexu disse: \"Eu caso com ele\". A roça dos dois crescia depressa, e nunca faltou nada.",
    fim: "Um dia, à beira do rio, ele subiu ao céu e voltou jovem e brilhante. Aí Para'i quis. Ele levou Kerexu para casa, e a irmã correu atrás até virar pássaro. É o urutau, que fica no tronco olhando para o céu e chamando.", pense: 'O que você descartou pela aparência?', gestos: ['Dar outra chance a algo que julguei depressa', 'Elogiar um esforço, e não a aparência', 'Procurar o canto do urutau e escutar'] },
  { id: 'cutias', nome: 'As cutias, o jacaré e a garça', quem: 'Timóteo de Oliveira, cacique e karai, contada a Samuel de Souza na casa de reza. Morro da Palha, 2014',
    texto: 'Quando o filho nasce, o pai deve ficar perto. Um rapaz não ouviu e foi caçar. Seguiu umas cutias, viu nelas mulheres lindas e atravessou o rio agarrado às orelhas delas. Do outro lado estava Nhanderu, que o mandou voltar para casa.',
    fim: 'O jacaré o levou de volta, pedindo para ser xingado, porque só ataca quando está bravo. Ele agradeceu em vez de xingar, e escapou. A garça o escondeu no cesto de peixes. Quando chegou, já tinham passado dez anos.', pense: 'O que está pedindo a sua presença agora?', gestos: ['Ficar em casa com quem precisa de mim', 'Seguir um conselho que venho adiando', 'Agradecer em vez de reclamar'] },
];
export const historiaGuarani = (id: string | null | undefined) => HISTORIAS.find(item => item.id === id);

export const MADEIRA = [
  { nome: 'Ir junto', texto: 'O filho acompanha o pai à mata e observa. A caixeta é cortada na lua certa, para não estragar.' },
  { nome: 'Pedir licença', texto: 'Fala-se primeiro com o espírito da árvore. Quem corta sem pedir perde o sono.' },
  { nome: 'Cortar baixo', texto: 'Perto do chão, ela brota de novo.' },
  { nome: 'Contar enquanto talha', texto: 'O nome do bicho e o que ele ensina vão junto com a faca. Muitos já não vivem ali perto: ficou a madeira para mostrar.' },
] as const;
export const USAR_A_MADEIRA = { nome: 'Pedir licença', observe: 'A quem você pede licença antes de tirar alguma coisa?', gestos: ['Pedir licença à planta antes de colher', 'Fazer algo com as mãos junto de uma criança', 'Comprar direto de quem faz'] } as const;

/** O que uma aldeia precisa ter, segundo Sandra Benites. Cada um é uma camada do desenho, `tekoa-<id>`. */
export interface ParteDoTekoa { id: string; nome: string; guarani: string; traz: string; falta: string }
export const TEKOA: readonly ParteDoTekoa[] = [
  { id: 'mata', nome: 'A mata', guarani: "Ka'aguy", traz: 'Dá remédio, mel, bicho, madeira e história para contar.', falta: 'Só sobra eucalipto. Os nomes das plantas e dos bichos viram palavra sem coisa.' },
  { id: 'rio', nome: 'O rio', guarani: 'Yakã', traz: 'Tem o seu dono, o ijá, que cuida dele. As crianças aprendem a pescar e a respeitar.', falta: 'A água sai vermelha da torneira. Não há como ensinar a pescar, nem a pedir licença ao dono do rio.' },
  { id: 'roca', nome: 'A roça', guarani: 'Kokue', traz: 'Milho, amendoim, melancia, mandioca e batata-doce. É plantando que se ouvem os conselhos.', falta: 'A comida vem do mercado e a semente se perde. Sem milho, não há batismo.' },
  { id: 'casa-de-reza', nome: 'A casa de reza', guarani: 'Opy', traz: 'Lugar de canto, conselho e saúde. É a primeira escola. A criança triste volta de lá alegre.', falta: 'Perde-se o lugar onde tudo começa.' },
  { id: 'velhos', nome: 'Os mais velhos', guarani: 'Xeramoi e xejaryi', traz: 'O avô e a avó. São os livros vivos: lembram, aconselham e recebem as crianças que nascem.', falta: 'É preciso chamar alguém de longe para ensinar. Três Palmeiras, no Espírito Santo, vivia assim.' },
];

export interface PovoGuarani { id: string; nome: string; onde: string; texto: string; fonte: string }
export const POVOS: readonly PovoGuarani[] = [
  { id: 'mbya', nome: 'Mbya', onde: 'Do Rio Grande do Sul ao Espírito Santo, com aldeias perto do mar', texto: 'Eram cerca de 7 mil no Brasil em 2008. Para muitos, atravessar a "grande água" é chegar à terra sem mal, yvy marã e’ỹ, onde nada acaba. Caminhar faz parte de quem eles são.', fonte: MBYA },
  { id: 'nhandeva', nome: 'Nhandeva', onde: 'Mato Grosso do Sul, Paraná, São Paulo e Santa Catarina', texto: 'O nome quer dizer "todos nós". Também se chamam Ava Guarani. Eram cerca de 13 mil em 2008. Entre eles, é mais comum uma mulher chefiar a família grande.', fonte: NHANDEVA },
  { id: 'kaiowa', nome: 'Kaiowá', onde: 'Sul do Mato Grosso do Sul', texto: 'Eram cerca de 31 mil em 2008, o maior dos três. Entre 1915 e 1928, o governo fechou Kaiowás e Nhandevas em oito reservas, e o resto virou fazenda. Desde o fim dos anos 1970, as famílias voltam para os seus lugares: são as retomadas. Gente já morreu nessa luta.', fonte: KAIOWA },
];
export const povoGuarani = (id: string | null | undefined) => POVOS.find(item => item.id === id);

export type LugarGuarani = 'noite' | 'moradas' | 'pessoa' | 'ano' | 'historias' | 'madeira' | 'tekoa' | 'povos';
/** Em que parte da página mora cada endereço. */
export const lugarGuarani = (id: string | null | undefined): LugarGuarani | undefined => passoDaNoite(id) ? 'noite' : morada(id) ? 'moradas' : parteDaPessoa(id) ? 'pessoa' : passoDoAno(id) ? 'ano' : historiaGuarani(id) ? 'historias' : povoGuarani(id) ? 'povos' : id === 'madeira' || id === 'tekoa' ? id : undefined;

export const TEXTOS_GUARANIS = {
  abertura: 'Para os Guaranis, escutar vem antes de falar. O sonho, o canto de um pássaro e a voz dos avós ensinam. Aqui, quem conta são autores guaranis.',
  noite: 'Toque para acender o mundo, um passo por vez.',
  noiteQuem: 'Os irmãos Geraldo e Wanderley Moreira ouviram dos pais, em Biguaçu, Santa Catarina: Alcindo Wherá Tupã, então com 105 anos, e Rosa Poty Djá, com 98. O último passo é do livro A terra uma só, de Timóteo Verá Tupã Popygua. Cada aldeia conta do seu jeito.',
  palavra: 'Antes de haver Terra, o primeiro pai já tinha criado as palavras sagradas. Junto com elas, criou o amor e a humildade.',
  moradas: 'De quatro lugares do céu vêm os espíritos das crianças. Cada pai de lá tem ao lado uma mãe, Chy Ete. Nenhum está sozinho.',
  pessoa: 'Três palavras que em português acabam virando "alma", e que não são a mesma coisa.',
  nomeChega: 'O nome chega assim',
  nomes: 'Cada nome tem um jeito e um cuidado',
  nomesNota: 'O nome não se escolhe numa lista. Quem revela é o karai, para quem é da aldeia. Aqui é só para conhecer.',
  ano: 'Ara pyau é o tempo novo, e ara ymã, o tempo velho. O milho anda dentro deles.',
  milho: 'O milho verdadeiro',
  milhoNota: 'Muitas sementes estão se perdendo, por falta de terra boa e pela mistura com o milho de laboratório.',
  historias: 'Timóteo de Oliveira diz que a história escrita perde o encanto. Estas já foram publicadas por autores guaranis, e aqui vão encurtadas. Leia e depois conte em voz alta.',
  madeira: 'Tatu, tartaruga, quati, tucano. Antes, eram para mostrar às crianças. Hoje também sustentam a família.',
  tekoa: 'Tekoa é a aldeia, o lugar onde dá para viver do jeito guarani. Toque para tirar uma parte e veja o que vai embora com ela.',
  tekoaFrase: 'Sem tekoa não tem teko, sem teko não tem nhandereko.', tekoaQuem: 'Verá Mirim, da aldeia Sapukai, citado por Sandra Benites. Teko é o jeito de ser. Nhandereko é o nosso jeito de ser.',
  tekoaVazio: 'Sobrou só o chão. É o que acontece quando um povo perde a terra: não some só o lugar.',
  povos: 'No Brasil são três povos parentes, cerca de 51 mil pessoas em 2008. Há Guaranis também no Paraguai, na Argentina, na Bolívia e no Uruguai.',
  reserva: 'Os cantos, as rezas, o cachimbo e o que se faz na casa de reza não estão aqui. Os mais velhos não gostam de ver palavra sagrada escrita, e isso não é nosso para ensinar.',
  vivos: 'Se quiser chegar perto, comece por escutar: leia autores guaranis, compre direto de quem faz e só visite uma aldeia quando for convidado.',
  deOnde: 'Escrevemos a partir das fontes acima, e elas nem sempre concordam entre si, nem no jeito de escrever as palavras. Os desenhos são nossos. Falta a leitura de alguém guarani. Se você é, conte o que está errado.',
  fontes: [
    { nome: 'Calendário cosmológico, de Geraldo Moreira e Wanderley Cardoso Moreira', url: MOREIRA }, { nome: "Nhe'ẽ, o fundamento da pessoa guarani, de Sandra Benites", url: BENITES }, { nome: 'Agricultura tradicional guarani, de Ronaldo Barbosa', url: BARBOSA },
    { nome: 'O canto e a dança do tangará, de Maria Cecília Barbosa', url: CECILIA }, { nome: 'Mitologia guarani, de Samuel de Souza', url: SOUZA }, { nome: 'As esculturas de madeira, de Adelino Gonçalves', url: ADELINO },
    { nome: 'Sobre A terra uma só, de Timóteo Verá Tupã Popygua', url: POPYGUA }, { nome: 'Guarani Mbya, no Instituto Socioambiental', url: MBYA }, { nome: 'Guarani Nhandeva, no Instituto Socioambiental', url: NHANDEVA }, { nome: 'Guarani Kaiowá, no Instituto Socioambiental', url: KAIOWA },
  ],
} as const;
