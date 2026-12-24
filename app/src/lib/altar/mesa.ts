/** O altar para ver (ADR-031, seção 4): o que fica sobre a mesa e onde. Só mostra o que já existe; nada aqui paga nem mede força. Puro. */
import type { ElementId } from '@/types';
import { consagradosDe } from './consagrados';
import { desenhoDoMaterial, materiaisDe, nomeDoMaterial } from './materiais';
import { feitosNoDia, type Consagrado, type ItemDoAltar, type LugarNaMesa, type RegistroDoAltar, type TipoDeObjeto } from './tipos';

export const ELEMENTOS_DA_MESA: readonly { id: ElementId; peca: string; nome: string }[] = [
  { id: 'terra', peca: 'terra', nome: 'Vaso de terra' }, { id: 'agua', peca: 'calice', nome: 'Cálice de água' }, { id: 'fogo', peca: 'vela', nome: 'Vela' }, { id: 'ar', peca: 'incenso', nome: 'Incenso' },
];
/** O desenho de cada tipo, em `public/altar`. A tatuagem não vai à mesa: ela mora no corpo. */
const PECA_DO_TIPO: Readonly<Record<Exclude<TipoDeObjeto, 'tatuagem' | 'cristal'>, string>> = {
  colar: 'colar', anel: 'anel', pulseira: 'pulseira', medalha: 'medalha', escapulario: 'escapulario', terco: 'terco', patua: 'patua', talisma: 'talisma', omamori: 'omamori', figa: 'figa',
  vela: 'vela-votiva', imagem: 'imagem', instrumento: 'instrumento', baralho: 'baralho', outro: 'outro',
};
/** As pedras com desenho no Compêndio, pelo nome do arquivo: a lista fica aqui para não trazer os textos do Compêndio à aba Hoje. */
export const PEDRAS_COM_DESENHO = 'agata ambar ametista azeviche berilo cinabrio citrino coral cornalina cristal-de-rocha diamante esmeralda galena granada heliotropio-pedra-de-sangue hematita jade jaspe lapis-lazuli magnetita-pedra-ima malaquita obsidiana olho-de-gato olho-de-tigre onix opala pedra-da-lua perola pirita quartzo-rosa realgar-e-orpimento rubi safira sal-halita selenita serpentina shungita topazio turmalina-negra turquesa'.split(' ');
const palavras = (texto: string) => ` ${texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim()} `;

/** "Minha ametista" aparece como ametista; um cristal sem nome conhecido, como cristal de rocha. */
export function desenhoNaMesa(objeto: Pick<Consagrado, 'tipo' | 'nome'>): string | null {
  if (objeto.tipo === 'tatuagem') return null;
  if (objeto.tipo !== 'cristal') return `/altar/${PECA_DO_TIPO[objeto.tipo]}.webp`;
  const nome = palavras(objeto.nome), pedra = PEDRAS_COM_DESENHO.filter(id => nome.includes(` ${id.replaceAll('-', ' ')} `)).sort((a, b) => b.length - a.length)[0];
  return `/compendio/pedras/${pedra ?? 'cristal-de-rocha'}.webp`;
}

/** Mais do que isto, a mesa vira um monte. Os outros seguem na aba Objetos. */
export const CABEM_NA_MESA = 9;
/** Os lugares de quem ainda não foi arrumado, da frente para o fundo. x e y vão de 0 a 100; y cresce para a frente. */
const LUGARES: readonly LugarNaMesa[] = [[50, 78], [24, 82], [76, 82], [37, 40], [63, 40], [9, 58], [91, 58], [37, 96], [63, 96]].map(([x, y]) => ({ x, y }));
const naBorda = (valor: number) => Math.min(100, Math.max(0, Math.round(valor)));
export const lugarValido = ({ x, y }: LugarNaMesa): LugarNaMesa => { if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('Lugar inválido.'); return { x: naBorda(x), y: naBorda(y) }; };

export interface NaMesa { id: string; nome: string; tipo: TipoDeObjeto | 'material'; desenho: string; lugar: LugarNaMesa; /** Só o consagrado tem ficha. */ objeto?: Consagrado }
/** Quem foi arrumado fica onde a pessoa pôs; os outros, no lugar da sua vez, que não muda quando se move um vizinho. */
export const osDaMesa = (itens: readonly ItemDoAltar[]): NaMesa[] => {
  const materiais = materiaisDe(itens).flatMap((item): NaMesa[] => item.lugar ? [{ id: item.id, nome: nomeDoMaterial(item.material), tipo: 'material', desenho: desenhoDoMaterial(item.material), lugar: item.lugar }] : []).slice(0, CABEM_NA_MESA);
  const objetos = consagradosDe(itens).flatMap(objeto => { const desenho = objeto.guardado ? null : desenhoNaMesa(objeto); return desenho ? { objeto, desenho } : []; })
    .slice(0, CABEM_NA_MESA - materiais.length).map(({ objeto, desenho }, vez): NaMesa => ({ id: objeto.id, nome: objeto.nome, tipo: objeto.tipo, objeto, desenho, lugar: objeto.lugar ?? LUGARES[vez] }));
  return [...objetos, ...materiais];
};
/** Onde um material novo entra: o primeiro lugar sem ninguém. Mesa cheia, nenhum. */
export function lugarLivre(itens: readonly ItemDoAltar[]): LugarNaMesa | undefined {
  const naMesa = osDaMesa(itens);
  return naMesa.length >= CABEM_NA_MESA ? undefined : LUGARES.find(({ x, y }) => !naMesa.some(item => Math.abs(item.lugar.x - x) < 8 && Math.abs(item.lugar.y - y) < 12)) ?? LUGARES[0];
}

/** Os elementos praticados no dia. Com os quatro, o centro se acende (seção 9); não há contagem nem cobrança. */
export const acesosNoDia = (registros: readonly RegistroDoAltar[], dia: string): ReadonlySet<ElementId> => new Set(feitosNoDia(registros, dia).flatMap(feito => feito.elementos));
