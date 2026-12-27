/**
 * As práticas do Altar por elemento (ADR-031, seção 64; Matheus, 27/12/2026). Mora em `/altar?elemento=…`.
 * A regra é uma só: primeiro o que está no centro do gesto (chama, água, fumaça, terra); sem material, o que a pessoa faz (querer, sentir,
 * dizer, firmar). Quando os livros discordam, `toca` diz. É só um jeito de achar: não muda os pontos, que continuam em `praticas.ts`. Puro.
 */
import type { ElementId } from '@/types';

export type LugarDoElemento = ElementId | 'centro';
/** Uma prática com registro abre a folha dela; as outras levam a uma página. `cena`: o desenho, em `/compendio`. */
export interface CartaoDoElemento { nome?: string; pratica?: string; para?: string; cena: string; uma: string; /** O outro elemento que ela toca, ou onde os livros discordam. */ toca?: string }
export interface FolhaDoElemento {
  id: LugarDoElemento; nome: string; verbo: string; cena: string; abertura: string; usa: string; faz: string;
  praticas: readonly CartaoDoElemento[]; /** Os ids do Sopro, dos modelos de ritual e do livro de feitiços. O teste confere que nenhum sobra nem se repete. */ sopro: readonly string[]; rituais: readonly string[]; feiticos: readonly string[];
  adivinhar: readonly CartaoDoElemento[]; lerMais: readonly { rotulo: string; para: string }[];
}

/** Na ordem do quadro: Ar e Terra ficam em diagonal, e Fogo e Água também, porque são os opostos. */
export const ELEMENTOS_DO_ALTAR: readonly FolhaDoElemento[] = [
  { id: 'ar', nome: 'Ar', verbo: 'Dizer e respirar', cena: 'elemental/cenas/ar', abertura: 'O que não se vê, mas se ouve e se sente: o fôlego, a fumaça, o som e a palavra.', usa: 'Incenso, sino, voz, vento', faz: 'Respirar, dizer, cantar, escutar',
    praticas: [
      { pratica: 'respiracao', cena: 'elemental/cenas/respiracao', uma: 'O ar que entra e sai, sem prender' },
      { pratica: 'defumacao', cena: 'elemental/cenas/incenso', uma: 'A fumaça que passa pela casa', toca: 'A brasa é Fogo, e a erva é Terra.' },
      { pratica: 'mantra', cena: 'som/cenas/mantras', uma: 'Um som repetido' },
      { pratica: 'oracao', cena: 'som/cenas/contas', uma: 'As suas palavras ou as da sua tradição' },
      { pratica: 'afirmacao', cena: 'elemental/cenas/palavra', uma: 'Uma frase dita a si' },
      { pratica: 'bencao', cena: 'som/cenas/bem-dizer', uma: 'Dizer o bem a alguém' },
      { pratica: 'gratidao', cena: 'som/cenas/dizer', uma: 'Dizer o que se agradece hoje' },
      { nome: 'Escutar o que soa', para: '/sopro?pratica=redor', cena: 'som/cenas/tigela', uma: 'Meditar pelo ouvido, com os sons ao redor' },
    ],
    sopro: ['longa', 'igual', 'suspiro', 'narinas', 'zumbido', 'barriga', 'despertar', 'redor', 'tigela', 'nota', 'mantra', 'musica', 'atencao'],
    rituais: ['ritual-do-ar', 'quatro-ventos', 'mantra', 'palavra-dita', 'som-e-silencio', 'sentar-e-voltar', 'novena', 'limpeza-casa', 'bencao-casa', 'uma-boa-pergunta', 'uma-ideia-no-dia', 'sete-respostas', 'falar-a-sos', 'cantar-em-silencio', 'antes-de-decidir'],
    feiticos: [],
    adivinhar: [
      { nome: 'O voo das aves', para: '/altar?videncia=aves-de-roma', cena: 'videncia/cenas/aves-de-roma', uma: 'Os romanos liam o céu antes de decidir' },
      { nome: 'Abrir um livro', para: '/altar?videncia=qualquer-livro', cena: 'videncia/cenas/qualquer-livro', uma: 'A frase em que o dedo cai' },
    ],
    lerMais: [{ rotulo: 'O caminho do ar', para: '/altar?elemental=ar' }, { rotulo: 'Som, voz e palavra', para: '/altar?som=' }, { rotulo: 'O sopro da vida', para: '/altar?ponte=sopro' }] },

  { id: 'fogo', nome: 'Fogo', verbo: 'Querer e mudar', cena: 'elemental/cenas/fogo', abertura: 'O que aquece, ilumina e transforma: a chama, o Sol e a vontade.', usa: 'Vela, brasa, Sol, forno', faz: 'Querer, começar, queimar, transformar',
    praticas: [
      { pratica: 'vela', cena: 'popular/cenas/vela', uma: 'Uma luz por alguém ou por algo' },
      { pratica: 'trataka', cena: 'elemental/cenas/vela', uma: 'Pousar os olhos na chama' },
      { nome: 'Queimar ervas e calcinar', para: '/altar?alquimia=espagiria', cena: 'alquimia/cenas/calcinar', uma: 'A erva vira cinza, e da cinza os alquimistas tiravam o sal', toca: 'Só para ler: calcinar pede forno. A fumaça da erva fica no Ar.' },
      { pratica: 'saudar-sol', cena: 'natural/cenas/girassol', uma: 'Receber a luz no começo ou no fim do dia' },
      { pratica: 'banho-sol', cena: 'elemental/cenas/coragem', uma: 'O Sol manso na pele' },
      { pratica: 'sigilo', cena: 'caos/cenas/sigilos', uma: 'Uma vontade que vira desenho', toca: 'No papel, também é Terra. Aqui conta a vontade.' },
      { pratica: 'danca', cena: 'elemental/cenas/purificacao', uma: 'Mexer até o corpo esquentar', toca: 'O tambor também chama a Terra, pelos pés.' },
      { nome: 'O que precisa mudar', para: '/altar?elemental=transformacao', cena: 'elemental/cenas/transformacao', uma: 'Pôr no caldeirão o que já deu' },
    ],
    sopro: ['luz'],
    rituais: ['uma-vela-com-hora', 'trataka', 'uma-luz-e-um-obrigado', 'tres-velas', 'luz-da-lareira', 'sigilo', 'transmutacao', 'quatro-verbos', 'juntar-faiscas'],
    feiticos: ['vela-da-coragem'],
    adivinhar: [
      { nome: 'Ler a chama', para: '/altar?videncia=ler-a-chama', cena: 'videncia/cenas/ler-a-chama', uma: 'Alta, baixa ou torta: o que se dizia' },
      { nome: 'A fumaça que fala', para: '/altar?videncia=fumaca-que-fala', cena: 'videncia/cenas/fumaca-que-fala', uma: 'Na Mesopotâmia, liam o incenso na brasa' },
    ],
    lerMais: [{ rotulo: 'O caminho do fogo', para: '/altar?elemental=fogo' }, { rotulo: 'A Alquimia por dentro', para: '/altar?alquimia=' }, { rotulo: 'O Sol na natureza', para: '/altar?natural=girassol' }] },

  { id: 'agua', nome: 'Água', verbo: 'Sentir e receber', cena: 'elemental/cenas/agua', abertura: 'O que acolhe, lava e reflete: o banho, a Lua, o sonho e a imagem que vem.', usa: 'Água, tigela, espelho, Lua', faz: 'Sentir, imaginar, sonhar, soltar',
    praticas: [
      { pratica: 'contemplar-agua', cena: 'natural/cenas/mare', uma: 'Mar, chuva ou um copo: olhar e escutar' },
      { pratica: 'banho-ervas', cena: 'elemental/cenas/banho', uma: 'A erva na água, com uma intenção', toca: 'A erva é Terra.' },
      { pratica: 'visualizacao', cena: 'jung/cenas/imaginar-acordado', uma: 'Imaginar sentindo', toca: 'Muitos livros de hoje põem no Ar, porque imaginar também é pensar.' },
      { pratica: 'nidra', cena: 'sonhos/cenas/adormecer', uma: 'Deitar e descansar entre a vigília e o sono', toca: 'Passa pelo corpo todo, e por isso toca a Terra.' },
      { pratica: 'sombra', cena: 'jung/cenas/lado-guardado', uma: 'Escrever sobre o que se evita' },
      { nome: 'Sonhos e viagem astral', para: '/altar?sonhos=', cena: 'sonhos/cenas/saber-que-sonha', uma: 'Lembrar, perguntar e perceber que sonha' },
    ],
    sopro: ['chuva', 'nidra', 'bondade', 'lugar', 'velho', 'lucido', 'projecao'],
    rituais: ['banho-ervas', 'olhar-na-agua', 'lua-nova', 'lua-cheia', 'limpar-guardar-fechar', 'dissolver-e-juntar', 'duas-tacas', 'sete-ondas', 'libacao', 'tres-brindes', 'desejar-o-bem', 'pergunta-ao-sonho', 'partir-e-voltar', 'conversar-com-a-imagem', 'integrar-sombra', 'pesar-o-coracao', 'despedida'],
    feiticos: ['agua-da-lua', 'carta-na-agua', 'espelho-gentil'],
    adivinhar: [
      { nome: 'Óleo na água', para: '/altar?videncia=oleo-na-agua', cena: 'videncia/cenas/oleo-na-agua', uma: 'Uma tigela, umas gotas e as formas' },
      { nome: 'O espelho negro', para: '/altar?videncia=espelho-negro', cena: 'videncia/cenas/espelho-negro', uma: 'Olhar um escuro que reflete' },
    ],
    lerMais: [{ rotulo: 'O caminho da água', para: '/altar?elemental=agua' }, { rotulo: 'A bruxaria lunar', para: '/altar?bruxaria=bruxaria-lunar' }, { rotulo: 'O que o sono conta', para: '/altar?ponte=sonhos' }] },

  { id: 'terra', nome: 'Terra', verbo: 'Fazer e firmar', cena: 'elemental/cenas/terra', abertura: 'O que se toca e sustenta: o chão, a planta, a pedra e o próprio corpo.', usa: 'Erva, pedra, sal, vaso, fio', faz: 'Plantar, andar, atar, guardar',
    praticas: [
      { pratica: 'aterramento', cena: 'natural/cenas/descalco', uma: 'Pés ou mãos na terra' },
      { nome: 'Plantar e cuidar', para: '/altar?elemental=plantio', cena: 'elemental/cenas/plantio', uma: 'Semear um pedido e regar todo dia', toca: 'O vaso de verdade mora no Jardim.' },
      { pratica: 'sache', cena: 'elemental/cenas/ervas', uma: 'Ervas guardadas, com uma intenção' },
      { pratica: 'cristais', cena: 'elemental/cenas/pedras', uma: 'Uma pedra na mão, como foco' },
      { pratica: 'caminhada', cena: 'budismo/cenas/caminhar', uma: 'Andar com uma intenção' },
      { pratica: 'nos', cena: 'popular/cenas/fita', uma: 'Atar ou desatar num fio' },
      { pratica: 'qigong', cena: 'elemental/cenas/mover-terra', uma: 'Movimento lento, com os pés firmes', toca: 'O fôlego dele é Ar.' },
      { pratica: 'antepassados', cena: 'popular/cenas/ex-voto', uma: 'A raiz: uma foto, uma lembrança' },
      { pratica: 'quadro', cena: 'jung/cenas/livro-vermelho', uma: 'Dar corpo ao que se quer, com imagens' },
      { nome: 'Sal de ervas', para: '/altar?alquimia=casa-sal', cena: 'alquimia/cenas/casa-sal', uma: 'Secar, moer e guardar o cheiro' },
    ],
    sopro: ['andando', 'raizes'],
    rituais: ['a-raiz-e-a-copa', 'tres-nos', 'fazer-um-talisma', 'pergunta-a-terra', 'fechar-o-portao', 'pao-e-agua', 'antepassados', 'abrir-a-casa', 'uma-gaveta', 'fazer-e-soltar', 'sete-portoes'],
    feiticos: ['pote-da-casa', 'no-de-protecao', 'pedra-no-bolso', 'moeda-semeada', 'folha-do-pedido', 'saquinho-do-sono', 'sal-na-porta', 'chave-nova'],
    adivinhar: [
      { nome: 'Geomancia', para: '/altar?geomancia=', cena: 'elemental/cenas/geomancia', uma: 'Pontos na terra ou no papel, e dezesseis figuras' },
      { nome: 'A forquilha', para: '/altar?videncia=forquilha', cena: 'videncia/cenas/forquilha', uma: 'O galho que apontaria a água' },
    ],
    lerMais: [{ rotulo: 'O caminho da terra', para: '/altar?elemental=terra' }, { rotulo: 'A bruxaria verde', para: '/altar?bruxaria=bruxaria-verde' }, { rotulo: 'As ervas, com os cuidados', para: '/altar?compendio=ervas' }] },

  { id: 'centro', nome: 'O centro', verbo: 'Juntar os quatro', cena: 'elemental/cenas/eter', abertura: 'O que usa um pouco de cada um, ou nenhum. Os antigos chamavam esse meio de éter.', usa: 'Um altar com os quatro', faz: 'Silenciar, abrir o espaço, celebrar',
    praticas: [
      { pratica: 'meditacao', cena: 'budismo/cenas/sentar', uma: 'Sentar em silêncio', toca: 'Com foco, ela muda de lugar: som no Ar, chama no Fogo, sentimento na Água, corpo na Terra.' },
      { pratica: 'circulo', cena: 'protecao/cenas/circulo', uma: 'Abrir, proteger ou limpar um lugar' },
      { pratica: 'oferenda', cena: 'wicca/cenas/altar', uma: 'Flor, água, luz ou alimento' },
      { pratica: 'festa-do-ano', cena: 'celta/cenas/beltane', uma: 'A estação, uma data santa ou a Lua' },
      { pratica: 'mudra', cena: 'yoga/cenas/postura', uma: 'Um gesto das mãos', toca: 'Em algumas escolas da Índia, cada dedo é um elemento.' },
      { pratica: 'energia-maos', cena: 'kundalini/cenas/chinesa', uma: 'Notar o que se sente entre as palmas' },
    ],
    sopro: ['silencio', 'elemento'],
    rituais: ['quatro-elementos', 'o-que-falta-hoje', 'espelho-dos-quatro', 'circulo-da-wicca', 'festa-da-estacao', 'dia-do-planeta', 'ciclo-das-fases', 'yin-e-yang-do-dia', 'descer-a-arvore', 'sete-corpos', 'cinco-riachos', 'circulo-do-dia', 'sentar-e-esquecer'],
    feiticos: [],
    adivinhar: [
      { nome: 'As cartas do tarô', para: '/altar?videncia=taro-era-jogo', cena: 'videncia/cenas/taro-era-jogo', uma: 'Quatro naipes, um para cada elemento' },
      { nome: 'I Ching', para: '/altar?iching=', cena: 'capas/iching', uma: 'Seis linhas, e o céu com a terra' },
    ],
    lerMais: [{ rotulo: 'O quinto elemento', para: '/altar?elemental=quinto' }, { rotulo: 'Os quatro elementos, por várias portas', para: '/altar?ponte=elementos' }, { rotulo: 'A força que se junta', para: '/altar?wicca=forca' }] },
];
export const elementoDoAltar = (id: string | null | undefined) => ELEMENTOS_DO_ALTAR.find(item => item.id === id);

/** O que se recebe ou se vive com outras pessoas: o elemento depende de quem conduz. */
export const SEM_ELEMENTO: readonly string[] = ['passe', 'celebracao', 'transe'];

export const COMO_SEPARAMOS = {
  titulo: 'Como separamos',
  regras: [
    { nome: 'Primeiro, o que se usa', texto: 'Vela é Fogo. Banho é Água. Incenso é Ar. Erva e pedra são Terra.' },
    { nome: 'Sem nada na mão, o que se faz', texto: 'Dizer e respirar é Ar. Querer e mudar é Fogo. Sentir e imaginar é Água. Tocar, andar e guardar é Terra.' },
    { nome: 'Quando os livros discordam', texto: 'A prática fica num lugar só, e o cartão avisa qual outro elemento ela toca.' },
  ],
  base: 'Um jeito de adivinhar para cada elemento é ideia antiga: Tomás de Aquino e Agrippa já falavam em ler a terra, a água, o ar e o fogo. Dar um elemento a cada prática é costume da bruxaria de hoje, e a divisão exata é do app.',
  pontos: 'É só um jeito de achar. Os pontos de cada prática continuam os mesmos.',
  fontes: [
    { nome: 'Agrippa, Três livros de filosofia oculta, I, 57', url: 'https://sacred-texts.com/eso/pnm/pnm66.htm' },
    { nome: 'Tomás de Aquino, Suma Teológica, II-II, 95, 3', url: 'https://ccel.org/ccel/aquinas/summa.SS_Q95_A3.html' },
    { nome: 'Starhawk, The Spiral Dance', url: 'https://theanarchistlibrary.org/library/starhawk-the-spiral-dance' },
    { nome: 'Os quatro elementos na bruxaria (Pagan Grimoire)', url: 'https://www.pagangrimoire.com/the-four-elements-of-witchcraft/' },
  ],
} as const;
