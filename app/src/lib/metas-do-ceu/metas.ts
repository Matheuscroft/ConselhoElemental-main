import type { Ligacao } from './contagem';
import { periodoEm, periodoSeguinte, type MomentoId, type Periodo, type TipoDeMeta } from './periodos';

/**
 * As metas do céu (ADR-015): uma por estação, uma por signo e uma intenção por ciclo da Lua. Puro.
 * Nada aqui paga: nem XP, nem Prana. Meta não é encargo nem ciclo e nunca entra na lista do dia.
 */
export type Fechamento = 'cumpri' | 'adiante' | 'soltei';
export const FECHAMENTOS: readonly Fechamento[] = ['cumpri', 'adiante', 'soltei'];
export const NOME_DO_FECHAMENTO: Record<Fechamento, string> = { cumpri: 'Cumpri', adiante: 'Levo adiante', soltei: 'Soltei' };

export interface MetaDoCeu {
  /** O id do período: dois aparelhos que definem a mesma meta caem no mesmo registro. */
  id: string;
  tipo: TipoDeMeta;
  texto: string;
  /** Gravados ao criar: viajar ou trocar de aparelho não muda a janela. */
  inicio: string;
  fim: string;
  /** Só na estação: dá o nome dela (as datas não mudam). */
  hemisferio?: 'north' | 'south';
  criadaEm: string;
  /** Veio do "Levo adiante" desta outra meta, e o texto ainda não foi mexido. */
  veioDe?: string;
  fechamento?: { como: Fechamento; nota?: string; em: string };
  /** Só na Lua: uma linha por momento. */
  momentos?: Partial<Record<MomentoId, string>>;
  /** Fase 2: o que a meta conta sozinha, lendo o que já foi feito; e o número desejado, opcional. */
  ligacao?: Ligacao;
  alvo?: number;
}

export const LIMITE_DO_TEXTO = 160;
export const LIMITE_DA_NOTA = 280;
const limpar = (texto: string) => texto.replace(/\s+/g, ' ').trim();

export function validarTexto(texto: string): string {
  const limpo = limpar(texto);
  if (!limpo) throw new Error('Escreva alguma coisa antes de guardar.');
  if (limpo.length > LIMITE_DO_TEXTO) throw new Error(`Use até ${LIMITE_DO_TEXTO} caracteres.`);
  return limpo;
}
/** Vazio é permitido: a nota é sempre opcional. */
export function validarNota(nota: string | undefined): string {
  const limpa = limpar(nota ?? '');
  if (limpa.length > LIMITE_DA_NOTA) throw new Error(`Use até ${LIMITE_DA_NOTA} caracteres.`);
  return limpa;
}

export const novaMeta = (periodo: Periodo, texto: string, agora: Date, extra: Partial<MetaDoCeu> = {}): MetaDoCeu => ({
  id: periodo.id, tipo: periodo.tipo, texto: validarTexto(texto), inicio: periodo.inicio, fim: periodo.fim, criadaEm: agora.toISOString(), ...extra,
});

export const metaDe = (metas: readonly MetaDoCeu[], periodo: Pick<Periodo, 'id'>): MetaDoCeu | undefined =>
  metas.find(meta => meta.id === periodo.id);

/** Para onde vai o "Levo adiante": o período seguinte ou, se ele também já passou, o de hoje. */
export function destinoAdiante(meta: Pick<MetaDoCeu, 'tipo' | 'fim'>, hoje: string): Periodo {
  const seguinte = periodoSeguinte(meta);
  return seguinte.fim < hoje ? periodoEm(meta.tipo, hoje) : seguinte;
}

const ORDEM_DE_FECHAR: readonly TipoDeMeta[] = ['sign', 'season', 'year', 'moon'];
/**
 * As metas que terminaram e convidam ao fechamento: só as do período logo antes do atual. As mais antigas ficam
 * "sem fechamento", sem cobrar. O signo vem antes da estação, porque o terceiro signo e ela terminam juntos; o ano vem depois.
 */
export function paraFechar(metas: readonly MetaDoCeu[], hoje: string): MetaDoCeu[] {
  return metas
    .filter(meta => !meta.fechamento && meta.fim < hoje && hoje <= periodoSeguinte(meta).fim)
    .sort((a, b) => ORDEM_DE_FECHAR.indexOf(a.tipo) - ORDEM_DE_FECHAR.indexOf(b.tipo));
}

/** As que já passaram, da mais nova para a mais antiga. */
export const anteriores = (metas: readonly MetaDoCeu[], tipos: readonly TipoDeMeta[], hoje: string): MetaDoCeu[] => metas
  .filter(meta => tipos.includes(meta.tipo) && meta.fim < hoje)
  .sort((a, b) => b.fim.localeCompare(a.fim) || tipos.indexOf(a.tipo) - tipos.indexOf(b.tipo));
