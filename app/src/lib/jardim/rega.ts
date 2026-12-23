/**
 * A rega e os outros cuidados (ADR-029): quem precisa de quê hoje. Usa o relógio "da última vez" da Morada e do Espelho e acrescenta
 * o "ainda úmida", que adia a planta sem contar como rega. Convite, nunca cobrança. Puro; os dias são `AAAA-MM-DD`.
 */
import { diaPorExtenso, relogioDaUltimaVez, somarDias, type RelogioDaUltimaVez } from '../temporal/ultima-vez';
import {
  cuidadosDe, idDaRega, idDoFeito, plantasDe, soPagaNoPrazo,
  type CuidadoDaPlanta, type ItemDoJardim, type Planta, type RegistroDeFeito, type RegistroDeRega, type RegistroDoJardim, type RitmoDaRega,
} from './tipos';

/** Quantos dias a planta "ainda úmida" espera, se a pessoa não trocar. */
export const DIAS_DO_UMIDA = 2;

/** O intervalo que vale num dia: o dos meses frios, se a pessoa escolheu algum e o dia cai nele. */
export const intervaloDaRega = (rega: RitmoDaRega, dia: string): number =>
  rega.frio?.meses.includes(Number(dia.slice(5, 7))) ? rega.frio.cadaDias : rega.cadaDias;

const regasDe = (registros: readonly RegistroDoJardim[], plantaId: string): RegistroDeRega[] =>
  registros.filter((item): item is RegistroDeRega => item.kind === 'rega' && item.paiId === plantaId);

/** O relógio da rega. Sem nenhuma rega, vence no dia do cadastro: a primeira visita é um convite para olhar a terra. */
export function relogioDaRega(planta: Pick<Planta, 'id' | 'rega' | 'ultimaRega' | 'cadastro'>, registros: readonly RegistroDoJardim[], hoje: string): RelogioDaUltimaVez {
  const dias = regasDe(registros, planta.id).filter(item => item.resposta === 'regada').map(item => item.dia);
  return relogioDaUltimaVez(planta.ultimaRega ? [...dias, planta.ultimaRega] : dias, intervaloDaRega(planta.rega, hoje), hoje, planta.cadastro);
}

/** Até quando a planta descansa por estar úmida; `null` se já passou, se foi regada depois ou se nunca foi respondida assim. */
export function umidaAte(plantaId: string, registros: readonly RegistroDoJardim[], hoje: string): string | null {
  const ultima = regasDe(registros, plantaId).filter(item => item.dia <= hoje).sort((a, b) => a.dia < b.dia ? 1 : -1)[0];
  return ultima?.resposta === 'umida' && ultima.voltarEm && ultima.voltarEm > hoje ? ultima.voltarEm : null;
}

const venceu = (relogio: RelogioDaUltimaVez): boolean => relogio.emDias !== null && relogio.emDias <= 0;

export interface LinhaDaRega { planta: Planta; relogio: RelogioDaUltimaVez; /** A resposta de hoje, se já houve. */ resposta?: RegistroDeRega }
/** A rega do dia: quem falta olhar (a mais atrasada primeiro) e quem já teve resposta hoje. */
export function regaDoDia(itens: readonly ItemDoJardim[], registros: readonly RegistroDoJardim[], hoje: string): { faltam: LinhaDaRega[]; respondidas: LinhaDaRega[] } {
  const faltam: LinhaDaRega[] = [], respondidas: LinhaDaRega[] = [];
  for (const planta of plantasDe(itens)) {
    if (planta.guardada) continue;
    const relogio = relogioDaRega(planta, registros, hoje), resposta = registros.find((item): item is RegistroDeRega => item.kind === 'rega' && item.id === idDaRega(planta.id, hoje));
    if (resposta) respondidas.push({ planta, relogio, resposta });
    else if (venceu(relogio) && !umidaAte(planta.id, registros, hoje)) faltam.push({ planta, relogio });
  }
  const nome = (a: LinhaDaRega, b: LinhaDaRega) => a.planta.nome.localeCompare(b.planta.nome, 'pt-BR');
  return { faltam: faltam.sort((a, b) => (a.relogio.emDias as number) - (b.relogio.emDias as number) || nome(a, b)), respondidas: respondidas.sort(nome) };
}

/**
 * O registro de "Reguei". "Antes do prazo" olha só o ritmo, com o que houve antes daquele dia: uma planta que já tinha vencido e
 * descansava por estar úmida continua valendo.
 */
export function registrarRega(planta: Planta, registros: readonly RegistroDoJardim[], dia: string): RegistroDeRega {
  const relogio = relogioDaRega(planta, registros.filter(item => item.dia < dia), dia);
  return { id: idDaRega(planta.id, dia), kind: 'rega', paiId: planta.id, dia, resposta: 'regada', ...(venceu(relogio) ? {} : { antes: true }) };
}
/** O registro de "Ainda úmida": a planta volta daqui a `dias`. */
export function registrarUmida(planta: Planta, dia: string, dias = DIAS_DO_UMIDA): RegistroDeRega {
  const espera = Number.isInteger(dias) && dias > 0 ? dias : DIAS_DO_UMIDA;
  return { id: idDaRega(planta.id, dia), kind: 'rega', paiId: planta.id, dia, resposta: 'umida', voltarEm: somarDias(dia, espera) };
}

/** O ritmo que a pessoa de fato segue, só quando é diferente do que vale hoje. Oferecido, nunca aplicado sozinho. */
export function ritmoSugerido(planta: Planta, registros: readonly RegistroDoJardim[], hoje: string): number | null {
  const media = relogioDaRega(planta, registros, hoje).mediaReal;
  return media !== null && media > 0 && media !== intervaloDaRega(planta.rega, hoje) ? media : null;
}

/** O relógio de um cuidado. Sem nenhuma vez, a primeira é daqui a N dias: cadastrar "trocar de vaso" não é pedir para trocar hoje. */
export function relogioDoCuidado(cuidado: Pick<CuidadoDaPlanta, 'id' | 'cadaDias' | 'ultimaVez' | 'cadastro'>, registros: readonly RegistroDoJardim[], hoje: string): RelogioDaUltimaVez {
  const dias = registros.filter(item => item.kind === 'feito' && item.paiId === cuidado.id).map(item => item.dia);
  return relogioDaUltimaVez(cuidado.ultimaVez ? [...dias, cuidado.ultimaVez] : dias, cuidado.cadaDias, hoje, somarDias(cuidado.cadastro, cuidado.cadaDias));
}
/** O registro de um cuidado feito. Só a adubação antes do prazo deixa de somar; a primeira, sem nenhuma anterior, soma. */
export function registrarCuidado(cuidado: CuidadoDaPlanta, registros: readonly RegistroDoJardim[], dia: string, nota?: string): RegistroDeFeito {
  const relogio = relogioDoCuidado(cuidado, registros.filter(item => item.dia < dia), dia);
  const antes = soPagaNoPrazo(cuidado.tipo) && relogio.ultimo !== null && !venceu(relogio);
  return {
    id: idDoFeito(cuidado.id, dia), kind: 'feito', paiId: cuidado.id, plantaId: cuidado.paiId, dia, tipo: cuidado.tipo, titulo: cuidado.titulo, nivel: cuidado.nivel,
    ...(antes ? { antes: true } : {}), ...(nota?.trim() ? { nota: nota.trim() } : {}),
  };
}

export interface LinhaDoCuidado { cuidado: CuidadoDaPlanta; planta: Planta; relogio: RelogioDaUltimaVez }
/** Os cuidados das plantas presentes que vencem até `dias` dias a partir de hoje, o mais atrasado primeiro. Feito hoje já saiu. */
export function cuidadosPerto(itens: readonly ItemDoJardim[], registros: readonly RegistroDoJardim[], hoje: string, dias = 0): LinhaDoCuidado[] {
  const presentes = new Map(plantasDe(itens).filter(planta => !planta.guardada).map(planta => [planta.id, planta]));
  return cuidadosDe(itens).flatMap(cuidado => {
    const planta = presentes.get(cuidado.paiId);
    if (!planta || registros.some(item => item.id === idDoFeito(cuidado.id, hoje))) return [];
    const relogio = relogioDoCuidado(cuidado, registros, hoje);
    return relogio.emDias !== null && relogio.emDias <= dias ? [{ cuidado, planta, relogio }] : [];
  }).sort((a, b) => a.relogio.emDias! - b.relogio.emDias! || a.planta.nome.localeCompare(b.planta.nome, 'pt-BR'));
}

/** O primeiro dia em que alguma planta pede algo (pode já ter passado); `null` sem planta presente. "Ainda úmida" adia só a planta dela. */
export function proximoDoJardim(itens: readonly ItemDoJardim[], registros: readonly RegistroDoJardim[], hoje: string): string | null {
  const presentes = plantasDe(itens).filter(planta => !planta.guardada), ids = new Set(presentes.map(planta => planta.id));
  const dias = [
    ...presentes.map(planta => [relogioDaRega(planta, registros, hoje).proximo, umidaAte(planta.id, registros, hoje)].flatMap(dia => dia ?? []).sort().at(-1)),
    ...cuidadosDe(itens).filter(cuidado => ids.has(cuidado.paiId)).map(cuidado => relogioDoCuidado(cuidado, registros, hoje).proximo),
  ];
  return dias.flatMap(dia => dia ?? []).sort()[0] ?? null;
}

/** A frase curta da rega ou de um cuidado: "Regada há 5 dias · era dia 21". Diz o que houve e quando volta, sem cobrar. */
export function fraseDoRelogio(relogio: RelogioDaUltimaVez, hoje: string, feito: 'Regada' | 'Feito', umida?: string | null): string {
  if (umida) return `Ainda úmida · volta ${diaPorExtenso(umida, hoje)}`;
  const { ultimo, haDias, proximo, emDias } = relogio;
  if (!ultimo && (emDias ?? 0) <= 0) return feito === 'Regada' ? 'Ainda sem rega · olhe a terra' : 'Primeira vez quando puder';
  const volta = proximo ? emDias! > 0 ? diaPorExtenso(proximo, hoje) : emDias === 0 ? 'é hoje' : `era ${diaPorExtenso(proximo, hoje)}` : '';
  if (!ultimo) return `Primeira vez ${volta}`;
  return [`${feito} ${haDias === 0 ? 'hoje' : haDias === 1 ? 'ontem' : `há ${haDias} dias`}`, volta && emDias! > 0 ? `volta ${volta}` : volta].filter(Boolean).join(' · ');
}
