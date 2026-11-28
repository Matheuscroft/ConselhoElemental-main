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
    window.localStorage.setItem(chaveDoDiario(contaId), JSON.stringify(diario));
  } catch {
    // Nada a recuperar: o Diário só vai recalcular na próxima abertura.
  }
}
