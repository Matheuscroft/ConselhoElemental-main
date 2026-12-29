/**
 * A cerimônia de consagração (ADR-031, seção 4): os jeitos de consagrar, os passos de cada um e onde o objeto aparece no mago. Os passos
 * são textos do app, sem falar por nenhuma tradição. Paga como um ritual, uma vez por dia, seja qual for o objeto. Puro.
 */
import { desenhoNaMesa } from './mesa';
import { LIMITES, type Consagrado, type Passo, type Ritual, type TipoDeObjeto, type TipoDePasso } from './tipos';

export type Jeito = 'elementos' | 'bencao' | 'meu' | 'recebido' | 'simples';
export const JEITOS: readonly { id: Jeito; nome: string; oQue: string }[] = [
  { id: 'elementos', nome: 'Com os quatro elementos', oQue: 'Terra, água, ar e fogo passam por ele, um de cada vez.' },
  { id: 'bencao', nome: 'Com uma bênção', oQue: 'Uma oração sua, com água benta se for da sua fé.' },
  { id: 'meu', nome: 'Com um ritual meu', oQue: 'Um que você já escreveu.' },
  { id: 'recebido', nome: 'Já foi consagrado', oQue: 'Por um padre, uma mãe de santo, alguém da família. Você só conta quem foi.' },
  { id: 'simples', nome: 'Só cadastrar', oQue: 'Sem cerimônia. Dá para fazer depois.' },
];
/** Tatuagem não encosta em sal nem em vela. Sem ritual escrito, não há o que escolher. */
export const jeitosPara = (tipo: TipoDeObjeto, temRitual: boolean) => JEITOS.filter(jeito => (jeito.id !== 'elementos' || tipo !== 'tatuagem') && (jeito.id !== 'meu' || temRitual));

const p = (tipo: TipoDePasso, texto: string, extra: Partial<Passo> = {}): Omit<Passo, 'id'> => ({ tipo, texto, ...extra });
export type ParaConsagrar = Pick<Consagrado, 'nome' | 'tipo'> & Partial<Pick<Consagrado, 'paraQue' | 'frase'>>;
const entrega = ({ frase, paraQue }: ParaConsagrar, abertura: string) => p('palavra', frase ? `${abertura}, diga: “${frase}”` : paraQue ? `${abertura}, diga para que ele serve: ${paraQue}.` : `${abertura}, diga para que ele serve.`);

const PASSOS: Readonly<Record<'elementos' | 'bencao' | 'renovar', (objeto: ParaConsagrar) => Omit<Passo, 'id'>[]>> = {
  elementos: objeto => [
    p('gesto', `Pegue “${objeto.nome}”. Sinta o peso, a forma e a temperatura.`),
    p('gesto', 'Encoste no sal, na terra ou numa pedra. Deixe ali o que não é mais dele.', { elemento: 'terra' }),
    p('gesto', 'Passe um dedo molhado, ou só aproxime da água.', { elemento: 'agua' }),
    p('gesto', 'Passe na fumaça do incenso, ou sopre de leve.', { elemento: 'ar' }),
    p('visualizacao', 'Aproxime da luz da vela, sem encostar na chama. Veja a luz nele.', { elemento: 'fogo' }),
    entrega(objeto, 'Com ele nas mãos'),
    p('silencio', 'Segure perto do peito e respire devagar.', { minutos: 1 }),
  ],
  bencao: objeto => [
    p('gesto', objeto.tipo === 'tatuagem' ? 'Ponha a mão sobre ela.' : `Ponha “${objeto.nome}” à sua frente, ou entre as mãos.`),
    p('palavra', 'Reze, ou peça a bênção do seu jeito.'),
    p('gesto', 'Se for da sua fé, use água benta e faça o sinal dela. Se não, um toque basta.'),
    entrega(objeto, 'Em voz baixa'),
    p('silencio', 'Agradeça em silêncio.', { minutos: 1 }),
  ],
  renovar: objeto => [
    p('gesto', objeto.tipo === 'tatuagem' ? 'Ponha a mão sobre ela. Lembre de um dia que ela marcou.' : `Pegue “${objeto.nome}”. Lembre de um dia em que esteve com você.`),
    entrega(objeto, 'De novo'),
    p('silencio', 'Respire devagar, com a mão perto do peito.', { minutos: 1 }),
  ],
};
const MATERIAIS = { elementos: ['sal', 'agua', 'incenso', 'vela'], bencao: undefined, renovar: undefined } as const;
/** Um id só para todas: consagrar três objetos no mesmo dia é a mesma prática, paga uma vez e soma os minutos. */
export const ID_DA_CERIMONIA = 'cerimonia:consagracao';
export const ehCerimonia = (ritual: Pick<Ritual, 'id'>) => ritual.id === ID_DA_CERIMONIA;
/** No formato que a tela cheia do ritual abre. */
export function cerimoniaDe(jeito: 'elementos' | 'bencao' | 'renovar', objeto: ParaConsagrar, /** Como se diz no caminho do objeto. */ verbo = 'Consagrar'): Ritual {
  const materiais = MATERIAIS[jeito];
  return { id: ID_DA_CERIMONIA, kind: 'ritual', nome: `${jeito === 'renovar' ? 'Renovar' : verbo}: ${objeto.nome}`.slice(0, LIMITES.nome), intencao: objeto.paraQue, passos: PASSOS[jeito](objeto).map((passo, i) => ({ ...passo, id: `${jeito}-${i}` })), materiais: materiais && [...materiais], cadastro: '' };
}
export const CUIDADO = 'Vela e incenso longe de tecido, criança e bicho. Sal e água estragam alguns metais, couros e pedras: na dúvida, só aproxime.';

/** Quanto o objeto já acendeu, de 0 a 1: apagado na entrada, inteiro no fecho. */
export const luzDoObjeto = (passo: number, total: number) => Math.min(1, Math.max(0, passo / total));

// ---------- no mago ----------
export type Lugar = 'peito' | 'punho' | 'mao' | 'cintura' | 'lado';
const LUGAR: Readonly<Record<Exclude<TipoDeObjeto, 'tatuagem'>, Lugar>> = {
  colar: 'peito', escapulario: 'peito', medalha: 'peito', terco: 'peito', figa: 'peito', pulseira: 'punho', anel: 'mao', patua: 'cintura', talisma: 'cintura', omamori: 'cintura',
  cristal: 'lado', vela: 'lado', imagem: 'lado', instrumento: 'lado', baralho: 'lado', outro: 'lado',
};
/** Centro x, y e lado do quadrado, na imagem de 864×1152 do mago. */
type Ponto = readonly [number, number, number];
const PONTOS: Readonly<Record<'feminino' | 'masculino', Readonly<Record<Lugar, readonly Ponto[]>>>> = {
  feminino: { peito: [[432, 356, 108], [432, 442, 70]], punho: [[236, 582, 50], [628, 582, 50]], mao: [[222, 640, 34], [640, 640, 34]], cintura: [[384, 560, 74], [500, 574, 74]], lado: [[176, 330, 124], [688, 330, 124], [148, 476, 116], [716, 476, 116]] },
  masculino: { peito: [[432, 350, 116], [432, 446, 70]], punho: [[258, 604, 50], [604, 604, 50]], mao: [[268, 662, 34], [600, 662, 34]], cintura: [[380, 588, 74], [484, 600, 74]], lado: [[164, 330, 124], [700, 330, 124], [142, 476, 116], [722, 476, 116]] },
};
/** Na foto da maga em 3D os braços caem mais perto do corpo. */
const NA_FOTO: Partial<Record<Lugar, readonly Ponto[]>> = { punho: [[276, 594, 46], [586, 594, 46]], mao: [[284, 634, 30], [578, 634, 30]] };
export interface NoMago { id: string; desenho: string; lugar: Lugar; x: number; y: number; lado: number }
/** O que está com a pessoa hoje, no corpo do mago. Lugar cheio, o objeto fica de fora do desenho e segue na lista. */
export function objetosNoMago(comigo: readonly Pick<Consagrado, 'id' | 'nome' | 'tipo'>[], forma: 'feminino' | 'masculino', foto = false): NoMago[] {
  const usados = new Map<Lugar, number>();
  return comigo.flatMap(objeto => {
    const desenho = desenhoNaMesa(objeto), lugar = objeto.tipo === 'tatuagem' ? null : LUGAR[objeto.tipo];
    if (!desenho || !lugar) return [];
    const vez = usados.get(lugar) ?? 0, ponto = ((foto && forma === 'feminino' && NA_FOTO[lugar]) || PONTOS[forma][lugar])[vez];
    if (!ponto) return [];
    usados.set(lugar, vez + 1);
    return [{ id: objeto.id, desenho, lugar, x: ponto[0], y: ponto[1], lado: ponto[2] }];
  });
}
