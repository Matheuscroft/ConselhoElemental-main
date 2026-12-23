/**
 * A rotina do dia (ADR-030). Aprovado por Matheus em 23/12/2026: um ciclo por dia, base 5, com todos os itens resolvidos e ao menos
 * um feito pela pessoa; "outra pessoa fez" resolve, mas sozinho não paga. O dia é calculado só dos itens e dos registros. Puro.
 */
import type { Bicho, ItemDaRotina, ItemDoBestiario, RegistroDaRotina, RegistroDoBestiario, TipoDaRotina } from './tipos';

const diaDaSemana = (dia: string) => new Date(`${dia}T12:00:00Z`).getUTCDay();

/** O item está em uso naquele dia, sem olhar o dia da semana. */
export const emUso = (item: ItemDaRotina, dia: string): boolean =>
  item.desde <= dia && (!item.ate || dia <= item.ate) && (!item.comeco || item.comeco <= dia) && (!item.fim || dia <= item.fim);
export const valeNoDia = (item: ItemDaRotina, dia: string): boolean => emUso(item, dia) && (!item.dias || item.dias.includes(diaDaSemana(dia)));

export const rotinaDe = (itens: readonly ItemDoBestiario[]) => itens.filter((item): item is ItemDaRotina => item.kind === 'rotina');
/** Os itens que a pessoa vê e ajusta no bicho: os abertos, inclusive os que ainda vão começar. */
export const rotinaAberta = (itens: readonly ItemDoBestiario[], bichoId: string) => rotinaDe(itens).filter(item => item.paiId === bichoId && !item.ate);

export interface LinhaDaRotina { item: ItemDaRotina; /** O que já foi marcado, em ordem. */ feitos: RegistroDaRotina[]; resolvida: boolean }
export interface DiaDaRotina { linhas: LinhaDaRotina[]; faltam: number; /** Feitos pela pessoa. */ meus: number; paga: boolean }

export function diaDaRotina(itens: readonly ItemDoBestiario[], registros: readonly RegistroDoBestiario[], dia: string): DiaDaRotina {
  const doDia = new Map<string, RegistroDaRotina[]>();
  for (const registro of registros) if (registro.kind === 'feito' && registro.dia === dia) doDia.set(registro.paiId, [...(doDia.get(registro.paiId) ?? []), registro]);
  const linhas = rotinaDe(itens).filter(item => valeNoDia(item, dia)).map(item => {
    const feitos = (doDia.get(item.id) ?? []).filter(registro => registro.vez <= item.vezes).sort((a, b) => a.vez - b.vez);
    return { item, feitos, resolvida: feitos.length >= item.vezes };
  });
  const faltam = linhas.filter(linha => !linha.resolvida).length, meus = linhas.flatMap(linha => linha.feitos).filter(registro => registro.quem === 'eu').length;
  return { linhas, faltam, meus, paga: linhas.length > 0 && faltam === 0 && meus > 0 };
}

/** A primeira vez do dia ainda sem marca, ou `null`. */
export function proximaVez({ item, feitos }: LinhaDaRotina): number | null {
  for (let vez = 1; vez <= item.vezes; vez++) if (!feitos.some(registro => registro.vez === vez)) return vez;
  return null;
}

/** "Fiz para todos" é uma rodada: quem já comeu de manhã não ganha a marca da noite enquanto falta alguém na de manhã. */
export function daRodada<T extends LinhaDaRotina>(linhas: readonly T[]): T[] {
  const vezes = linhas.map(proximaVez), menor = Math.min(...vezes.filter((vez): vez is number => vez !== null));
  return linhas.filter((_, indice) => vezes[indice] === menor);
}

export interface GrupoDaRotina { chave: string; tipo: TipoDaRotina; titulo: string; linhas: (LinhaDaRotina & { bicho: Bicho })[] }
const ORDEM: readonly TipoDaRotina[] = ['comida', 'agua', 'remedio', 'passeio', 'areia', 'limpeza', 'brincar', 'escovar', 'proprio'];
/** Os itens de todos os bichos juntos, por tarefa: "Comida" com os três gatos embaixo. */
export function porTarefa(dia: DiaDaRotina, bichos: readonly Bicho[]): GrupoDaRotina[] {
  const deQuem = new Map(bichos.map(bicho => [bicho.id, bicho])), grupos = new Map<string, GrupoDaRotina>();
  for (const linha of dia.linhas) {
    const bicho = deQuem.get(linha.item.paiId);
    if (!bicho) continue;
    const { tipo, titulo } = linha.item, chave = `${tipo}:${titulo.trim().toLocaleLowerCase('pt-BR')}`, grupo = grupos.get(chave) ?? { chave, tipo, titulo, linhas: [] };
    grupo.linhas.push({ ...linha, bicho });
    grupos.set(chave, grupo);
  }
  return [...grupos.values()].map(grupo => ({ ...grupo, linhas: grupo.linhas.sort((a, b) => a.bicho.apelido.localeCompare(b.bicho.apelido, 'pt-BR')) }))
    .sort((a, b) => ORDEM.indexOf(a.tipo) - ORDEM.indexOf(b.tipo) || a.titulo.localeCompare(b.titulo, 'pt-BR'));
}

/** Os dias da semana em que há algo a fazer: `null` é todo dia; vazio é nenhum. */
export function diasComRotina(itens: readonly ItemDoBestiario[], hoje: string): number[] | null {
  const ativos = rotinaDe(itens).filter(item => emUso(item, hoje));
  return ativos.some(item => !item.dias) ? null : [...new Set(ativos.flatMap(item => item.dias ?? []))].sort();
}
