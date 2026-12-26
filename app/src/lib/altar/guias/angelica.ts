/**
 * Magia angelical (ADR-031, seção 47; Matheus, 26/12/2026): de onde vem o costume de pedir coisas a anjos. Os rostos que o anjo já teve, oito
 * paradas na história, como cada tradição fala com eles hoje, um pedido simples e a peneira de quem escuta um recado. A lista de nomes, coros e
 * selos continua em `lib/altar/anjos.ts`.
 * O pedido, as perguntas e os gestos são do app, em rascunho. Religião aparece como religião. Não ensina evocação. Puro: nada se guarda.
 */
import type { SalaDeCenas } from './salas';

// ---------- os rostos ----------

export interface RostoDoAnjo { id: string; nome: string; quando: string; texto: string }
export const ROSTOS_DO_ANJO: readonly RostoDoAnjo[] = [
  { id: 'rodas', nome: 'Rodas', quando: 'Livro de Ezequiel', texto: 'O profeta vê rodas dentro de rodas, com olhos em toda a volta. Elas andam junto do trono de Deus.' },
  { id: 'serafim', nome: 'Seis asas', quando: 'Livro de Isaías', texto: 'Os serafins têm seis asas: duas cobrem o rosto, duas cobrem os pés e duas voam. O nome quer dizer "os que ardem".' },
  { id: 'vitoria', nome: 'Asas', quando: 'Por volta do ano 390', texto: 'Os primeiros anjos da arte cristã não tinham asas. O jeito alado veio da Vitória, a deusa dos romanos.' },
  { id: 'soldado', nome: 'Soldado', quando: 'Miguel, nos ícones', texto: 'Miguel ganhou armadura de soldado romano. A espada e o dragão vêm da luta contada no Apocalipse.' },
  { id: 'bebe', nome: 'Criança', quando: 'Renascimento, na Itália', texto: 'Os pintores trouxeram de volta os cupidos antigos. Muita gente chama de querubim, mas o querubim da Bíblia é outro, e assusta.' },
];
export const rostoDoAnjo = (id: string | null | undefined) => ROSTOS_DO_ANJO.find(item => item.id === id);

// ---------- a estrada dos pedidos ----------

export const ESTRADA: SalaDeCenas = {
  id: 'estrada', nome: 'De onde vem', curto: 'De onde vem', lugar: 'A estrada', x: 50, y: 50, uma: 'parada', tema: 'Dois mil anos de pedidos', abertura: 'Boa parte da magia com anjos nasce em livros judaicos do fim da Antiguidade. Passa por magos cristãos na Idade Média. De lá chega às ordens de magia e à Nova Era.',
  deOnde: 'Os livros são reais, e o que eles prometem é crença. O app conta a história e não traz os rituais deles.',
  cenas: [
    { id: 'tobias', nome: 'O companheiro', tema: 'Livro de Tobias, uns 200 anos antes de Cristo', linhas: [['O que conta', 'O jovem Tobias vai viajar e contrata um guia. O guia ensina, protege e cura. Só no fim diz quem é: Rafael, um dos sete anjos.'], ['O que muda', 'Ninguém chamou o anjo. O pai de Tobias rezou a Deus, e a ajuda veio com cara de gente.']], observe: 'Quem já te ajudou sem dizer que estava ajudando?', gestos: ['Fazer companhia a alguém num caminho', 'Agradecer a quem me acompanhou numa fase difícil'], atalho: { rotulo: 'Rafael e os arcanjos', para: '/altar?compendio=anjos&parte=arcanjos&item=rafael' } },
    { id: 'razim', nome: 'O livro dos segredos', tema: 'Sefer ha-Razim, por volta do ano 300', linhas: [['O que conta', 'Sete céus, com mais de mil nomes de anjos. A cada grupo se pedia uma coisa: cura, sorte, amor e até vitória na corrida de carros.'], ['O que muda', 'Agora o pedido vai direto ao anjo, pelo nome. É um dos livros mais antigos desse tipo. Ficou perdido até os anos 1960.']], observe: 'O que você pediria se pudesse pedir só uma coisa?', gestos: ['Escrever numa frase o que eu mais quero agora', 'Escolher uma prioridade para esta semana'] },
    { id: 'palacios', nome: 'Os sete palácios', tema: 'Os místicos dos palácios, até o começo da Idade Média', linhas: [['O que conta', 'O sábio sobe por sete palácios até o trono. Em cada porta há guardas, e ele mostra um selo para passar.'], ['O que muda', 'Outro pedido aparece nesses textos: boa memória. Os estudantes chamavam o anjo que ensina a Torá.']], observe: 'Que porta você quer atravessar agora?', gestos: ['Estudar meia hora sem celular', 'Repetir em voz alta o que aprendi hoje'] },
    { id: 'raziel', nome: 'O livro de Raziel', tema: 'Idade Média, na Europa', linhas: [['O que conta', 'Depois da queda, o anjo Raziel entrega a Adão um livro com os segredos do mundo.'], ['O que muda', 'O livro que existe junta textos de várias épocas: anjos, astros, nomes de Deus e modelos de amuleto. Foi traduzido para o latim no século 13, na corte do rei Afonso X.']], observe: 'Que livro chegou na hora certa para você?', gestos: ['Reler uma página que me ajudou', 'Emprestar um livro a alguém'], atalho: { rotulo: 'A cabala prática', para: '/altar?compendio=cabala-pratica' } },
    { id: 'notoria', nome: 'A arte de aprender', tema: 'Ars Notoria, século 13', linhas: [['O que conta', 'Estudantes e padres rezavam orações com nomes de anjos e olhavam figuras cheias de rodas. Queriam aprender tudo em poucos meses.'], ['O que muda', 'A magia dos anjos entra no mundo cristão. Tomás de Aquino a condenou, e mesmo assim restam cerca de 50 cópias.']], observe: 'O que você quer aprender depressa demais?', gestos: ['Revisar uma matéria com calma', 'Fazer um resumo desenhado do que estudei'], atalho: { rotulo: 'Meus estudos', para: '/liceu' } },
    { id: 'dee', nome: 'A pedra de John Dee', tema: 'Inglaterra e Boêmia, de 1582 a 1587', linhas: [['O que conta', 'Dee era matemático. Rezava, e Edward Kelley olhava numa pedra e dizia o que os anjos falavam. Dee anotava tudo, até uma língua nova.'], ['Como acabou', 'Em 1587, Kelley disse que um anjo mandava os dois dividirem tudo, até as esposas. Dee sofreu, ao que parece obedeceu, e encerrou as conversas.']], observe: 'Quem ganha quando esse recado é obedecido?', gestos: ['Dormir uma noite antes de decidir algo grande', 'Pedir a opinião de alguém de fora'], cuidado: 'Recado de anjo não passa por cima do seu não. Veja a peneira, mais abaixo.', atalho: { rotulo: 'A magia enoquiana', para: '/altar?compendio=magia-enoquiana' } },
    { id: 'nomes', nome: 'O anjo do aniversário', tema: 'Do Êxodo às bancas de revista', linhas: [['O que conta', 'Três versículos do Êxodo formam 72 trios de letras. Em 1517, o cristão Reuchlin os publicou como nomes de anjos. Depois cada um ganhou uma parte do ano.'], ['No Brasil', 'Nos anos 1990 os "anjos cabalísticos" viraram febre. Em 1996, três dos dez livros mais vendidos eram de Monica Buonfiglio, que escrevia sobre eles.'], ['O que se sabe', 'Ter um anjo pelo dia do aniversário é ideia moderna, e não da cabala judaica antiga.']], observe: 'Que parte de você nenhuma data explica?', gestos: ['Contar a alguém a história do meu nome', 'Mandar uma mensagem a quem faz aniversário'], atalho: { rotulo: 'Os 72 nomes e o de uma data', para: '/altar?compendio=anjos&parte=setenta' } },
    { id: 'cartas', nome: 'As cartas de hoje', tema: 'Nova Era, dos anos 1990 para cá', linhas: [['O que conta', 'O anjo vira amigo e conselheiro. Surgem cartas, números repetidos, penas no chão e cursos.'], ['Uma volta', 'Doreen Virtue, a autora mais famosa das cartas de anjos, deixou tudo em 2017, quando virou cristã. Muita gente segue usando.']], observe: 'Que sinal você anda procurando?', gestos: ['Anotar uma coisa bonita que vi na rua', 'Resolver hoje algo que espero um sinal para fazer'], atalho: { rotulo: 'O Oráculo', para: '/oraculo' } },
  ],
};
export const paradaDaEstrada = (id: string | null | undefined) => ESTRADA.cenas.find(item => item.id === id);

// ---------- como cada um fala com eles ----------

export interface JeitoDeFalar { id: string; nome: string; quem: string; como: string }
export const JEITOS_DE_FALAR: readonly JeitoDeFalar[] = [
  { id: 'judeus', nome: 'Judaísmo', quem: 'Mensageiros de Deus. A oração é para Deus.', como: 'Na sexta à noite, muitas famílias cantam "Shalom Aleichem", que dá boas-vindas aos anjos que chegam com o sábado.' },
  { id: 'catolicos', nome: 'Catolicismo', quem: 'Servidores de Deus. Cada pessoa tem um anjo da guarda.', como: 'Pede-se que ele interceda, como na oração do Santo Anjo. A orientação é não dar nome a ele.' },
  { id: 'isla', nome: 'Islã', quem: 'Seres de luz que cumprem o que Deus manda.', como: 'Não se reza a eles. No fim da oração, o fiel vira o rosto para os dois lados e deseja paz, e a saudação inclui os anjos.' },
  { id: 'espiritas', nome: 'Espiritismo', quem: 'Espíritos puros, que já passaram por todos os degraus. Não são uma criação à parte.', como: 'Com prece, em pensamento. Cada pessoa teria também um espírito protetor.' },
  { id: 'umbanda', nome: 'Umbanda', quem: 'O anjo da guarda, que acompanha cada um.', como: 'É comum acender uma vela branca com um copo de água. O jeito certo é o da casa, e se aprende nela.' },
  { id: 'magos', nome: 'Magia cerimonial', quem: 'Forças ligadas a planetas, dias e nomes.', como: 'Com nome, selo, dia e oração, dentro de um ritual.' },
  { id: 'nova-era', nome: 'Nova Era', quem: 'Guias amorosos, sem religião certa.', como: 'Com cartas, meditação, conversa em voz alta e atenção aos sinais.' },
];
export const jeitoDeFalar = (id: string | null | undefined) => JEITOS_DE_FALAR.find(item => item.id === id);

// ---------- o pedido ----------

export interface ParaQuem { id: string; nome: string; costume: string }
export const PARA_QUEM: readonly ParaQuem[] = [
  { id: 'guarda', nome: 'Meu anjo da guarda', costume: 'Para o que é de todo dia.' },
  { id: 'miguel', nome: 'Miguel', costume: 'Costuma-se pedir coragem e proteção.' },
  { id: 'gabriel', nome: 'Gabriel', costume: 'Costuma-se pedir a palavra certa e boas notícias.' },
  { id: 'rafael', nome: 'Rafael', costume: 'Costuma-se pedir companhia na viagem e na doença. O médico continua.' },
  { id: 'sem-nome', nome: 'Sem nome', costume: 'Serve para quem acredita e para quem não sabe.' },
];
export const LIMITE_DO_PEDIDO = 240;

// ---------- a peneira ----------

export interface Furo { id: string; pergunta: string; /** Leva ao 188. */ grave?: boolean }
export const PENEIRA: readonly Furo[] = [
  { id: 'dinheiro', pergunta: 'Pede dinheiro ou presente' },
  { id: 'segredo', pergunta: 'Pede segredo' },
  { id: 'afasta', pergunta: 'Me afasta de quem me ama' },
  { id: 'corpo', pergunta: 'Quer o meu corpo ou a minha intimidade' },
  { id: 'remedio', pergunta: 'Manda parar um remédio' },
  { id: 'medo', pergunta: 'Ameaça ou dá medo' },
  { id: 'machucar', pergunta: 'Manda machucar alguém, ou a mim', grave: true },
];
export const respostaDaPeneira = (marcados: readonly string[]) => PENEIRA.some(item => item.grave && marcados.includes(item.id)) ? 'grave' : marcados.length ? 'pare' : 'nada';

export const TEXTOS_ANGELICOS = {
  abertura: 'Pedir coisas a anjos é um costume antigo, com livros, selos e muita história.',
  viajante: 'Nos relatos antigos, muitas vezes o anjo chega como um viajante qualquer.',
  alado: 'As asas vieram depois, na pintura. A palavra anjo quer dizer mensageiro.',
  rostos: 'O mesmo mensageiro já teve muitas caras. Toque numa.',
  jeitos: 'Uns falam com o anjo. Outros só falam com Deus, e o anjo leva.',
  parentes: 'Quem trabalha com daimons segue outra linha. Ela está na Teurgia e na Goécia.',
  pedido: 'Um jeito simples, escrito pelo app. Se quiser, acenda uma vela de verdade e fique por perto dela.',
  escrever: 'Uma frase basta. Diga o que você quer, e não o que você teme.',
  entregue: 'Entregue. Agora agradeça, mesmo sem resposta.',
  parte: 'O pedido subiu. A sua parte fica aqui embaixo.',
  sumiu: 'O que você escreveu não foi guardado.',
  peneira: 'Quem lida com anjos sempre teve medo de se enganar. A Primeira Carta de João já dizia para pôr os espíritos à prova. Toque no que o recado faz.',
  nada: 'Se nada disso aparece, ainda vale esperar um dia e conversar com alguém.',
  pare: 'Pare aqui. Seja quem for que falou, você não deve obediência. Conte para alguém de confiança.',
  grave: 'Não faça. Procure ajuda agora: ligue 188, de graça, a qualquer hora, ou 192 se houver perigo.',
  vozes: 'Ouvir vozes que mandam ou assustam também tem cuidado e tratamento. Fale com um médico ou psicólogo.',
  limite: 'O app não ensina a chamar anjos nem espíritos. Pedido nenhum troca médico, remédio ou terapia, e ninguém precisa pagar para rezar.',
  fontes: [
    { nome: 'Anjos na arte', url: 'https://en.wikipedia.org/wiki/Angels_in_art' }, { nome: 'Livro de Tobias', url: 'https://en.wikipedia.org/wiki/Book_of_Tobit' }, { nome: 'Sefer ha-Razim', url: 'https://en.wikipedia.org/wiki/Sefer_HaRazim' },
    { nome: 'A literatura dos palácios', url: 'https://en.wikipedia.org/wiki/Hekhalot_literature' }, { nome: 'O livro de Raziel', url: 'https://en.wikipedia.org/wiki/Sefer_Raziel_HaMalakh' }, { nome: 'Ars Notoria', url: 'https://en.wikipedia.org/wiki/Ars_Notoria' },
    { nome: 'John Dee', url: 'https://en.wikipedia.org/wiki/John_Dee' }, { nome: 'Os 72 nomes', url: 'https://en.wikipedia.org/wiki/Shem_HaMephorash' }, { nome: 'Monica Buonfiglio', url: 'https://en.wikipedia.org/wiki/Monica_Buonfiglio' }, { nome: 'Doreen Virtue', url: 'https://en.wikipedia.org/wiki/Doreen_Virtue' },
    { nome: 'Shalom Aleichem', url: 'https://en.wikipedia.org/wiki/Shalom_Aleichem_(liturgy)' }, { nome: 'Catecismo da Igreja Católica, 336', url: 'https://www.vatican.va/archive/cathechism_po/index_new/p1s2c1_198-421_po.html' }, { nome: 'O fim da oração no islã', url: 'https://seekersguidance.org/answers/hanafi-fiqh/where-should-one-look-in-the-prayer-during-the-final-salam/' }, { nome: 'O Livro dos Espíritos, 128 e 129', url: 'https://www.lsi.usp.br/~jessian/spirit/tsb.b2.c1c.html' },
  ],
  deOnde: 'A história vem das fontes. O pedido, a peneira, as perguntas e os gestos são do app, em rascunho, à espera de Matheus. Ler, pedir e tocar não valem pontos.',
} as const;
/** Os gestos de depois do pedido: vão para os Encargos sem dizer de onde vieram. */
export const A_MINHA_PARTE = { nome: 'A minha parte', observe: 'O que depende de você nesse pedido?', gestos: ['Dar o primeiro passo hoje, mesmo pequeno', 'Pedir ajuda a uma pessoa de verdade', 'Fazer por alguém o que eu queria para mim'] } as const;
