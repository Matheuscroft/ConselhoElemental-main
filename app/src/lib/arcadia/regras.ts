/**
 * Regras da Arcádia (ADR-025): a semana (trabalho, lazer e sono, só com o que foi registrado) e há quanto tempo não há lazer.
 * Os rolês do Laços contam como lazer aqui, mas não concluem o ciclo da Arcádia. Puro.
 */
import { contaComoVer, semanaDe } from '@/lib/lacos/regras';
import type { Momento } from '@/lib/lacos/tipos';
import { minutosDoDia, somarDiasNaChave, type TurnoRegistrado } from '@/lib/oficio/jornada';
import type { RegistroDeSono } from '@/lib/repouso/noites';
import type { MomentoDeLazer } from './tipos';

export const porMaisNovo = (registros: readonly MomentoDeLazer[]): MomentoDeLazer[] => [...registros].sort((a, b) => b.dia.localeCompare(a.dia));

/** Os momentos da semana do dia, do mais antigo ao mais novo: o primeiro conclui o ciclo. */
export function lazerNaSemana(registros: readonly MomentoDeLazer[], dia: string): MomentoDeLazer[] {
  const { de, ate } = semanaDe(dia);
  return registros.filter(item => item.dia >= de && item.dia <= ate).sort((a, b) => a.dia.localeCompare(b.dia));
}

/** Rolê, visita, festa e viagem que aconteceram: lazer com gente. */
const comGente = (momentos: readonly Momento[]) => momentos.filter(item => item.situacao === 'aconteceu' && contaComoVer(item.tipo));

/** Os dias com lazer, sozinho ou com gente. */
export const diasDeLazerEm = (registros: readonly MomentoDeLazer[], momentosDoLacos: readonly Momento[]): Set<string> =>
  new Set([...registros, ...comGente(momentosDoLacos)].map(item => item.dia));

export interface Semana {
  de: string; ate: string;
  /** Segunda a domingo: se teve lazer e se ainda não chegou. */
  dias: { dia: string; lazer: boolean; futuro: boolean }[];
  diasComLazer: number;
  /** Minutos registrados; `null` sem nenhuma duração anotada. */
  lazer: number | null;
  /** Minutos trabalhados no Ofício; `null` sem turno registrado na semana. */
  trabalho: number | null;
  /** Média de minutos por noite; `null` sem noite registrada. */
  sono: number | null;
}

export function semanaDaArcadia({ registros, momentosDoLacos, turnos, noites }: {
  registros: readonly MomentoDeLazer[]; momentosDoLacos: readonly Momento[]; turnos: readonly TurnoRegistrado[]; noites: readonly RegistroDeSono[];
}, hoje: string): Semana {
  const { de, ate } = semanaDe(hoje);
  const passou = (dia: string) => dia >= de && dia <= hoje;
  const meus = registros.filter(item => passou(item.dia));
  const comLazer = new Set([...meus, ...comGente(momentosDoLacos).filter(item => passou(item.dia))].map(item => item.dia));
  const dias = Array.from({ length: 7 }, (_, n) => somarDiasNaChave(de, n)).map(dia => ({ dia, lazer: comLazer.has(dia), futuro: dia > hoje }));

  const comDuracao = meus.filter(item => item.minutos);
  const daSemana = turnos.filter(turno => passou(turno.dia));
  const oficios = [...new Set(daSemana.map(turno => turno.oficioId))];
  const dormidas = noites.filter(noite => noite.tipo === 'noite' && passou(noite.dia));
  return {
    de, ate, dias, diasComLazer: comLazer.size,
    lazer: comDuracao.length ? comDuracao.reduce((soma, item) => soma + item.minutos!, 0) : null,
    trabalho: daSemana.length ? dias.reduce((soma, { dia }) => soma + oficios.reduce((total, id) => total + minutosDoDia(daSemana, id, dia), 0), 0) : null,
    sono: dormidas.length ? Math.round(dormidas.reduce((soma, noite) => soma + noite.minutos, 0) / dormidas.length) : null,
  };
}

/** O último dia com lazer, sozinho ou com gente; `undefined` sem nenhum registro. */
export const ultimoLazer = (registros: readonly MomentoDeLazer[], momentosDoLacos: readonly Momento[], hoje: string): string | undefined =>
  [...registros, ...comGente(momentosDoLacos)].map(item => item.dia).filter(dia => dia <= hoje).sort().at(-1);

/** "45 min", "2 h", "2 h 30". */
export function horas(minutos: number): string {
  const h = Math.floor(minutos / 60), m = minutos % 60;
  return h ? `${h} h${m ? ` ${String(m).padStart(2, '0')}` : ''}` : `${m} min`;
}
