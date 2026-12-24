import type { ElementId } from '@/types';
import type { Hemisphere } from '@/lib/temporal/viradas-do-sol';
import { chaveDoDia, diasEntre, nomeDaEstacao, periodoEm, periodoSeguinte, type Periodo } from '@/lib/metas-do-ceu/periodos';
import { instanteDoSol, longitudeDa } from '@/lib/temporal/ciclo-do-ano';
import { alturaNoCeu } from '@/lib/temporal/horizonte';
import type { SanctuaryCity } from '@/lib/temporal/sanctuary-city';

/** Na ordem do ano, como em `estacaoEm`: a primavera é 0. Cada estação tem o elemento do app e a cena dela. */
export const ESTACOES: readonly { nome: string; elemento: ElementId; imagem: string }[] = [
  { nome: 'Primavera', elemento: 'ar', imagem: '/estacoes/primavera.webp' }, { nome: 'Verão', elemento: 'fogo', imagem: '/estacoes/verao.webp' },
  { nome: 'Outono', elemento: 'terra', imagem: '/estacoes/outono.webp' }, { nome: 'Inverno', elemento: 'agua', imagem: '/estacoes/inverno.webp' },
];
export const estacaoPeloNome = (nome: string) => ESTACOES.find(item => item.nome === nome) ?? ESTACOES[0];
export interface EstacaoNoAno { readonly indice: number; readonly nome: string; readonly elemento: ElementId; readonly periodo: Periodo }
const comNome = (periodo: Periodo, hemisferio: Hemisphere): EstacaoNoAno => {
  const nome = nomeDaEstacao(periodo.inicio, hemisferio), indice = Math.max(0, ESTACOES.findIndex(item => item.nome === nome));
  return { indice, nome, elemento: ESTACOES[indice].elemento, periodo };
};

/** A estação de um instante, com o dia dela e a que vem. O dia do solstício ou do equinócio já conta inteiro. */
export function estacaoNoDia(quando: number, hemisferio: Hemisphere) {
  const chave = chaveDoDia(new Date(quando)), agora = comNome(periodoEm('season', chave), hemisferio), { inicio, fim } = agora.periodo;
  return { ...agora, dia: diasEntre(inicio, chave) + 1, dias: diasEntre(inicio, fim) + 1, seguinte: comNome(periodoSeguinte(agora.periodo), hemisferio) };
}
/** As quatro estações a partir da que contém o instante. */
export function quatroEstacoes(quando: number, hemisferio: Hemisphere): readonly EstacaoNoAno[] {
  const lista = [periodoEm('season', chaveDoDia(new Date(quando)))]; while (lista.length < 4) lista.push(periodoSeguinte(lista[lista.length - 1]));
  return lista.map(periodo => comNome(periodo, hemisferio));
}
/** Um dia bem no coração da estação: é para lá que a ilha vai quando se escolhe uma delas. */
export const coracaoDa = ({ indice, periodo }: EstacaoNoAno, hemisferio: Hemisphere): number => instanteDoSol(periodo.quando.getTime() + 40 * 864e5, longitudeDa(indice + .42, hemisferio));

/** A luz de um instante na cidade do Santuário: quanto é dia, quanto é nascer ou pôr do Sol e se a Lua está no céu. */
export function luzDaHora(quando: number, cidade: SanctuaryCity) {
  const sol = alturaNoCeu('sol', quando, cidade), t = Math.min(1, Math.max(0, (sol + 9) / 14));
  return { dia: t * t * (3 - 2 * t), poente: Math.exp(-(((sol - 1) / 6) ** 2)), lua: alturaNoCeu('lua', quando, cidade) > -1 };
}
