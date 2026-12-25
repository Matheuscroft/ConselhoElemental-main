/**
 * O I Ching (ADR-031, seção 28): as contas dos hexagramas, os parentes, as linhas que mudam, como perguntar, as chances de cada jeito de tirar
 * e a história. As fichas dos 64 estão em `iching-fichas.ts`, os nomes em `lib/oraculo/runas-e-hexagramas.ts` e os trigramas em `taoismo.ts`.
 * Não prevê, não promete e não dá pontos. Textos em rascunho. Puro.
 */
import { HEXAGRAMAS, hexagramaDe, type Hexagrama } from '@/lib/oraculo/runas-e-hexagramas';
import { FICHAS_DO_ICHING, type FichaDoHexagrama } from './iching-fichas';
import { TRIGRAMAS, type Trigrama } from './taoismo';

/** De baixo para cima; `true` é a linha inteira. */
export type Linhas = readonly boolean[];
/** As 64 combinações, pelo número do livro. */
const LINHAS: ReadonlyMap<number, Linhas> = new Map(Array.from({ length: 64 }, (_, bits) => { const linhas = Array.from({ length: 6 }, (_, i) => (bits >> i & 1) === 1); return [hexagramaDe(linhas).numero, linhas]; }));
export const linhasDe = (numero: number): Linhas => LINHAS.get(numero)!;
export const hexagramaPorNumero = (pedido: string | number): Hexagrama | undefined => HEXAGRAMAS.find(item => String(item.numero) === String(pedido).trim());
export const fichaDe = (numero: number): FichaDoHexagrama => FICHAS_DO_ICHING[numero - 1];

const trigrama = (linhas: Linhas): Trigrama => TRIGRAMAS.find(item => item.linhas === linhas.map(linha => linha ? '1' : '0').join(''))!;
export const trigramasDe = (numero: number): { cima: Trigrama; baixo: Trigrama } => { const linhas = linhasDe(numero); return { cima: trigrama(linhas.slice(3)), baixo: trigrama(linhas.slice(0, 3)) }; };

export type OrdemDosHexagramas = 'livro' | 'trigramas';
export const ORDENS_DOS_HEXAGRAMAS: readonly { id: OrdemDosHexagramas; nome: string; texto: string }[] = [
  { id: 'trigramas', nome: 'Por trigrama', texto: 'Cada fileira tem o mesmo trigrama embaixo, e cada coluna, o mesmo em cima.' },
  { id: 'livro', nome: 'Pelo livro', texto: 'Do 1 ao 64, em pares: quase sempre, o segundo é o primeiro de cabeça para baixo.' },
];
/** Os 64 na ordem do quadro, da esquerda para a direita e de cima para baixo. */
export const quadroDe = (ordem: OrdemDosHexagramas): readonly number[] => ordem === 'livro' ? HEXAGRAMAS.map(item => item.numero)
  : TRIGRAMAS.flatMap(baixo => TRIGRAMAS.map(cima => hexagramaDe([...baixo.linhas, ...cima.linhas].map(linha => linha === '1')).numero));

export interface Parente { id: 'contrario' | 'virado' | 'dentro'; nome: string; numero: number; texto: string; pergunta: string }
/** Três jeitos de olhar a mesma figura. Os nomes em português são nossos; as contas são as da tradição. */
export function parentesDe(numero: number): readonly Parente[] {
  const linhas = linhasDe(numero), virado = hexagramaDe([...linhas].reverse()).numero;
  return [
    { id: 'contrario', nome: 'O contrário', numero: hexagramaDe(linhas.map(linha => !linha)).numero, texto: 'Cada linha inteira vira partida, e cada partida vira inteira.', pergunta: 'O que esta situação não é?' },
    { id: 'virado', nome: 'De cabeça para baixo', numero: virado, texto: virado === numero ? 'Este fica igual quando vira. Só oito dos 64 são assim.' : 'O mesmo desenho, visto do outro lado da mesa.', pergunta: 'Como a outra pessoa vê isto?' },
    { id: 'dentro', nome: 'O de dentro', numero: hexagramaDe([...linhas.slice(1, 4), ...linhas.slice(2, 5)]).numero, texto: 'Sai das quatro linhas do meio. Só 16 dos 64 aparecem por dentro.', pergunta: 'O que está no fundo, sem aparecer?' },
  ];
}
/** Vira as linhas marcadas, de 0 a 5, contando de baixo. */
export const mudar = (numero: number, quais: readonly number[]): number => hexagramaDe(linhasDe(numero).map((linha, i) => quais.includes(i) ? !linha : linha)).numero;

/** De cada 16 linhas, quantas saem de cada tipo. A das varetas é a conta do método de Zhu Xi. */
export const TIPOS_DE_LINHA = [
  { valor: 7, id: 'yang-novo', nome: 'Inteira', texto: 'Yang novo: fica como está.', moedas: 6, varetas: 5 },
  { valor: 8, id: 'yin-novo', nome: 'Partida', texto: 'Yin novo: fica como está.', moedas: 6, varetas: 7 },
  { valor: 9, id: 'yang-velho', nome: 'Inteira que muda', texto: 'Yang velho: já encheu e vira partida.', moedas: 2, varetas: 3 },
  { valor: 6, id: 'yin-velho', nome: 'Partida que muda', texto: 'Yin velho: já esvaziou e vira inteira.', moedas: 2, varetas: 1 },
] as const;
export const JEITOS_DE_TIRAR = [
  { id: 'moedas', nome: 'Moedas', passos: ['Pense na pergunta e jogue três moedas juntas.', 'Cara vale 3 e coroa vale 2. Some: dá 6, 7, 8 ou 9.', 'Esse número é a linha de baixo. Repita até ter seis, subindo.'], texto: 'O jeito mais rápido, comum desde a época Tang. É o que o Oráculo usa.', conta: 'Inteira e partida mudam na mesma medida: 2 em cada 16.' },
  { id: 'varetas', nome: 'Varetas', passos: ['São 50 varetas de mil-folhas. Uma fica de fora.', 'As outras 49 se dividem em dois montes, contados de quatro em quatro. O que sobra sai.', 'Três rodadas dão uma linha. Seis linhas pedem dezoito rodadas.'], texto: 'O jeito mais antigo que se conhece para este livro. A forma de hoje foi reconstruída por Zhu Xi, no século XII.', conta: 'A inteira muda três vezes mais que a partida: 3 contra 1 em cada 16.' },
] as const;
export type JeitoDeTirar = typeof JEITOS_DE_TIRAR[number]['id'];

export const COMO_PERGUNTAR: { abertura: string; trocas: readonly { fechada: string; aberta: string; porque: string }[]; regras: readonly { nome: string; texto: string }[]; cuidado: string } = {
  abertura: 'O livro não responde sim ou não: ele mostra uma situação. Pergunte de um jeito que caiba uma imagem como resposta.',
  trocas: [
    { fechada: 'Vou passar na prova?', aberta: 'O que preciso ver no meu jeito de estudar?', porque: 'Tira do futuro e traz para o que você pode fazer.' },
    { fechada: 'Ela gosta de mim?', aberta: 'Como eu estou nesta relação?', porque: 'O que o outro sente, só ele pode contar.' },
    { fechada: 'Aceito ou não aceito o emprego?', aberta: 'O que pesa para mim nesta escolha?', porque: 'A decisão continua sendo sua.' },
    { fechada: 'Por que tudo dá errado?', aberta: 'Qual é o próximo passo nesta semana?', porque: 'Uma pergunta menor cabe na mão.' },
  ],
  regras: [
    { nome: 'Uma pergunta, uma vez', texto: 'No hexagrama 4, o próprio livro reclama de quem pergunta de novo: na primeira ele responde; na segunda e na terceira, é falta de respeito, e ele se cala.' },
    { nome: 'Escreva antes de tirar', texto: 'A pergunta escrita não muda para caber na resposta.' },
    { nome: 'Leia, e conte o que você viu', texto: 'A imagem é a mesma para todos. O que ela lembra em você é que ajuda.' },
  ],
  cuidado: 'Não use para decidir sobre saúde, remédio, dinheiro, justiça ou a vida de outra pessoa. Para isso, procure quem entende.',
};

export const TEXTOS_DO_ICHING = {
  abertura: 'O livro chinês das mutações. São 64 figuras de seis linhas, e cada uma mostra uma situação da vida e para onde ela pode ir.',
  quadro: 'Toque numa casa para abrir o hexagrama.',
  montar: 'Toque numa linha para trocar. A de baixo é a primeira.',
  mudam: 'Quem tira um hexagrama pode receber linhas "velhas". Elas já chegaram ao limite e viram o contrário. O segundo desenho mostra para onde a situação caminha.',
  marcar: 'Marque as linhas velhas e veja o hexagrama virar outro.',
  parentes: 'A mesma situação, vista por outros três lados.',
  historia: [
    { nome: 'Um manual da corte', texto: 'O núcleo do livro se chama Zhou Yi, as Mutações de Zhou. Nasceu na China antiga, para consultas com varetas. O estudioso Edward Shaughnessy põe a forma atual no fim do século IX a.C.; outros pensam em datas até o século IV a.C.' },
    { nome: 'Quem escreveu', texto: 'Ninguém sabe. A tradição fala do lendário Fuxi, do rei Wen, do duque de Zhou e de Confúcio. Hoje os historiadores não aceitam essa autoria.' },
    { nome: 'As Dez Asas', texto: 'Séculos depois vieram dez comentários, ligados ao nome de Confúcio sem prova. Eles deram ao manual uma leitura de filosofia. Em 136 a.C., o imperador Wu fez dele um clássico.' },
    { nome: 'As linhas que mudam', texto: 'São um costume antigo, mas talvez não o primeiro. Nas consultas mais velhas que se conhecem, contadas no Zuo Zhuan, não há prova de linha que se transforma.' },
    { nome: 'A ordem dos 64', texto: 'A ordem do livro é chamada de rei Wen e quase com certeza já está num manuscrito de cerca de 300 a.C. No século XI, Shao Yong fez outra, que lembra a contagem de zeros e uns.' },
    { nome: 'Leibniz e o computador', texto: 'Em 1703, Leibniz viu nos hexagramas os seus números binários. É um encontro bonito. Mas o livro antigo não fala em número binário, e o computador não nasceu dele.' },
    { nome: 'A chegada ao Ocidente', texto: 'A tradução alemã de Richard Wilhelm, dos anos 1920, correu o mundo, depois com um prefácio de Carl Jung. Nos anos 1960, virou companhia de músicos e escritores.' },
    { nome: 'Prevê o futuro?', texto: 'Não há prova disso. A figura sai por acaso. O que o livro faz bem é dar uma imagem para você pensar a situação por um lado que não tinha visto.' },
  ],
  deOnde: 'A imagem e o conselho de cada ficha resumem, com palavras nossas, um comentário antigo, conferido no texto chinês. A ideia, a vida real, as perguntas e os gestos são do app, em rascunho.',
  fontes: [
    { nome: 'Zhou Yi, o texto em chinês', url: 'https://zh.wikisource.org/wiki/周易' },
    { nome: 'I Ching', url: 'https://en.wikipedia.org/wiki/I_Ching' }, { nome: 'Os 64 hexagramas', url: 'https://en.wikipedia.org/wiki/List_of_hexagrams_of_the_I_Ching' },
    { nome: 'A consulta, com as chances de cada linha', url: 'https://en.wikipedia.org/wiki/I_Ching_divination' }, { nome: 'A ordem do rei Wen', url: 'https://en.wikipedia.org/wiki/King_Wen_sequence' },
    { nome: 'As Dez Asas', url: 'https://en.wikipedia.org/wiki/Ten_Wings' }, { nome: 'Os trigramas', url: 'https://en.wikipedia.org/wiki/Bagua' },
  ],
} as const;
