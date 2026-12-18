/**
 * Do registro do dia à conclusão dos ciclos do Liceu (ADR-018). Cada dia tem no máximo uma conclusão de "Aulas" e uma
 * de "Estudo", calculadas só a partir dos registros: assim dois aparelhos chegam ao mesmo resultado. Puro.
 */
import type { XpShare } from '../cycles/area-split';
import { dividirPorTema, juntarParcelas, pontosDaAula, repartirPorMinutos, somaDasParcelas } from './pontos';
import type { RegistroDeAula, RegistroDeEstudo, RegistroDoLiceu } from './tipos';

export interface ParteDaConclusao { registroId: string; cursoId?: string; disciplinaId?: string; minutos: number; pontos: number }
export interface ConclusaoDoLiceu { tipo: 'aulas' | 'estudo'; partes: ParteDaConclusao[] }
export type TipoDeEncargo = 'prova' | 'trabalho' | 'tarefa' | 'recuperacao';
export interface EncargoDoLiceu { tipo: TipoDeEncargo; areaTema: string; subarea: string; nota?: number; peso?: number; etapa?: number; arteSub?: string }

export interface DiaDoLiceu { minutos: number; pontos: number; parcelas: XpShare[]; conclusao: ConclusaoDoLiceu }

const ordenados = <T extends { id: string }>(lista: T[]) => lista.sort((a, b) => a.id < b.id ? -1 : 1);

/** As aulas marcadas "fui" do dia. `null` quando nada paga. */
export function diaDeAulas(registros: readonly RegistroDoLiceu[], dia: string): DiaDoLiceu | null {
  const aulas = ordenados(registros.filter((item): item is RegistroDeAula => item.kind === 'aula' && item.dia === dia && item.marca === 'fui' && item.minutos > 0));
  if (!aulas.length) return null;
  const pontos = aulas.map(aula => pontosDaAula(aula.minutos, aula.esforco));
  const parcelas = juntarParcelas(aulas.flatMap((aula, i) => dividirPorTema(pontos[i], aula.areaTema, aula.subarea, aula.arteSub)));
  if (!parcelas.length) return null;
  return {
    minutos: aulas.reduce((soma, aula) => soma + aula.minutos, 0), pontos: somaDasParcelas(parcelas), parcelas,
    conclusao: { tipo: 'aulas', partes: aulas.map((aula, i) => ({ registroId: aula.id, cursoId: aula.cursoId, disciplinaId: aula.paiId, minutos: aula.minutos, pontos: pontos[i] })) },
  };
}

export const estudosDoDia = (registros: readonly RegistroDoLiceu[], dia: string) =>
  ordenados(registros.filter((item): item is RegistroDeEstudo => item.kind === 'estudo' && item.dia === dia && item.minutos > 0));

/**
 * A sessão do dia: a régua dos Ciclos vale uma vez sobre a soma dos minutos (`pontosDaSessao`), e o total se reparte
 * pelos minutos de cada disciplina. `null` sem minutos registrados.
 */
export function diaDeEstudo(registros: readonly RegistroDoLiceu[], dia: string, pontosDaSessao: (minutos: number) => number): DiaDoLiceu | null {
  const estudos = estudosDoDia(registros, dia);
  if (!estudos.length) return null;
  const minutos = estudos.reduce((soma, item) => soma + item.minutos, 0);
  const pontos = repartirPorMinutos(pontosDaSessao(minutos), estudos.map(item => item.minutos));
  const parcelas = juntarParcelas(estudos.flatMap((item, i) => dividirPorTema(pontos[i], item.areaTema, item.subarea ?? 'sub-estudos-cursos')));
  if (!parcelas.length) return null;
  return {
    minutos, pontos: somaDasParcelas(parcelas), parcelas,
    conclusao: {
      tipo: 'estudo',
      partes: estudos.map((item, i) => ({ registroId: item.id, ...(item.cursoId ? { cursoId: item.cursoId } : {}), ...(item.paiId ? { disciplinaId: item.paiId } : {}), minutos: item.minutos, pontos: pontos[i] })),
    },
  };
}
