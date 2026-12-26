/**
 * Daimon, gênio e anjo da guarda (ADR-031, seção 21, quarta parte): oito jeitos de contar que ninguém anda sozinho. São ideias parentes,
 * não a mesma coisa, e a página diz de onde vem cada uma. Só história: nada de como chamar ou falar com alguém. Os textos são resumo de
 * Astro Boy, à espera de Matheus. Puro.
 */
import { semAcento } from './caminhos';
import type { Ligacao } from './compendio';

export interface QuemAcompanha {
  id: string; /** Também o nome do desenho. */ nome: string; /** Tradição e, quando ajuda, a época. */ de: string;
  quem: string; conta: string; naoE: string; naVida: string; observe: string; gestos: readonly [string, string, string]; atalho: Ligacao;
}
export const QUEM_ACOMPANHA: readonly QuemAcompanha[] = [
  { id: 'fravashi', nome: 'Fravashi', de: 'Zoroastrismo, Irã antigo',
    quem: 'A parte mais alta de cada pessoa. Existe antes do nascimento, acompanha a vida e continua depois da morte.',
    conta: 'Nos textos antigos, as fravashis são guerreiras que protegem os seus descendentes. Os últimos dias do ano são delas, e a casa recebe os que já se foram. O primeiro mês e o dia 19 de cada mês também levam o nome delas.',
    naoE: 'Não é alguém de fora que vem ajudar. É a essência da própria pessoa.',
    naVida: 'Quem veio antes ainda sustenta alguma coisa em você.', observe: 'O que você faz bem e aprendeu com alguém da família?',
    gestos: ['Perguntar uma história antiga a alguém da família', 'Arrumar a casa para o ano que vem', 'Olhar uma foto de quem veio antes de mim'], atalho: { rotulo: 'Laços', para: '/lacos' } },
  { id: 'daimon', nome: 'Daimon', de: 'Grécia antiga',
    quem: 'Um ser entre os deuses e as pessoas. Leva os pedidos para cima e traz as respostas para baixo.',
    conta: 'Hesíodo conta que as pessoas da Idade de Ouro viraram daimones que guardam os vivos. Sócrates dizia ouvir, desde criança, um sinal que só o impedia de errar e nunca mandava fazer nada. Em Platão há duas versões: numa, cada um recebe o seu daimon por sorteio; na outra, é a alma que escolhe o dela antes de nascer.',
    naoE: 'Não é demônio. Podia ser bom ou mau. O sentido só de mal veio depois, com autores cristãos.',
    naVida: 'Às vezes o melhor conselho é um "não faça".', observe: 'O que você quase fez e algo em você segurou?',
    gestos: ['Esperar um dia antes de responder aquela mensagem', 'Dizer não a uma coisa hoje', 'Escrever uma decisão e reler amanhã'], atalho: { rotulo: 'A Grécia e Roma por dentro', para: '/altar?grecia=' } },
  { id: 'bom-daimon', nome: 'O bom daimon', de: 'Grécia e Alexandria',
    quem: 'O protetor da casa. Em grego, Agathos Daimon.',
    conta: 'No fim da refeição, bebiam-se ou derramavam-se umas gotas de vinho puro em honra dele. Em Alexandria ele aparece como serpente, guarda da cidade e das casas. A companheira dele é a Boa Sorte, Tyche.',
    naoE: 'A serpente aqui não é ameaça: é o bicho que cuida da casa.',
    naVida: 'Da mesma palavra vem "eudaimonia", a vida que vai bem.', observe: 'O que faz a sua casa ser um lugar bom?',
    gestos: ['Agradecer em voz alta no fim da refeição', 'Consertar uma coisa pequena em casa', 'Pôr a mesa com capricho hoje'], atalho: { rotulo: 'Morada', para: '/morada' } },
  { id: 'genio', nome: 'Gênio', de: 'Roma antiga',
    quem: 'A força de vida que nasce com cada um e vai embora com ele. O das mulheres se chamava juno.',
    conta: 'O dia dele era o aniversário: bolo de mel, incenso e vinho no altar da casa. Um autor romano conta que, nesse dia, não se matava animal nenhum, para não tirar uma vida na data em que se ganhou a própria. Lugares também tinham o seu, o genius loci, muitas vezes pintado como serpente. Até a cidade de Roma tinha um.',
    naoE: 'Não é o gênio da lâmpada. Aquele é o jinn das histórias árabes, que os tradutores chamaram de gênio pela semelhança dos nomes.',
    naVida: 'Nas comédias romanas, o avarento que se nega tudo "rouba" o próprio gênio.', observe: 'Do que você gosta e tem deixado para depois?',
    gestos: ['Fazer uma coisa só porque gosto', 'Planejar o meu próximo aniversário', 'Visitar um lugar que me faz bem'], atalho: { rotulo: 'Arcádia', para: '/arcadia' } },
  { id: 'anjo-da-guarda', nome: 'Anjo da guarda', de: 'Judaísmo e cristianismo',
    quem: 'Um anjo que Deus envia para guardar e guiar uma pessoa.',
    conta: 'O Salmo 91 diz que Deus manda os seus anjos guardarem você em todos os caminhos. No livro de Tobias, Rafael anda com o rapaz a viagem inteira sem dizer quem é. Para a Igreja Católica, cada fiel tem ao lado um anjo protetor, e o dia deles é 2 de outubro. Entre ortodoxos e protestantes a ideia também aparece, com diferenças.',
    naoE: 'Ele não é a alma de alguém que morreu, nem parte da pessoa. E a Igreja Católica orienta a não lhe dar nome.',
    naVida: 'Cuidar de alguém no caminho, sem fazer alarde, é uma forma de amor.', observe: 'Quem já andou ao seu lado sem você perceber?',
    gestos: ['Agradecer a quem cuidou de mim', 'Acompanhar alguém até em casa', 'Mandar mensagem para saber se a pessoa chegou bem'], atalho: { rotulo: 'Anjos', para: '/altar?compendio=anjos' } },
  { id: 'escribas', nome: 'Os que guardam e os que escrevem', de: 'Islã',
    quem: 'Anjos que acompanham cada pessoa. Uns a guardam, pela frente e por trás. Outros dois anotam o que ela faz.',
    conta: 'O Alcorão fala dos "nobres escritores". Pela tradição, o da direita anota o bem e o da esquerda, o mal. Vários relatos contam essa história pelo lado da misericórdia: uma boa ação vale por dez, e o erro espera algumas horas pelo arrependimento antes de ser escrito.',
    naoE: 'Não se reza para eles: a oração é só para Deus. Por respeito, o desenho mostra os livros, e não os anjos.',
    naVida: 'O que se faz sem ninguém ver também conta.', observe: 'Que gesto bom de hoje ninguém viu?',
    gestos: ['Fazer um favor sem contar para ninguém', 'Pedir desculpa hoje, sem esperar', 'Escrever três coisas boas que fiz'], atalho: { rotulo: 'Meu diário', para: '/diario' } },
  { id: 'fylgja', nome: 'Fylgja', de: 'Povos nórdicos',
    quem: 'Um ser ligado ao destino de alguém. O nome quer dizer "a que acompanha".',
    conta: 'Aparece em sonhos, como mulher ou como bicho, e o bicho combina com a pessoa: lobo, urso, águia, raposa, boi. Apesar do nome, costuma ir na frente e chegar antes dela. Há também a que segue uma família inteira.',
    naoE: 'Não é um animal que a pessoa escolhe: ele mostra como ela é. Perto da morte, conta-se que a fylgja passa a andar atrás.',
    naVida: 'A fama e o jeito da gente chegam antes de nós.', observe: 'O que as pessoas sentem quando você entra?',
    gestos: ['Chegar cinco minutos antes', 'Cumprimentar todo mundo pelo nome', 'Anotar o sonho desta noite'], atalho: { rotulo: 'Repouso', para: '/repouso' } },
  { id: 'sagrado-anjo', nome: 'Sagrado Anjo Guardião', de: 'Magia cerimonial',
    quem: 'O guia que o mago busca conhecer. Vem do livro de Abramelin, atribuído a Abraão de Worms, do século XV.',
    conta: 'Mathers traduziu o livro para o inglês em 1897, e a ideia entrou na Golden Dawn. Aleister Crowley fez dela o centro da Thelema. Primeiro ele escreveu que era o "eu silencioso" de cada um. No fim da vida, disse que era um ser à parte.',
    naoE: 'Não é o anjo da guarda do catecismo, apesar do nome. O app conta a história e não ensina o rito.',
    naVida: 'Saber o que se quer de verdade pede tempo e silêncio.', observe: 'O que você faria se ninguém fosse julgar?',
    gestos: ['Ficar dez minutos sem telefone', 'Escrever o que eu quero deste ano', 'Riscar da lista o que não é meu'], atalho: { rotulo: 'A magia cerimonial por dentro', para: '/altar?cerimonial=' } },
];

/** As perguntas que separam um do outro. As respostas seguem a ordem de `COLUNAS`. */
export const COLUNAS = ['Daimon', 'Gênio', 'Anjo da guarda'] as const;
export const LADO_A_LADO: readonly { pergunta: string; respostas: readonly [string, string, string] }[] = [
  { pergunta: 'O que é', respostas: ['Um ser entre os deuses e nós', 'A força de vida da pessoa', 'Um mensageiro de Deus'] },
  { pergunta: 'Como chega', respostas: ['Por sorteio ou por escolha da alma', 'Nasce junto', 'Deus envia'] },
  { pergunta: 'O que faz', respostas: ['Avisa e leva recados', 'Dá vida, gosto e sorte', 'Guarda e guia'] },
  { pergunta: 'Pode ser mau?', respostas: ['Pode', 'Está na sorte boa e na má', 'Não'] },
  { pergunta: 'O dia dele', respostas: ['O fim da refeição, para o bom daimon', 'O aniversário', '2 de outubro, na Igreja Católica'] },
];

/** Como uma palavra virou outra. */
export const DE_DAIMON_A_DEMONIO: readonly { quando: string; texto: string }[] = [
  { quando: 'Homero', texto: 'Daimon é um deus, ou uma força divina que a pessoa sente e não sabe de quem vem.' },
  { quando: 'Hesíodo', texto: 'São os mortos da Idade de Ouro, que guardam os vivos sem ser vistos.' },
  { quando: 'Platão', texto: 'É quem fica no meio do caminho. O próprio Amor é um grande daimon.' },
  { quando: 'Depois de Platão', texto: 'Os gregos passam a separar os bons dos maus.' },
  { quando: 'Autores cristãos', texto: 'A palavra fica só com os maus. Daí vem "demônio". O lado bom passa a ser do anjo da guarda.' },
];

export const TEXTOS_DA_GUARDA = {
  abertura: 'Muitos povos contam que ninguém anda sozinho. Cada um deu um nome a essa companhia.',
  parentes: 'São ideias parentes, não a mesma coisa. A magia moderna juntou várias numa só, e por isso é comum ver os nomes misturados.',
  aviso: 'Esta página conta histórias e não ensina a chamar ninguém. Se uma voz manda em você, assusta ou não passa, procure um profissional de saúde.',
} as const;

const wiki = (nome: string, pagina: string) => ({ nome, url: `https://en.wikipedia.org/wiki/${pagina}` });
export const FONTES_DA_GUARDA = [
  wiki('Daimon', 'Daimon'), { nome: 'Platão, Apologia de Sócrates', url: 'https://www.gutenberg.org/ebooks/1656' }, { nome: 'Platão, O Banquete', url: 'https://www.gutenberg.org/ebooks/1600' }, { nome: 'Platão, Fédon', url: 'https://www.gutenberg.org/ebooks/1658' }, { nome: 'Platão, A República, livro X', url: 'https://www.gutenberg.org/ebooks/1497' },
  wiki('Agathos Daimon', 'Agathodaemon'), wiki('Gênio romano', 'Genius_(mythology)'), wiki('Juno', 'Juno_(mythology)'), wiki('Genius loci', 'Genius_loci'), wiki('Fravashi', 'Fravashi'), wiki('Anjo da guarda', 'Guardian_angel'),
  { nome: 'Catecismo da Igreja Católica, 336', url: 'https://www.vatican.va/archive/cathechism_po/index_new/p1s2c1_198-421_po.html' }, wiki('Os nobres escritores', 'Kiraman_Katibin'), wiki('Fylgja', 'Fylgja'),
] as const;

export const desenhoDaGuarda = (id: string) => `/compendio/guarda/cenas/${id}.webp`;
/** Para a busca do Compêndio: pelo nome, a partir de três letras. */
export function buscarQuemAcompanha(busca: string): readonly QuemAcompanha[] {
  const alvo = semAcento(busca.trim());
  return alvo.length < 3 ? [] : QUEM_ACOMPANHA.filter(item => semAcento(item.nome).includes(alvo));
}
