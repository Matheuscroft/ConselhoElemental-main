import type { CapituloId, ProvaId, VisitaId } from './ids.ts';

/**
 * A única memória do Diário: uma marca local por conta, no padrão de sanctuary/first-run.ts.
 * Nunca toca a conta, o backup nem a pontuação, e o armazenamento bloqueado só faz o Diário esquecer.
 */

type Iso = string;

export interface DiarioLocal {
  versao: 1;
  /** A primeira vez que o Diário rodou nesta conta, neste aparelho. */
  primeiraCarga?: Iso;
  /** Conta que já tinha histórico na primeira carga: tudo selado em silêncio. */
  antiga?: true;
  capitulos: Partial<Record<CapituloId, { selado?: Iso }>>;
  provas: Partial<Record<ProvaId, { selada?: Iso; celebrada?: true }>>;
  visitas: Partial<Record<VisitaId, Iso>>;
  /** Preferências do primeiro ritual: só marcas de tela, nunca dados da conta. */
  primeiroRitual?: PrimeiroRitualLocal;
}

export interface PrimeiroRitualLocal {
  /** O ritual que o cartão criou, para o cartão voltar no estado "Concluir" depois de recarregar. */
  tarefaId?: string;
  /** A cerimônia da primeira conclusão já foi vista (uma vez por conta). */
  celebrado?: true;
  /** "Próximo capítulo" já foi aberto ou dispensado. */
  proximoDispensado?: true;
}

export const diarioVazio = (): DiarioLocal => ({ versao: 1, capitulos: {}, provas: {}, visitas: {} });

export const chaveDoDiario = (contaId: string | null | undefined): string => `ce:diario:v1:${contaId ?? 'local'}`;

const objeto = (valor: unknown): Record<string, unknown> =>
  valor !== null && typeof valor === 'object' && !Array.isArray(valor) ? (valor as Record<string, unknown>) : {};
const iso = (valor: unknown): Iso | undefined => (typeof valor === 'string' && valor.length > 0 && valor.length <= 40 ? valor : undefined);

/** Aceita só o que tem a forma esperada; o resto é descartado em vez de quebrar a tela. */
export function normalizarDiario(bruto: unknown): DiarioLocal {
  const o = objeto(bruto);
  if (o.versao !== 1) return diarioVazio();
  const saida = diarioVazio();
  const primeira = iso(o.primeiraCarga);
  if (primeira) saida.primeiraCarga = primeira;
  if (o.antiga === true) saida.antiga = true;
  for (const [id, v] of Object.entries(objeto(o.capitulos))) {
    const selado = iso(objeto(v).selado);
    if (selado) saida.capitulos[id as CapituloId] = { selado };
  }
  for (const [id, v] of Object.entries(objeto(o.provas))) {
    const p = objeto(v);
    const selada = iso(p.selada);
    if (selada) saida.provas[id as ProvaId] = { selada, ...(p.celebrada === true ? { celebrada: true as const } : {}) };
  }
  for (const [id, v] of Object.entries(objeto(o.visitas))) {
    const visto = iso(v);
    if (visto) saida.visitas[id as VisitaId] = visto;
  }
  const p = objeto(o.primeiroRitual);
  const primeiro: PrimeiroRitualLocal = {};
  if (typeof p.tarefaId === 'string' && p.tarefaId.length > 0 && p.tarefaId.length <= 80) primeiro.tarefaId = p.tarefaId;
  if (p.celebrado === true) primeiro.celebrado = true;
  if (p.proximoDispensado === true) primeiro.proximoDispensado = true;
  if (Object.keys(primeiro).length > 0) saida.primeiroRitual = primeiro;
  return saida;
}

export function lerDiario(contaId: string | null | undefined): DiarioLocal {
  if (typeof window === 'undefined') return diarioVazio();
  try {
    const bruto = window.localStorage.getItem(chaveDoDiario(contaId));
    return bruto ? normalizarDiario(JSON.parse(bruto)) : diarioVazio();
  } catch {
    return diarioVazio();
  }
}

export function gravarDiario(contaId: string | null | undefined, diario: DiarioLocal): void {
  if (typeof window === 'undefined') return;
  try {
    // As marcas do primeiro ritual podem ter sido gravadas por outra tela depois desta leitura: nunca as desfaz.
    const guardado = lerDiario(contaId).primeiroRitual;
    const junto = guardado || diario.primeiroRitual ? { ...guardado, ...diario.primeiroRitual, ...(guardado?.celebrado ? { celebrado: true as const } : {}), ...(guardado?.proximoDispensado ? { proximoDispensado: true as const } : {}) } : undefined;
    const saida: DiarioLocal = { ...diario, primeiroRitual: junto };
    if (!junto) delete saida.primeiroRitual;
    window.localStorage.setItem(chaveDoDiario(contaId), JSON.stringify(saida));
  } catch {
    // Nada a recuperar: o Diário só vai recalcular na próxima abertura.
  }
}

export const EVENTO_DO_DIARIO = 'ce:diario:mudou';

/** Soma uma marca do primeiro ritual ao que já está guardado e avisa as telas abertas. */
export function marcarPrimeiroRitual(contaId: string | null | undefined, marca: Partial<PrimeiroRitualLocal>): void {
  if (typeof window === 'undefined') return;
  const atual = lerDiario(contaId);
  gravarDiario(contaId, { ...atual, primeiroRitual: { ...atual.primeiroRitual, ...marca } });
  try { window.dispatchEvent(new CustomEvent(EVENTO_DO_DIARIO)); } catch { /* sem eventos: as telas leem de novo na próxima abertura */ }
}
