/**
 * A Árvore da Vida na cabala hermética (ADR-031; pedido de Matheus, 24/12/2026): as dez sefirot, os 22 caminhos e um jeito de usar cada uma
 * na vida real. Nomes e sentidos vêm da tradição; planetas, cores, letras e cartas são os da Golden Dawn. "Quando falta", "quando sobra", o
 * exemplo, a pergunta e os gestos são nossos, e a tela diz isso. A cabala judaica é outra casa, e a tela também diz. Em rascunho. Puro.
 */
import type { AstroId } from '@/lib/astrologia/astros';
import type { Cena, Guia, Sequencia } from './tipos';

export type SefiraId = 'kether' | 'chokmah' | 'binah' | 'chesed' | 'geburah' | 'tiphareth' | 'netzach' | 'hod' | 'yesod' | 'malkuth';
export type Pilar = 'Misericórdia' | 'Severidade' | 'Equilíbrio';
/** Lugar no desenho (em 200 × 300), número na descida, cor e o que a rege no céu. */
export interface Lugar { numero: number; x: number; y: number; /** "r g b". */ cor: string; pilar: Pilar; astro?: AstroId; ceu: string }

export const ARVORE: Readonly<Record<SefiraId, Lugar>> = {
  kether: { numero: 1, x: 100, y: 22, cor: '244 241 232', pilar: 'Equilíbrio', ceu: 'O primeiro movimento' },
  chokmah: { numero: 2, x: 164, y: 58, cor: '176 182 194', pilar: 'Misericórdia', ceu: 'O zodíaco' },
  binah: { numero: 3, x: 36, y: 58, cor: '158 144 196', pilar: 'Severidade', astro: 'saturno', ceu: 'Saturno' },
  chesed: { numero: 4, x: 164, y: 124, cor: '112 160 240', pilar: 'Misericórdia', astro: 'jupiter', ceu: 'Júpiter' },
  geburah: { numero: 5, x: 36, y: 124, cor: '236 104 92', pilar: 'Severidade', astro: 'marte', ceu: 'Marte' },
  tiphareth: { numero: 6, x: 100, y: 158, cor: '244 208 92', pilar: 'Equilíbrio', astro: 'sol', ceu: 'O Sol' },
  netzach: { numero: 7, x: 164, y: 192, cor: '108 200 132', pilar: 'Misericórdia', astro: 'venus', ceu: 'Vênus' },
  hod: { numero: 8, x: 36, y: 192, cor: '242 156 80', pilar: 'Severidade', astro: 'mercurio', ceu: 'Mercúrio' },
  yesod: { numero: 9, x: 100, y: 226, cor: '180 136 236', pilar: 'Equilíbrio', astro: 'lua', ceu: 'A Lua' },
  malkuth: { numero: 10, x: 100, y: 278, cor: '178 164 92', pilar: 'Equilíbrio', ceu: 'A Terra' },
};
/** Daath não tem número: fica no vão entre as três de cima e as outras. Fora da lista; no desenho, leva ao canto dela (`TEXTOS_DA_DAATH`). */
export const DAATH = { x: 100, y: 92 } as const;

export interface CaminhoDaArvore { /** Id da carta em `oraculo/cartas.ts`. */ carta: string; nome: string; letra: string; nomeDaLetra: string; de: SefiraId; ate: SefiraId; uso: string }
const c = (carta: string, nome: string, letra: string, nomeDaLetra: string, de: SefiraId, ate: SefiraId, uso: string): CaminhoDaArvore => ({ carta: `maior-${carta}`, nome, letra, nomeDaLetra, de, ate, uso });
/** Os 22, na ordem do alfabeto hebraico, que é a ordem da descida. */
export const CAMINHOS_DA_ARVORE: readonly CaminhoDaArvore[] = [
  c('louco', 'O Louco', 'א', 'Aleph', 'kether', 'chokmah', 'Começar sem saber tudo.'),
  c('mago', 'O Mago', 'ב', 'Beth', 'kether', 'binah', 'Dar foco a uma intenção.'),
  c('sacerdotisa', 'A Sacerdotisa', 'ג', 'Gimel', 'kether', 'tiphareth', 'Escutar em silêncio o que você já sabe.'),
  c('imperatriz', 'A Imperatriz', 'ד', 'Daleth', 'chokmah', 'binah', 'Juntar impulso e forma para algo nascer.'),
  c('imperador', 'O Imperador', 'ה', 'Heh', 'chokmah', 'tiphareth', 'Pôr ordem no que importa.'),
  c('hierofante', 'O Hierofante', 'ו', 'Vav', 'chokmah', 'chesed', 'Aprender com quem já passou por ali.'),
  c('enamorados', 'Os Enamorados', 'ז', 'Zain', 'binah', 'tiphareth', 'Escolher pelo que você valoriza.'),
  c('carro', 'O Carro', 'ח', 'Cheth', 'binah', 'geburah', 'Avançar numa direção só.'),
  c('forca', 'A Força', 'ט', 'Teth', 'chesed', 'geburah', 'Ser firme com doçura.'),
  c('eremita', 'O Eremita', 'י', 'Yod', 'chesed', 'tiphareth', 'Recolher-se para enxergar melhor.'),
  c('roda-da-fortuna', 'A Roda da Fortuna', 'כ', 'Kaph', 'chesed', 'netzach', 'Aceitar que as fases viram.'),
  c('justica', 'A Justiça', 'ל', 'Lamed', 'geburah', 'tiphareth', 'Pesar os dois lados e responder pelo que fez.'),
  c('enforcado', 'O Enforcado', 'מ', 'Mem', 'geburah', 'hod', 'Parar e olhar por outro ângulo.'),
  c('morte', 'A Morte', 'נ', 'Nun', 'tiphareth', 'netzach', 'Deixar ir uma fase que já acabou.'),
  c('temperanca', 'A Temperança', 'ס', 'Samekh', 'tiphareth', 'yesod', 'Achar a medida, aos poucos.'),
  c('diabo', 'O Diabo', 'ע', 'Ayin', 'tiphareth', 'hod', 'Dar nome ao que prende você.'),
  c('torre', 'A Torre', 'פ', 'Peh', 'netzach', 'hod', 'Deixar cair o que era só fachada.'),
  c('estrela', 'A Estrela', 'צ', 'Tzaddi', 'netzach', 'yesod', 'Voltar a esperar algo bom.'),
  c('lua', 'A Lua', 'ק', 'Qoph', 'netzach', 'malkuth', 'Ir devagar quando não está claro.'),
  c('sol', 'O Sol', 'ר', 'Resh', 'hod', 'yesod', 'Pôr luz no que estava confuso.'),
  c('julgamento', 'O Julgamento', 'ש', 'Shin', 'hod', 'malkuth', 'Responder a um chamado.'),
  c('mundo', 'O Mundo', 'ת', 'Tav', 'yesod', 'malkuth', 'Concluir e levar para a vida.'),
];
/** Os caminhos que tocam uma sefirá, com a outra ponta. */
export const caminhosDaSefira = (id: string) => CAMINHOS_DA_ARVORE.filter(item => item.de === id || item.ate === id).map(item => ({ ...item, outra: item.de === id ? item.ate : item.de }));

/** De baixo para cima: para usar na vida, começa-se pelo chão. */
const SEFIROT: readonly Cena[] = [
  { id: 'malkuth', nome: 'Malkuth', tema: 'Reino: o corpo e o mundo concreto', diz: 'É onde tudo chega: o corpo, a casa, o dinheiro, o dia de hoje. É a esfera da Terra, e a subida começa por ela.',
    falta: 'Os planos não saem da cabeça, e o corpo fica por último.', sobra: 'Só vale o que dá para pegar, e a rotina engole o resto.',
    exemplo: 'Você lê há meses sobre dormir melhor. Deitar meia hora mais cedo hoje ensina mais.', observe: 'O que na sua vida está pedindo chão?',
    gestos: ['Arrumar um canto da casa', 'Resolver uma conta que venho adiando', 'Fazer uma refeição sem tela'], atalho: { rotulo: 'Abrir a Morada', para: '/morada' } },
  { id: 'yesod', nome: 'Yesod', tema: 'Fundamento: hábito, sonho e imagem', diz: 'É a base que não se vê: sonhos, imagens, memória e costume. É a esfera da Lua. A ocultista Dion Fortune a liga às imagens e também à ilusão.',
    falta: 'Cada dia começa do zero, sem um hábito que segure.', sobra: 'A fantasia toma o lugar da vida.',
    exemplo: 'Você decide mudar na segunda. Na quarta, quem decide é o hábito antigo.', observe: 'Que hábito sustenta você, e qual atrapalha?',
    gestos: ['Deixar pronto à noite o que vou usar de manhã', 'Anotar um sonho ao acordar', 'Repetir hoje uma coisa boa que fiz ontem'], atalho: { rotulo: 'Anotar sonhos, no Repouso', para: '/repouso' } },
  { id: 'hod', nome: 'Hod', tema: 'Glória: a razão e a palavra', diz: 'É a mente que dá nome, estuda, explica e combina. É a esfera de Mercúrio. Forma par com Netzach: uma pensa, a outra sente.',
    falta: 'Você sente, mas não acha as palavras.', sobra: 'Você explica tudo para não precisar sentir.',
    exemplo: 'A briga era sobre a louça. Quando alguém disse "eu queria ajuda", ela acabou.', observe: 'O que você ainda não disse com todas as letras?',
    gestos: ['Escrever em três linhas o que me preocupa', 'Fazer a pergunta que venho evitando', 'Ler dez páginas do que quero aprender'], atalho: { rotulo: 'Estudar no Liceu', para: '/liceu' } },
  { id: 'netzach', nome: 'Netzach', tema: 'Vitória: o desejo que continua', diz: 'O nome quer dizer vitória e também permanência. É a emoção, o gosto e a arte, a vontade que faz insistir. É a esfera de Vênus.',
    falta: 'Tudo virou obrigação, e nada dá vontade.', sobra: 'Você segue cada vontade que aparece e não fica com nenhuma.',
    exemplo: 'Você largou três esportes e continua dançando na sala. O corpo já escolheu.', observe: 'O que você faria mesmo que ninguém visse?',
    gestos: ['Fazer dez minutos de algo de que gosto', 'Pôr uma música e dançar', 'Voltar a uma coisa boa que larguei'], atalho: { rotulo: 'Abrir o Ateliê', para: '/atelie' } },
  { id: 'tiphareth', nome: 'Tiphareth', tema: 'Beleza: o centro que equilibra', diz: 'Fica no meio e se liga a todas as outras, menos Malkuth. É a harmonia entre dar e conter. É a esfera do Sol.',
    falta: 'Você muda conforme quem está por perto.', sobra: 'Tudo passa a girar em torno de você.',
    exemplo: 'Dois convites bons no mesmo dia. Fica mais fácil escolher quando você lembra o que importa.', observe: 'Isto combina com quem você quer ser?',
    gestos: ['Escrever em uma frase o que importa para mim', 'Recusar algo que não combina comigo', 'Fazer uma coisa boa sem contar a ninguém'], atalho: { rotulo: 'Escrever no Meu diário', para: '/diario' } },
  { id: 'geburah', nome: 'Geburah', tema: 'Força: limite e coragem', diz: 'É o rigor que julga, limita e corta o que passou da medida. É a esfera de Marte. Forma par com Chesed: sem ela, dar não tem fim.',
    falta: 'Você diz sim a tudo e depois fica com raiva.', sobra: 'Dureza com os outros ou com você.',
    exemplo: 'A conversa que já deu voltas por uma hora. Alguém precisa dizer: "vamos parar por hoje".', observe: 'Que limite você já sabe que precisa pôr?',
    gestos: ['Dizer um não com educação', 'Cancelar algo que não uso', 'Fazer primeiro a tarefa que mais evito'],
    cuidado: 'Rigor não é castigo. Se alguém machuca você, pôr limite sozinho pode não bastar: procure ajuda.', atalho: { rotulo: 'Ver os Treinos', para: '/treinos' } },
  { id: 'chesed', nome: 'Chesed', tema: 'Misericórdia: dar e abrir espaço', diz: 'É o amor que se dá, a bondade e a fartura. É a esfera de Júpiter. Forma par com Geburah: sem ela, o limite vira dureza.',
    falta: 'Você guarda tudo para depois: o elogio, a ajuda, a louça bonita.', sobra: 'Você dá até ficar sem nada, ou dá para poder cobrar.',
    exemplo: 'Um elogio que você pensou e não disse. Dizer custa pouco e muda a tarde de alguém.', observe: 'Onde cabe mais generosidade, inclusive com você?',
    gestos: ['Elogiar alguém por algo preciso', 'Oferecer ajuda antes que peçam', 'Perdoar um erro pequeno meu'], atalho: { rotulo: 'Abrir os Laços', para: '/lacos' } },
  { id: 'binah', nome: 'Binah', tema: 'Entendimento: dar forma', diz: 'Recebe a ideia vaga e a trabalha até ficar clara. O Zohar a chama de mãe. É a esfera de Saturno, do tempo e do limite.',
    falta: 'Muitas ideias, e nenhuma com prazo ou tamanho.', sobra: 'Tanta cautela que nada começa.',
    exemplo: '"Quero escrever um livro" pesa. "Uma página por dia, às sete" já tem forma.', observe: 'Que forma isso precisa ter para existir?',
    gestos: ['Pôr data e tamanho em uma ideia', 'Ficar dez minutos em silêncio', 'Entender um problema antes de resolver'], atalho: { rotulo: 'Ver as Grandes Obras', para: '/grandes-obras' } },
  { id: 'chokmah', nome: 'Chokmah', tema: 'Sabedoria: a ideia que chega', diz: 'É o primeiro impulso, a ideia inteira antes de virar plano. A Golden Dawn a liga ao zodíaco.',
    falta: 'Nada de novo entra, e os dias se repetem.', sobra: 'Uma ideia atrás da outra, sem pouso.',
    exemplo: 'A solução que aparece no banho, quando você já parou de procurar.', observe: 'Que ideia volta sempre, mesmo sem você chamar?',
    gestos: ['Anotar uma ideia sem julgar', 'Andar quinze minutos sem o telefone', 'Fazer de outro jeito uma coisa de sempre'], atalho: { rotulo: 'Guardar no Grimório', para: '/grimorio' } },
  { id: 'kether', nome: 'Kether', tema: 'Coroa: o começo de tudo', diz: 'É a origem, antes de qualquer forma. O Zohar diz que é a mais oculta das coisas ocultas.',
    falta: 'Você faz muito e já não sabe para quê.', sobra: 'Só o alto importa, e a vida de todo dia fica largada.',
    exemplo: 'No fim de um dia cheio, você lembra por que começou. Às vezes é isso que ajuda a continuar.', observe: 'Para que você faz o que faz?',
    gestos: ['Ficar cinco minutos sem fazer nada', 'Escrever por que comecei', 'Agradecer por algo antes de dormir'],
    cuidado: 'Buscar o alto não é fugir da vida. A Árvore sempre desce de volta ao Reino.' },
];

const ARVORE_DA_VIDA: Sequencia = {
  tipo: 'arvore', nome: 'A Árvore da Vida', uma: 'sefirá', abertura: 'Toque numa esfera. Cada uma se chama sefirá; todas juntas, sefirot.',
  deOnde: 'Os nomes vêm da cabala judaica. Os planetas, as cores e as cartas são os da Golden Dawn. "Quando falta", "quando sobra", os exemplos, as perguntas e os gestos são do app.',
  // Pelo planeta do dia. Kether, Chokmah e Malkuth não têm um dos sete.
  semana: ['tiphareth', 'yesod', 'geburah', 'hod', 'chesed', 'netzach', 'binah'], cenas: SEFIROT,
};
export const SEQUENCIAS_DA_CABALA: Readonly<Record<string, Sequencia>> = { 'cabala-hermetica': ARVORE_DA_VIDA };

const f = (frase: string, cena: SefiraId) => ({ frase, ficha: 'cabala-hermetica', cena });
export const GUIAS_DA_CABALA: Readonly<Record<string, Guia>> = { 'cabala-hermetica': {
  abertura: 'Um mapa com dez esferas e 22 caminhos. Serve para olhar o mundo e também para olhar a si.',
  situacoes: [
    f('Digo sim a tudo e me canso', 'geburah'), f('Tenho muitas ideias e nenhum plano', 'binah'), f('Planejo muito e não faço', 'malkuth'), f('Não sei mais por que faço isto', 'kether'), f('Não consigo manter um hábito', 'yesod'),
    f('Perdi a vontade', 'netzach'), f('Sinto, mas não sei explicar', 'hod'), f('Eu me cobro demais', 'chesed'), f('Preciso escolher entre dois caminhos', 'tiphareth'), f('Os dias estão todos iguais', 'chokmah'),
  ],
  roteiro: { nome: 'Levar uma ideia até o chão', texto: 'A Árvore também se lê de cima para baixo: da intenção ao primeiro ato. Pense em algo que você quer fazer e responda uma pergunta por sefirá.', modelo: 'descer-a-arvore' },
  ideias: [
    { nome: 'Dez e 22', texto: 'São dez sefirot e 22 caminhos entre elas. Cada caminho tem uma letra hebraica e, na Golden Dawn, uma carta do tarô.' },
    { nome: 'Os três pilares', texto: 'De um lado, o que dá e expande: Misericórdia. Do outro, o que contém e dá forma: Severidade. No meio, o Equilíbrio.' },
    { nome: 'A descida', texto: 'A luz desce da primeira à décima, em zigue-zague, como um raio. Quem estuda a Árvore costuma fazer o caminho de volta, a partir de Malkuth.' },
    { nome: 'Daath', texto: 'O círculo tracejado, que não entra na conta das dez. Tem um canto só dela nesta página.' },
    { nome: 'Os quatro mundos', texto: 'A Árvore se repete em quatro níveis, do mais sutil ao mais concreto. No tarô, cada naipe fala de um deles.' },
  ],
  origem: { titulo: 'As três cabalas', texto: 'Têm a mesma raiz e propósitos diferentes. A judaica é a de origem e faz parte de uma religião viva. A hermética é uma leitura ocidental, e não a substitui.',
    itens: [{ id: 'cabala-judaica', epoca: 'Idade Média' }, { id: 'cabala-crista', epoca: 'Renascimento' }, { id: 'cabala-hermetica', epoca: 'Do Renascimento à Golden Dawn' }] },
  legadoTitulo: 'Quem usa a Árvore',
  legado: [
    { id: 'golden-dawn', texto: 'Fez dela a base dos seus graus e estudos' }, { id: 'thelema', texto: 'Crowley ampliou as listas de correspondências' },
    { id: 'hermetismo', texto: 'Divide com ela a subida pelos sete céus' },
  ],
  fontes: [
    { nome: 'Sefirot', url: 'https://en.wikipedia.org/wiki/Sefirot' }, { nome: 'Árvore da Vida', url: 'https://en.wikipedia.org/wiki/Tree_of_life_(Kabbalah)' },
    { nome: 'Planetas da Golden Dawn', url: 'https://yeatsvision.com/Cabbala.html' }, { nome: 'Cartas e letras, Liber 78', url: 'https://web.archive.org/web/2023/https://www.sacred-texts.com/oto/lib78.htm' },
  ],
} };

/** O canto da Daath (`components/altar/CantoDaDaath.tsx`). O que é da tradição sai das fontes; "do saber ao viver", com os exemplos, é do app. */
export const TEXTOS_DA_DAATH = {
  titulo: 'Daath, fora da conta',
  abertura: 'No desenho, ela é o círculo tracejado entre as três de cima e as outras. O nome quer dizer conhecimento, e também se escreve Daat ou Da\'at. Ela não é a décima primeira.',
  linhas: [
    ['Por que não conta', 'Um dos livros mais antigos da cabala diz que são "dez, e não nove; dez, e não onze". Por isso Daath não soma: quando uma lista judaica a inclui, deixa Kether de fora.'],
    ['Na cabala judaica', 'É onde a ideia (Chokmah) e o entendimento (Binah) se juntam e viram ligação. A palavra tem a raiz do verbo de "Adão conheceu Eva": conhecer é se unir, e não só saber sobre.'],
    ['Na magia ocidental', 'É a sefirá escondida, no Abismo, o vão que separa as três de cima do resto. No Thelema, atravessar esse vão é soltar a ideia que se faz de si.'],
  ],
  degraus: ['Eu sei', 'Eu entendo', 'Eu vivo'],
  assuntos: [
    { id: 'descanso', nome: 'Descanso', frases: ['Dormir pouco faz mal.', 'Quando durmo mal, brigo à toa e erro no trabalho.', 'Hoje eu largo o celular às dez e deito.'], gesto: 'Largar o celular e deitar às dez' },
    { id: 'dinheiro', nome: 'Dinheiro', frases: ['É bom guardar um pouco.', 'Sem reserva, qualquer conserto vira dívida.', 'Separo vinte reais no dia em que recebo.'], gesto: 'Separar vinte reais hoje' },
    { id: 'conversa', nome: 'Conversa', frases: ['Falar do que incomoda ajuda.', 'Quando eu calo, a mágoa sai em outra hora.', 'Digo hoje, com calma, uma coisa só.'], gesto: 'Dizer com calma o que me incomoda' },
    { id: 'corpo', nome: 'Corpo', frases: ['Andar faz bem.', 'Nos dias em que ando, penso melhor.', 'Desço um ponto antes e vou a pé.'], gesto: 'Descer um ponto antes e ir a pé' },
  ],
  pergunta: 'O que você já sabe há tempos e ainda não vive?',
  deOnde: '"Do saber ao viver" e os exemplos são leitura do app. Não estão nos textos antigos.',
  fontes: [
    { nome: 'Daat', url: 'https://en.wikipedia.org/wiki/Da%27at' }, { nome: 'O livro da formação, capítulo 1', url: 'https://voices.sefaria.org/sheets/755504' },
    { nome: 'Sefirot, em Chabad', url: 'https://www.chabad.org/137112' }, { nome: 'O Abismo, em Thelema', url: 'https://en.wikipedia.org/wiki/Abyss_(Thelema)' },
  ],
} as const;
/** A "árvore da morte" (`components/altar/AsCascas.tsx`). O que é da tradição sai da fonte; ler a casca como qualidade que passou da medida é do app. */
export const TEXTOS_DAS_CASCAS = {
  abertura: 'Muita gente chama de árvore da morte. Na cabala, a palavra é qlippoth: cascas. Toque numa esfera para ver o que acontece quando a qualidade dela passa da medida.',
  linhas: [
    ['Na cabala', 'O Zohar compara as cascas à da noz, que envolve o que é santo. São também o lado impuro, o oposto das sefirot, chamado de Outro Lado.'],
    ['No ocultismo', 'A partir do século XIX, a magia hermética leu as cascas como mundos e seres, e as misturou com listas de demônios.'],
    ['Até onde vai', 'O app não traz nomes, chamados nem rito com as cascas. Se algo assim anda tirando o seu sono ou dando medo, converse com alguém de confiança ou com um profissional.'],
  ],
  deOnde: '"Quando vira casca" é leitura do app, sobre o dia a dia. Não está nos textos antigos.',
  fonte: { nome: 'Qlippoth', url: 'https://en.wikipedia.org/wiki/Qlippoth' },
} as const;
