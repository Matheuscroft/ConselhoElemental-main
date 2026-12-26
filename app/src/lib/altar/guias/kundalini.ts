/**
 * A Kundalini e o corpo sutil (ADR-031, seção 39; Matheus, 25/12/2026): os canais, os sete centros, a serpente que sobe, o néctar que desce,
 * as quatro tradições que contam essa subida e essa descida, o Tantra sem mito e os sinais de parar. Os sete e as cores deles moram nos Chakras.
 * Nenhuma técnica de despertar é ensinada. O que cada tradição conta vem das fontes do fim; as frases, as perguntas e os gestos são do app, em
 * rascunho. Puro: nada se guarda.
 */
import type { ChakraId } from '../../chakras/chakras';
import type { SalaDeCenas } from './salas';

// ---------- o corpo que se toca ----------

export type FioId = 'serpente' | 'ida' | 'pingala' | 'sushumna' | 'nectar';
export interface Fio { id: FioId; nome: string; tema: string; texto: string; atalho?: { rotulo: string; para: string } }
/** O que passa pelo corpo, além dos centros. Quem olha vê o corpo de costas: a esquerda dele é a de quem olha. */
export const FIOS: readonly Fio[] = [
  { id: 'serpente', nome: 'A serpente', tema: 'Kundalini, a enrolada', texto: 'Dorme na base da coluna, enrolada três voltas e meia. Para a tradição, é a própria Deusa, a força da vida, dentro de cada pessoa.' },
  { id: 'ida', nome: 'Ida', tema: 'O canal da Lua, à esquerda', texto: 'Fresco, quieto, voltado para dentro. Sobe trançando com o outro e termina na narina esquerda. É comparado ao rio Ganges.' },
  { id: 'pingala', nome: 'Pingala', tema: 'O canal do Sol, à direita', texto: 'Quente, ativo, voltado para fora. Termina na narina direita. É comparado ao rio Yamuna.' },
  { id: 'sushumna', nome: 'Sushumna', tema: 'O canal do meio', texto: 'Vai da base ao alto da cabeça e costuma ficar fechado. Quando os dois de lado se equilibram, dizem os textos, ele abre, e é por ele que a serpente sobe.' },
  { id: 'nectar', nome: 'O néctar', tema: 'Amrita, a gota da Lua', texto: 'No alto da cabeça há uma Lua que goteja. A gota cai até o Sol da barriga e se queima. Parte do yoga antigo queria guardar essa gota lá em cima.', atalho: { rotulo: 'As quatro histórias da gota', para: '/altar?kundalini=indiana' } },
];
export const fioDe = (id: string | null | undefined) => FIOS.find(item => item.id === id);

export interface Centro { petalas: number; som?: string; texto: string }
/** O que a tradição conta de cada centro. O nome, a cor e o tema vêm de `lib/chakras/chakras`. */
export const CENTROS: Readonly<Record<ChakraId, Centro>> = {
  raiz: { petalas: 4, som: 'Lam', texto: 'O nome quer dizer raiz que sustenta. É aqui que a serpente dorme e tapa a porta do canal do meio.' },
  sacral: { petalas: 6, som: 'Vam', texto: 'O lugar da água, com uma Lua crescente no centro. O nome quer dizer a morada de si.' },
  plexo: { petalas: 10, som: 'Ram', texto: 'A cidade das joias, com o triângulo do fogo. O Sol que queima o néctar mora por aqui.' },
  cardiaco: { petalas: 12, som: 'Yam', texto: 'Dois triângulos cruzados, um para cima e outro para baixo. O nome quer dizer o som que ninguém bateu.' },
  laringeo: { petalas: 16, som: 'Ham', texto: 'O espaço aberto, onde cabe todo som. O nome quer dizer muito puro.' },
  frontal: { petalas: 2, som: 'Om', texto: 'Aqui os dois canais de lado encontram o do meio. O nome quer dizer comando.' },
  coronario: { petalas: 1000, texto: 'A flor de mil pétalas. Muitos textos nem o contam com os outros: é a chegada, onde a Deusa encontra Shiva.' },
};
/** A altura de cada centro no corpo, em cem partes do desenho, de cima para baixo. */
export const ALTURA_DO_CENTRO: Readonly<Record<ChakraId, number>> = { raiz: 90.5, sacral: 79.5, plexo: 67.5, cardiaco: 53.5, laringeo: 38.5, frontal: 26, coronario: 14 };

// ---------- o que desce e o que sobe ----------

export type HistoriaId = 'indiana' | 'tibetana' | 'chinesa' | 'crista';
export const HISTORIAS: SalaDeCenas & { cenas: readonly (SalaDeCenas['cenas'][number] & { id: HistoriaId })[] } = {
  id: 'desce-e-sobe', nome: 'Desce e sobe', curto: 'Desce e sobe', lugar: 'O corpo', x: 50, y: 50, tema: '', uma: 'história',
  abertura: 'Um líquido que desce, uma força que sobe: quatro tradições contam isso, cada uma do seu jeito. São parecidos, e não são a mesma coisa.',
  deOnde: 'A história indiana e a tibetana são parentes. A chinesa cresceu à parte. A cristã esotérica é do século 20 e já conhecia as outras.',
  cenas: [
    { id: 'indiana', nome: 'O néctar da Lua', tema: 'Índia: bindu e amrita', linhas: [['O que desce', 'A Lua da cabeça goteja um néctar. O Sol da barriga o queima, e por isso, diz o texto, a gente envelhece e morre.'], ['O que sobe', 'Primeiro, a própria gota: o yogue a devolve para o alto. Mais tarde entra a serpente, que sobe e faz o néctar banhar o corpo.'], ['De onde vem', 'Do Amritasiddhi, por volta do século 11, o texto mais antigo do hatha yoga que se conhece. Nasceu entre budistas.']], observe: 'O que tem gastado você sem você notar?', gestos: ['Dormir meia hora mais cedo hoje', 'Dizer não a uma coisa que me esgota'], cuidado: 'O texto falava a monges homens e ligava a gota ao sêmen. É símbolo antigo, não medicina: ninguém encurta a vida por isso.', atalho: { rotulo: 'O yoga por dentro', para: '/altar?yoga=' } },
    { id: 'tibetana', nome: 'As duas gotas', tema: 'Tibete: a branca e a vermelha', linhas: [['O que desce', 'Uma gota branca mora no alto da cabeça. Quando o calor de dentro a derrete, ela escorre pelo canal do meio.'], ['O que sobe', 'Uma gota vermelha mora no umbigo. Dali sobe o fogo, chamado tummo.'], ['De onde vem', 'Do budismo Vajrayana. A forma mais contada diz que a branca vem do pai, e a vermelha, da mãe.']], observe: 'O que aquece você por dentro?', gestos: ['Tomar um banho quente sem pressa', 'Lembrar uma coisa boa que herdei da família'], cuidado: 'O tummo prende o ar com força e só se aprende com mestre. Aqui a gente só conta.', atalho: { rotulo: 'O caminho do diamante, no Budismo', para: '/altar?budismo=historia' } },
    { id: 'chinesa', nome: 'A volta do sopro', tema: 'China: a pequena órbita', linhas: [['O que sobe', 'O sopro, chamado qi, sobe pelas costas, da base da coluna ao alto da cabeça.'], ['O que desce', 'Volta pela frente. Na boca, vira uma saliva doce, que se engole e chega ao ventre.'], ['De onde vem', 'Da alquimia interna do Taoismo. A lenda a liga a Lü Dongbin, um dos Oito Imortais. Uma pedra gravada em 1886, em Pequim, mostra o caminho.']], observe: 'Onde você passa mais tempo: na cabeça ou no corpo?', gestos: ['Andar quinze minutos sentindo os pés', 'Comer devagar uma refeição inteira'], atalho: { rotulo: 'O corpo como paisagem, no Taoismo', para: '/altar?taoismo=' } },
    { id: 'crista', nome: 'O óleo sagrado', tema: 'Cristianismo esotérico: Estados Unidos, 1920', linhas: [['O que desce', 'Um óleo sairia do alto do cérebro e correria pela coluna, como o rio Jordão da Bíblia.'], ['O que sobe', 'Uma vez por mês, quando a Lua passa no signo do Sol da pessoa, nasceria uma semente no plexo solar. Guardada, ela subiria com o óleo e acenderia a cabeça.'], ['De onde vem', 'Do livro God-Man, de George Carey e Inez Perry. Eles leram a Bíblia como um mapa do corpo: Belém, por exemplo, seria o plexo solar.']], observe: 'O que você quer guardar este mês, em vez de gastar?', gestos: ['Escolher uma coisa para cuidar até o fim do mês', 'Passar uma noite sem tela'], cuidado: 'Não é medicina, nem ensino das igrejas. O livro diz que Cristo significa óleo; em grego, significa ungido. E o líquido que banha o cérebro e a coluna não é óleo nem depende da Lua.', atalho: { rotulo: 'Onde a Lua está hoje', para: '/astrolabio' } },
  ],
};
export const historiaDe = (id: string | null | undefined) => HISTORIAS.cenas.find(item => item.id === id);

// ---------- Lua ou Sol agora ----------

export type LadoId = 'esquerda' | 'direita' | 'iguais';
export interface LadoDoAr { id: LadoId; nome: string; titulo: string; texto: string; combina: string }
export const LADOS_DO_AR: readonly LadoDoAr[] = [
  { id: 'esquerda', nome: 'Pela esquerda', titulo: 'Hora da Lua', texto: 'Para a tradição, Ida está à frente: a força fica quieta e se volta para dentro.', combina: 'Combina com ler, escrever, ouvir alguém, descansar.' },
  { id: 'direita', nome: 'Pela direita', titulo: 'Hora do Sol', texto: 'Para a tradição, Pingala está à frente: a força esquenta e se volta para fora.', combina: 'Combina com resolver, arrumar, andar, falar com gente.' },
  { id: 'iguais', nome: 'Os dois iguais', titulo: 'Hora do meio', texto: 'Para a tradição, é quando o canal do meio pode abrir. Costuma durar pouco.', combina: 'Combina com ficar em silêncio por uns minutos.' },
];
export const ladoDe = (id: string | null | undefined) => LADOS_DO_AR.find(item => item.id === id);

const wiki = (nome: string, pagina: string) => ({ nome, url: `https://en.wikipedia.org/wiki/${pagina}` });
export const TEXTOS_DA_KUNDALINI = {
  abertura: 'O corpo que não se vê: dois rios, um canal, sete flores e uma serpente que dorme.',
  corpo: 'O corpo está de costas. Toque numa flor ou escolha um fio.',
  subida: 'A luz sobe flor por flor, e depois o néctar desce. É só para olhar: não tente fazer no corpo.',
  ar: 'Encoste um dedo numa narina e solte o ar. Depois troque. Por qual lado passa mais?',
  ciencia: 'O nariz faz isso sozinho: um lado incha um pouco, o outro abre, e eles se revezam ao longo do dia. Não há nada para corrigir.',
  tantra: 'A palavra vem de tecer, como os fios de um tear. São muitas tradições, hindus e budistas, e quase tudo que se vende com esse nome é outra coisa.',
  mitos: [
    { mito: 'Tantra é sexo', fato: 'O centro dele é mantra, rito, meditação e a Deusa. Ritos sexuais existem em alguns textos, mas são raros e só para iniciados.' },
    { mito: 'A massagem tântrica é milenar', fato: 'Ela é do neotantra, um movimento ocidental do século 20, que juntou ideias da Índia com terapia e sexualidade.' },
    { mito: 'É magia negra', fato: 'Essa fama cresceu com os europeus da época colonial, que conheciam pouco e chamaram tudo de tantrismo. A palavra nem existe nas línguas da Ásia.' },
    { mito: 'O corpo atrapalha o espírito', fato: 'Aqui é o contrário: o corpo é divino e guarda o universo inteiro. Por isso dá para seguir o caminho com casa, trabalho e família.' },
    { mito: 'O mestre pode tudo', fato: 'Não pode. Despertar não é motivo para tocar em alguém, pedir sexo, dinheiro ou segredo. Se pedirem, vá embora e conte a alguém.' },
  ],
  calma: 'A própria tradição pede guia e tempo. Este app não ensina a despertar a serpente. O que ele tem é mais simples:',
  calmas: [
    { nome: 'Respirar com a raiz', texto: 'Respiração suave, sem prender o ar', para: '/chakras?pratica=raiz' },
    { nome: 'Mexer o corpo de leve', texto: 'Três posturas para hoje', para: '/altar?yoga=hoje' },
    { nome: 'Sentar em silêncio', texto: 'Um passo de cada vez', para: '/altar?budismo=meditar' },
  ],
  sentir: 'Calor, tremor, luz, uma corrente pelo corpo: isso acontece com gente que medita muito. Num estudo de 2017 que buscou as experiências difíceis, seis em cada dez meditadores contaram algo assim.',
  pareSe: 'Pare se notar algum destes:',
  parar: ['Você passa noites sem dormir, ou o pensamento não desacelera.', 'O medo não passa, ou nada parece real.', 'Você ouve ou vê coisas que os outros não percebem.', 'O corpo treme ou esquenta fora da prática, e isso assusta.'],
  depois: 'Pare a prática. Coma, ande, durma, fale com alguém de confiança. Se durar ou atrapalhar a vida, procure um médico ou psicólogo e conte tudo, inclusive a meditação.',
  antes: 'Já teve psicose, mania, epilepsia ou problema no coração? Fale com o médico antes de qualquer prática forte de respiração. E não pare remédio por causa de um despertar.',
  socorro: 'Dor no peito, desmaio ou convulsão: ligue 192 (SAMU).',
  historia: [
    { nome: 'A argola', texto: 'O nome vem de enrolada. A primeira menção pode ser de um texto do tantra do século 8. Depois vira nome da Deusa e, na Idade Média, entra no yoga do corpo.' },
    { nome: 'Quantos centros?', texto: 'Já foram quatro, cinco, seis, oito. A conta de seis mais um ficou famosa com um texto de Purnananda, do século 16.' },
    { nome: 'O juiz', texto: 'Em 1919, John Woodroffe, juiz inglês em Calcutá, publicou esse texto em The Serpent Power, com o nome Arthur Avalon. As cores do arco-íris vieram depois, já no Ocidente.' },
    { nome: 'Gopi Krishna', texto: 'Em 1937, na Caxemira, sentiu uma luz subir pela coluna. Contou depois que viveu doze anos entre a alegria, o calor insuportável e a tristeza funda. O livro dele, de 1967, espalhou a palavra pelo mundo.' },
    { nome: 'Sem acordo', texto: 'Para Krishnamacharya, pai do yoga de hoje, ela é um bloqueio que se desfaz, e não uma força que sobe. Para Jung, é uma imagem do que ainda não sabemos de nós.' },
  ],
  deOnde: 'O corpo sutil é um mapa da tradição: não aparece em exame. O que cada tradição conta e a história vêm das fontes abaixo. As frases, as perguntas, os gestos e os desenhos são do app, em rascunho, à espera de Matheus. Ler e tocar não valem pontos.',
  fontes: [
    wiki('Kundalini', 'Kundalini'), wiki('Os canais', 'Nadi_(yoga)'), wiki('Os chakras', 'Chakra'), wiki('O Amritasiddhi', 'Amritasiddhi'), wiki('Bindu', 'Bindu_(symbol)'), wiki('Tummo', 'Tummo'), { nome: 'As gotas (glossário de Lama Yeshe)', url: 'https://www.lamayeshe.com/node/33719' },
    wiki('A pequena órbita', 'Microcosmic_orbit'), { nome: 'God-Man, de Carey e Perry (1920)', url: 'https://archive.org/details/godmanwordmadefl00carerich' }, wiki('Tantra', 'Tantra'), wiki('Neotantra', 'Neotantra'), wiki('John Woodroffe', 'John_Woodroffe'), wiki('Gopi Krishna', 'Gopi_Krishna_(yogi)'),
    wiki('O revezamento do nariz', 'Nasal_cycle'), { nome: 'As experiências difíceis na meditação (estudo de 2017)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5443484/' },
  ],
} as const;
