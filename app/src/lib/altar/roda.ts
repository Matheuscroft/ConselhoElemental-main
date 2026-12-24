/**
 * A Roda do Ano (ADR-031, seção 13): os oito sabás e os esbás da Lua. É de quem quiser, com qualquer caminho ou nenhum, e só aparece
 * para quem escolheu observar. Os sabás do Sol caem no dia do solstício ou equinócio (`viradasDoAno`, a conta do app); os outros quatro,
 * no dia 1º da tradição gaélica. No Sul a roda gira seis meses, com as estações de lá; a pessoa pode preferir a do Norte. Puro.
 */
import { SearchMoonPhase } from 'astronomy-engine';
import { chaveDoDia, dataDaChave, diasEntre, somarDias } from '@/lib/metas-do-ceu/periodos';
import { viradasDoAno, type Hemisphere } from '@/lib/temporal/viradas-do-sol';
import type { Observancia, Roda, RegistroDoAltar } from './tipos';

/** `signo`: a virada do Sol no Norte (0 é Áries). `mes`: o dia 1º desse mês, no Norte. */
export interface Saba { id: string; nome: string; quando: string; sentido: string; signo?: number; mes?: number }
export const SABAS: readonly Saba[] = [
  { id: 'samhain', nome: 'Samhain', quando: 'Entre o outono e o inverno', sentido: 'A memória de quem partiu.', mes: 11 },
  { id: 'yule', nome: 'Yule', quando: 'Solstício de inverno', sentido: 'A noite mais longa: a luz começa a voltar.', signo: 9 },
  { id: 'imbolc', nome: 'Imbolc', quando: 'Entre o inverno e a primavera', sentido: 'Os primeiros sinais da primavera.', mes: 2 },
  { id: 'ostara', nome: 'Ostara', quando: 'Equinócio de primavera', sentido: 'Dia e noite iguais, com a luz crescendo.', signo: 0 },
  { id: 'beltane', nome: 'Beltane', quando: 'Entre a primavera e o verão', sentido: 'A vida em flor.', mes: 5 },
  { id: 'litha', nome: 'Litha', quando: 'Solstício de verão', sentido: 'O dia mais longo do ano.', signo: 3 },
  { id: 'lughnasadh', nome: 'Lughnasadh', quando: 'Entre o verão e o outono', sentido: 'A festa da colheita.', mes: 8 },
  { id: 'mabon', nome: 'Mabon', quando: 'Equinócio de outono', sentido: 'Dia e noite iguais, com a noite crescendo.', signo: 6 },
];
export const OBSERVANCIAS: readonly { id: Observancia; nome: string }[] = [{ id: 'sabas', nome: 'Os oito sabás' }, { id: 'cheia', nome: 'Esbá de Lua cheia' }, { id: 'nova', nome: 'Esbá de Lua nova' }];

/** Muita gente celebra na véspera ou no fim de semana: dá para anotar três dias antes ou depois. */
export const FOLGA = 3;

export interface Festa { /** Igual em todos os aparelhos: "samhain:2027", "cheia:2027-01-22". */ chave: string; nome: string; detalhe: string; dia: string }

/** O dia do sabá num ano civil. */
export function diaDoSaba(saba: Saba, ano: number, hemisferio: Hemisphere): string {
  const giro = hemisferio === 'south' ? 6 : 0;
  if (saba.mes) return `${ano}-${String((saba.mes - 1 + giro) % 12 + 1).padStart(2, '0')}-01`;
  const signo = (saba.signo! + giro) % 12;
  return chaveDoDia(viradasDoAno(ano).find(virada => virada.signo === signo)!.quando);
}

/** O próximo dia do sabá, contando hoje. */
export function proximoDia(saba: Saba, hoje: string, hemisferio: Hemisphere): string {
  const ano = Number(hoje.slice(0, 4)), dia = diaDoSaba(saba, ano, hemisferio);
  return dia >= hoje ? dia : diaDoSaba(saba, ano + 1, hemisferio);
}
const emOrdem = (desde: string, hemisferio: Hemisphere) => SABAS.map(saba => ({ saba, dia: proximoDia(saba, desde, hemisferio) })).sort((a, b) => a.dia.localeCompare(b.dia));
/** O sabá para abrir: o que ainda está nos dias de folga, ou o próximo. */
export const sabaDaVez = (hoje: string, hemisferio: Hemisphere) => emOrdem(somarDias(hoje, -FOLGA), hemisferio)[0].saba;
/** O ângulo do sabá no desenho, em graus, no sentido do relógio, com Yule no alto. */
export const anguloDoSaba = (id: string) => (SABAS.findIndex(saba => saba.id === id) + 7) % 8 * 45;
/** Onde hoje está no desenho: entre um sabá e o seguinte, na proporção dos dias. */
export function lugarDeHoje(hoje: string, hemisferio: Hemisphere): number {
  const { saba: proximo, dia: chega } = emOrdem(hoje, hemisferio)[0], antes = SABAS[(SABAS.indexOf(proximo) + 7) % 8];
  const ano = Number(chega.slice(0, 4)), noAno = diaDoSaba(antes, ano, hemisferio), passou = noAno < chega ? noAno : diaDoSaba(antes, ano - 1, hemisferio);
  return (anguloDoSaba(antes.id) + 45 * diasEntre(passou, hoje) / diasEntre(passou, chega)) % 360;
}
/** As próximas Luas novas e cheias, observe a pessoa ou não. */
export const proximasLuas = (hoje: string, dias = 65): Festa[] => [...luas('nova', hoje, somarDias(hoje, dias)), ...luas('cheia', hoje, somarDias(hoje, dias))].sort((a, b) => a.dia.localeCompare(b.dia));

function luas(fase: 'cheia' | 'nova', de: string, ate: string): Festa[] {
  const achadas: Festa[] = [];
  let cursor = new Date(dataDaChave(de).getTime() - 86_400_000);
  for (;;) {
    const lua = SearchMoonPhase(fase === 'cheia' ? 180 : 0, cursor, 40);
    if (!lua) break;
    const dia = chaveDoDia(lua.date);
    if (dia > ate) break;
    // O instante é o mesmo no mundo todo: a chave sai dele em UTC, e não do fuso do aparelho.
    if (dia >= de) achadas.push({ chave: `${fase}:${lua.date.toISOString().slice(0, 10)}`, nome: `Esbá de Lua ${fase}`, detalhe: '', dia });
    cursor = new Date(lua.date.getTime() + 86_400_000);
  }
  return achadas;
}

/** As festas que a pessoa observa, de `de` até `ate`, em ordem. */
export function festasEntre(roda: Pick<Roda, 'observa' | 'hemisferio'>, de: string, ate: string): Festa[] {
  const anos = Array.from({ length: Number(ate.slice(0, 4)) - Number(de.slice(0, 4)) + 1 }, (_, i) => Number(de.slice(0, 4)) + i);
  const sabas = roda.observa.includes('sabas') ? anos.flatMap(ano => SABAS.map((saba): Festa => ({ chave: `${saba.id}:${ano}`, nome: saba.nome, detalhe: saba.quando, dia: diaDoSaba(saba, ano, roda.hemisferio) }))).filter(({ dia }) => dia >= de && dia <= ate) : [];
  return [...sabas, ...(['cheia', 'nova'] as const).flatMap(fase => roda.observa.includes(fase) ? luas(fase, de, ate) : [])].sort((a, b) => a.dia.localeCompare(b.dia));
}

export const podeAnotar = (festa: Festa, hoje: string) => Math.abs(diasEntre(hoje, festa.dia)) <= FOLGA;
/** As próximas, com as que acabaram de passar e ainda podem ser anotadas. */
export const proximasFestas = (roda: Pick<Roda, 'observa' | 'hemisferio'>, hoje: string, quantas = 4) => festasEntre(roda, somarDias(hoje, -FOLGA), somarDias(hoje, 120)).slice(0, quantas);
export const festaAnotada = (registros: readonly RegistroDoAltar[], chave: string) => registros.some(item => item.kind === 'feito' && item.festa === chave);
/** "Hoje", "Amanhã", "em 12 dias", "ontem", "há 2 dias". */
export function distancia(hoje: string, dia: string): string {
  const dias = diasEntre(hoje, dia);
  return dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : dias === -1 ? 'ontem' : dias > 0 ? `em ${dias} dias` : `há ${-dias} dias`;
}
