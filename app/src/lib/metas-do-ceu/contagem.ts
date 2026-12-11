import { buildQuestTrails, taskTreeCompleted, type QuestSource } from '@/lib/quest-trails';
import { chaveDoDia } from './periodos';

/**
 * Contagem automática das metas do céu (ADR-015, fase 2). A meta aponta para algo que já existe e conta o que foi
 * feito na janela dela. Só lê: nunca grava um segundo número, então desfazer uma conclusão diminui a conta.
 * Bater o número não fecha a meta, e nada disso paga XP ou Prana.
 */
export type Ligacao =
  /** Os dias em que este ciclo foi concluído. */
  | { readonly tipo: 'ciclo'; readonly id: string }
  /** Os passos feitos dentro de uma Grande Obra ou jornada: encargos concluídos e dias de ciclo. */
  | { readonly tipo: 'trilha'; readonly de: 'project' | 'quest'; readonly id: string }
  | { readonly tipo: 'encargos' }
  | { readonly tipo: 'treinos' }
  | { readonly tipo: 'livros' };
export type TipoDeLigacao = Ligacao['tipo'];

export const LIMITE_DO_ALVO = 999;

/** O que a contagem lê. Tudo já está no app; nada novo é gravado. */
export interface Fontes extends QuestSource {
  readonly books: readonly { readonly id: string; readonly concluidoEm?: readonly { readonly dia: string }[] }[];
  readonly nativeHistory: readonly { readonly id: string; readonly status: string; readonly startedAt: string; readonly completedAt?: string }[];
}

export interface Contagem {
  readonly feito: number;
  readonly alvo?: number;
  /** "dias de Meditar", "treinos": a unidade já no plural certo para `feito` (ou para o alvo, se houver). */
  readonly unidade: string;
  /** O nome do ciclo, da obra ou da jornada. */
  readonly nome?: string;
}
/** O item ligado foi apagado: a meta continua, com a avaliação da pessoa. */
export interface Perdida { readonly perdida: true; readonly tipo: TipoDeLigacao }

const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);
const dentro = (dia: string, inicio: string, fim: string) => inicio <= dia && dia <= fim;
/** Data guardada como Date ou texto (depois de recarregar): o dia local dela, ou nada se não for data. */
function diaDe(valor: unknown): string | null {
  if (!valor) return null;
  const data = valor instanceof Date ? valor : new Date(String(valor));
  return Number.isNaN(data.getTime()) ? null : chaveDoDia(data);
}

/** Dias distintos em que o ciclo foi concluído na janela. */
function diasDoCiclo(fontes: Fontes, id: string, inicio: string, fim: string): number | null {
  const ciclo = fontes.habits.find(item => item.id === id);
  if (!ciclo) return null;
  const dias = new Set<string>();
  for (const feita of ciclo.completions ?? []) {
    const dia = feita.dateKey ?? diaDe(feita.completionDate);
    if (dia && dentro(dia, inicio, fim)) dias.add(dia);
  }
  return dias.size;
}

/** Encargo concluído por inteiro, e no dia da janela em que foi concluído. */
function encargoNaJanela(fontes: Fontes, id: string, inicio: string, fim: string): boolean {
  const encargo = fontes.tasks.find(item => item.id === id);
  if (!encargo || !taskTreeCompleted(encargo)) return false;
  const dia = diaDe(encargo.completedAt);
  return !!dia && dentro(dia, inicio, fim);
}

export function contar(ligacao: Ligacao, inicio: string, fim: string, fontes: Fontes, alvo?: number): Contagem | Perdida {
  const com = (feito: number, um: string, varios: string, nome?: string): Contagem => {
    const referencia = alvo ?? feito;
    return { feito, ...(alvo ? { alvo } : {}), unidade: plural(referencia, um, varios), ...(nome ? { nome } : {}) };
  };
  switch (ligacao.tipo) {
    case 'ciclo': {
      const feito = diasDoCiclo(fontes, ligacao.id, inicio, fim);
      if (feito === null) return { perdida: true, tipo: 'ciclo' };
      const nome = fontes.habits.find(item => item.id === ligacao.id)?.title;
      return com(feito, 'dia', 'dias', nome);
    }
    case 'trilha': {
      const trilha = buildQuestTrails(fontes).find(item => item.kind === ligacao.de && item.id === ligacao.id);
      if (!trilha) return { perdida: true, tipo: 'trilha' };
      let feito = 0;
      for (const passo of trilha.steps) {
        if (!passo.available) continue;
        if (passo.kind === 'task') feito += encargoNaJanela(fontes, passo.id, inicio, fim) ? 1 : 0;
        else feito += diasDoCiclo(fontes, passo.id, inicio, fim) ?? 0;
      }
      return com(feito, 'passo', 'passos', trilha.title);
    }
    case 'encargos':
      return com(fontes.tasks.filter(encargo => encargoNaJanela(fontes, encargo.id, inicio, fim)).length, 'encargo concluído', 'encargos concluídos');
    case 'treinos':
      return com(fontes.nativeHistory.filter(sessao => {
        const dia = sessao.status === 'completed' ? diaDe(sessao.completedAt ?? sessao.startedAt) : null;
        return !!dia && dentro(dia, inicio, fim);
      }).length, 'treino', 'treinos');
    case 'livros':
      // Uma releitura terminada na janela conta de novo: é outra volta do mesmo livro.
      return com(fontes.books.reduce((soma, livro) => soma + (livro.concluidoEm ?? []).filter(volta => dentro(volta.dia, inicio, fim)).length, 0),
        'livro terminado', 'livros terminados');
  }
}

export const perdida = (resultado: Contagem | Perdida): resultado is Perdida => 'perdida' in resultado;

/** "6 de 8 treinos", "3 dias de Meditar", "2 passos de Reformar a casa". */
export function frase(contagem: Contagem): string {
  const numero = contagem.alvo ? `${contagem.feito} de ${contagem.alvo}` : String(contagem.feito);
  return contagem.nome ? `${numero} ${contagem.unidade} de ${contagem.nome}` : `${numero} ${contagem.unidade}`;
}

/** Valida o que vai ser gravado: ligação bem formada e número inteiro de 1 a 999, ou nenhum. */
export function validarLigacao(ligacao: Ligacao, alvo: number | undefined): { ligacao: Ligacao; alvo?: number } {
  const id = 'id' in ligacao ? String(ligacao.id ?? '').trim() : '';
  if ((ligacao.tipo === 'ciclo' || ligacao.tipo === 'trilha') && !id) throw new Error('Escolha o que contar.');
  if (ligacao.tipo === 'trilha' && ligacao.de !== 'project' && ligacao.de !== 'quest') throw new Error('Escolha o que contar.');
  if (alvo !== undefined && (!Number.isInteger(alvo) || alvo < 1 || alvo > LIMITE_DO_ALVO)) throw new Error(`Use um número inteiro de 1 a ${LIMITE_DO_ALVO}.`);
  const limpa: Ligacao = ligacao.tipo === 'ciclo' ? { tipo: 'ciclo', id } : ligacao.tipo === 'trilha' ? { tipo: 'trilha', de: ligacao.de, id } : { tipo: ligacao.tipo };
  return { ligacao: limpa, ...(alvo !== undefined ? { alvo } : {}) };
}
