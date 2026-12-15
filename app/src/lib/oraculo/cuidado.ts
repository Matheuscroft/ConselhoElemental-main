/**
 * Cuidado do baralho (ADR-014, fase 2): limpeza, consagração e descanso, com data. Cada registro vira uma linha `baralho`
 * em `oracle_entries`. O módulo não cria hábito nem lembrete: quem quiser repetir cria um ciclo comum. Nada aqui pontua.
 */
import { usadoValido, type BaralhoUsado } from './meus-baralhos';

export type TipoDeCuidado = 'limpeza' | 'consagracao' | 'descanso';
export interface CuidadoDoBaralho { id: string; tipo: TipoDeCuidado; /** `YYYY-MM-DD`, até hoje. */ dia: string; nota?: string; /** Fase 4: de qual dos meus baralhos, com o nome como era. */ baralho?: BaralhoUsado; registradoEm: string }

export const TIPOS_DE_CUIDADO: ReadonlyArray<{ id: TipoDeCuidado; nome: string; texto: string }> = [
  { id: 'limpeza', nome: 'Limpeza', texto: 'Arejar as cartas, embaralhar com calma, passar por fumaça, sal ou luz da Lua: do jeito da sua prática.' },
  { id: 'consagracao', nome: 'Consagração', texto: 'Um gesto para marcar o baralho como seu, ou para recomeçar com ele depois de um tempo.' },
  { id: 'descanso', nome: 'Descanso', texto: 'Guardar o baralho por um tempo, sem leituras. Vale anotar até quando.' },
];
export const LIMITE_DA_NOTA_DO_CUIDADO = 500;
export const PREFIXO_DO_CUIDADO = 'cuidado-';
const TIPOS = new Set<unknown>(TIPOS_DE_CUIDADO.map(tipo => tipo.id));
const DIA = /^\d{4}-\d{2}-\d{2}$/;

export const nomeDoCuidado = (tipo: TipoDeCuidado): string => TIPOS_DE_CUIDADO.find(item => item.id === tipo)!.nome;

/** Confere e monta o registro. O dia pode ser passado (registrar depois), nunca futuro. */
export function registroDeCuidado(entrada: { tipo: TipoDeCuidado; dia: string; nota?: string; baralho?: BaralhoUsado }, { id, hoje, agora }: { id: string; hoje: string; agora: Date }): CuidadoDoBaralho {
  if (!id.startsWith(PREFIXO_DO_CUIDADO)) throw new Error('Id de cuidado inválido.');
  if (!TIPOS.has(entrada.tipo)) throw new Error('Escolha limpeza, consagração ou descanso.');
  if (!DIA.test(entrada.dia) || entrada.dia > hoje) throw new Error('Escolha o dia, até hoje.');
  const nota = (entrada.nota ?? '').trim();
  if (nota.length > LIMITE_DA_NOTA_DO_CUIDADO) throw new Error(`A nota vai até ${LIMITE_DA_NOTA_DO_CUIDADO} caracteres.`);
  if (entrada.baralho && !usadoValido(entrada.baralho)) throw new Error('Baralho inválido.');
  return { id, tipo: entrada.tipo, dia: entrada.dia, ...(nota ? { nota } : {}), ...(entrada.baralho ? { baralho: { id: entrada.baralho.id, nome: entrada.baralho.nome } } : {}), registradoEm: agora.toISOString() };
}
export const novoIdDeCuidado = (): string => `${PREFIXO_DO_CUIDADO}${crypto.randomUUID()}`;

const cuidadoValido = (item: unknown): item is CuidadoDoBaralho => {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const c = item as Record<string, unknown>;
  return typeof c.id === 'string' && c.id.startsWith(PREFIXO_DO_CUIDADO) && TIPOS.has(c.tipo) && typeof c.dia === 'string' && DIA.test(c.dia)
    && typeof c.registradoEm === 'string' && (c.baralho === undefined || usadoValido(c.baralho)) && (c.nota === undefined || (typeof c.nota === 'string' && c.nota.length <= LIMITE_DA_NOTA_DO_CUIDADO));
};
/** Lê o que veio da conta sem confiar. Do mais novo para o mais antigo. */
export const lerCuidados = (bruto: unknown): CuidadoDoBaralho[] =>
  Array.isArray(bruto) ? bruto.filter(cuidadoValido).sort((a, b) => b.dia.localeCompare(a.dia) || b.registradoEm.localeCompare(a.registradoEm)) : [];

/** O registro mais recente de cada tipo, para mostrar "última limpeza em …". */
export function ultimoDeCada(cuidados: readonly CuidadoDoBaralho[]): Partial<Record<TipoDeCuidado, CuidadoDoBaralho>> {
  const ultimos: Partial<Record<TipoDeCuidado, CuidadoDoBaralho>> = {};
  for (const cuidado of lerCuidados(cuidados)) ultimos[cuidado.tipo] ??= cuidado;
  return ultimos;
}
