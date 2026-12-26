/**
 * A casa viva (peça da Morada): que cômodo é cada lista e quanta luz ele tem hoje. A luz é só desenho: não paga, não tira e não
 * grava nada. Puro.
 */
import { diasEntre } from '../temporal/ultima-vez';
import { diasDoItem, ritmoEfetivo, situacaoDoItem } from './ritmo';
import { MODELOS_DE_LISTA, type Esforco, type ItemDaLista, type Lista, type RegistroDaMorada } from './tipos';

export type TipoDeComodo = 'banheiro' | 'cozinha' | 'quarto' | 'sala' | 'servico' | 'escritorio' | 'varanda' | 'outro';
export interface SugestaoDeItem { titulo: string; cadaDias?: number }
/** `itens` já entram marcados na lista nova; `extras` ficam como sugestão, com o ritmo que costumam ter. */
export interface Comodo { id: TipoDeComodo; nome: string; titulo: string; esforco: Esforco; itens: readonly SugestaoDeItem[]; extras: readonly SugestaoDeItem[] }

const doModelo = (id: string, comodo: TipoDeComodo, extras: readonly SugestaoDeItem[]): Comodo => {
  const modelo = MODELOS_DE_LISTA.find(item => item.id === id)!;
  return { id: comodo, nome: modelo.comodo, titulo: modelo.titulo, esforco: modelo.esforco, itens: modelo.itens.map(titulo => ({ titulo })), extras };
};
const VIDROS: SugestaoDeItem = { titulo: 'Limpar os vidros', cadaDias: 30 }, CORTINAS: SugestaoDeItem = { titulo: 'Lavar as cortinas', cadaDias: 90 };

export const COMODOS: readonly Comodo[] = [
  doModelo('banheiro', 'banheiro', [VIDROS, { titulo: 'Limpar o ralo', cadaDias: 15 }, { titulo: 'Limpar os armários', cadaDias: 60 }]),
  doModelo('cozinha', 'cozinha', [{ titulo: 'Limpar a geladeira por dentro', cadaDias: 30 }, { titulo: 'Limpar o forno', cadaDias: 30 }, { titulo: 'Organizar a despensa', cadaDias: 60 }]),
  doModelo('quarto', 'quarto', [{ titulo: 'Limpar embaixo da cama', cadaDias: 15 }, VIDROS, CORTINAS]),
  doModelo('sala', 'sala', [VIDROS, { titulo: 'Limpar atrás dos móveis', cadaDias: 60 }, CORTINAS]),
  doModelo('area-de-servico', 'servico', [{ titulo: 'Esvaziar o cesto de roupa' }, { titulo: 'Limpar o filtro da máquina', cadaDias: 30 }, { titulo: 'Organizar os produtos', cadaDias: 60 }]),
  { id: 'escritorio', nome: 'Escritório', titulo: 'Faxina do escritório', esforco: 2, itens: ['Tirar o pó', 'Organizar a mesa', 'Varrer ou aspirar', 'Passar pano no chão'].map(titulo => ({ titulo })),
    extras: [{ titulo: 'Limpar o teclado e a tela', cadaDias: 15 }, { titulo: 'Organizar os papéis', cadaDias: 30 }, VIDROS] },
  { id: 'varanda', nome: 'Varanda', titulo: 'Faxina da varanda', esforco: 2, itens: ['Varrer', 'Passar pano no chão', 'Limpar a mesa e as cadeiras'].map(titulo => ({ titulo })),
    extras: [VIDROS, { titulo: 'Lavar o piso', cadaDias: 30 }] },
  { id: 'outro', nome: 'Outro cômodo', titulo: '', esforco: 2, itens: ['Tirar o pó', 'Varrer', 'Passar pano no chão'].map(titulo => ({ titulo })), extras: [VIDROS, { titulo: 'Organizar os armários', cadaDias: 60 }] },
];
/** A dica de feng shui do cômodo, no Altar (ADR-031, seção 36). Um cômodo sem nome conhecido não tem dica. */
export const dicaDoComodo = (tipo: TipoDeComodo): string | undefined => tipo === 'outro' ? undefined : `/altar?fengshui=${tipo}`;
export const comodoPorTipo = (tipo: TipoDeComodo): Comodo => COMODOS.find(comodo => comodo.id === tipo)!;

const simples = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const PISTAS: readonly [RegExp, TipoDeComodo][] = [
  [/banheir|lavabo|\bwc\b/, 'banheiro'], [/cozinha|copa\b|despensa/, 'cozinha'], [/servico|lavanderia/, 'servico'], [/escritorio|estudo|home office|biblioteca/, 'escritorio'],
  [/varanda|sacada|quintal|jardim|terraco|garden/, 'varanda'], [/quarto|suite|dormitorio|closet/, 'quarto'], [/\bsalas?\b|jantar|\btv\b/, 'sala'],
];
/** O cômodo sai do que a pessoa escreveu (o campo Cômodo primeiro, depois o nome da lista): nada novo é gravado. */
export function tipoDoComodo(lista: Pick<Lista, 'titulo' | 'comodo'>): TipoDeComodo {
  for (const texto of [lista.comodo, lista.titulo]) {
    const achado = texto && PISTAS.find(([pista]) => pista.test(simples(texto)));
    if (achado) return achado[1];
  }
  return 'outro';
}

/** 1 no dia em que foi feito, 0,4 quando chega a hora de novo e 0 depois de dois ritmos. Nunca feito: 0. */
export function luzDoItem(dias: number | null, cadaDias: number): number {
  if (dias === null || !(cadaDias > 0)) return 0;
  const ritmos = Math.max(0, dias) / cadaDias;
  return ritmos <= 1 ? 1 - 0.6 * ritmos : Math.max(0, 0.4 * (2 - ritmos));
}

/** A luz do cômodo (0 a 1): a média dos itens. `agora` são os itens marcados na faxina em andamento, que já acendem. */
export function luzDoComodo(lista: Pick<Lista, 'id' | 'itens' | 'ritmo'>, registros: readonly RegistroDaMorada[], hoje: string, agora: readonly string[] = []): number {
  if (!lista.itens.length) return 0;
  const doItem = (item: ItemDaLista) => {
    if (agora.includes(item.id)) return 1;
    const ultimo = diasDoItem(registros, lista.id, item.id, hoje).at(-1);
    return luzDoItem(ultimo ? diasEntre(ultimo, hoje) : null, ritmoEfetivo(lista, item));
  };
  return lista.itens.reduce((soma, item) => soma + doItem(item), 0) / lista.itens.length;
}

/** Quantos itens da lista ainda estão dentro do ritmo. Item nunca feito não conta como em dia. */
export const itensEmDia = (lista: Lista, registros: readonly RegistroDaMorada[], hoje: string): number =>
  lista.itens.filter(item => { const { relogio, devido } = situacaoDoItem(lista, item, registros, hoje); return !devido && relogio.ultimo !== null; }).length;

/** Quanto durou a última faxina cronometrada desta lista; é a referência da vela, e não uma meta. Menos de 5 minutos não serve de medida. */
export function minutosDaUltima(listaId: string, registros: readonly RegistroDaMorada[]): number | undefined {
  let achada: { dia: string; minutos: number } | undefined;
  for (const item of registros) if (item.kind === 'faxina' && item.paiId === listaId && item.minutos >= 5 && (!achada || item.dia >= achada.dia)) achada = item;
  return achada?.minutos;
}
