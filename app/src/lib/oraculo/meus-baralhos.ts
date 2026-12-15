/**
 * Meus baralhos (ADR-014, fase 4; Matheus, 14/12/2026: os baralhos físicos da pessoa, sem arte nova). A pessoa cadastra
 * os baralhos com que lê pelo nome; a leitura física e o cuidado dizem com qual. As cartas na tela seguem com a arte de
 * 1909, como referência. No sync é uma linha `baralho` da `oracle_entries`, o mesmo tipo do cuidado, separada pelo
 * prefixo do id: não pede migração. Nada aqui pontua.
 */
export interface MeuBaralho { id: string; nome: string; nota?: string; /** Guardado: sai das escolhas, mas segue no histórico. */ guardado?: true; criadoEm: string; atualizadoEm: string }
/** O que a leitura e o cuidado guardam: o id e o nome como era, para o histórico ler certo mesmo com o baralho apagado. */
export interface BaralhoUsado { id: string; nome: string }

export const PREFIXO_DO_BARALHO = 'meu-baralho-';
export const LIMITES_DO_BARALHO = { nome: 60, nota: 200, quantos: 30 } as const;

export const novoIdDeBaralho = (): string => `${PREFIXO_DO_BARALHO}${crypto.randomUUID()}`;
export const ehBaralho = (id: unknown): id is string => typeof id === 'string' && id.startsWith(PREFIXO_DO_BARALHO) && id.length <= 200;

/** Cria ou troca. O nome é obrigatório e não repete outro baralho (sem diferenciar maiúsculas). */
export function montarBaralho(entrada: { nome: string; nota?: string; guardado?: boolean }, { id, anteriores, agora, antes }: { id: string; anteriores: readonly MeuBaralho[]; agora: Date; antes?: MeuBaralho }): MeuBaralho {
  if (!ehBaralho(id)) throw new Error('Id de baralho inválido.');
  const nome = entrada.nome.trim().replace(/\s+/g, ' '), nota = (entrada.nota ?? '').trim();
  if (!nome) throw new Error('Dê um nome ao baralho.');
  if (nome.length > LIMITES_DO_BARALHO.nome) throw new Error(`O nome vai até ${LIMITES_DO_BARALHO.nome} caracteres.`);
  if (nota.length > LIMITES_DO_BARALHO.nota) throw new Error(`A nota vai até ${LIMITES_DO_BARALHO.nota} caracteres.`);
  const outros = anteriores.filter(item => item.id !== id);
  if (outros.some(item => item.nome.toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR'))) throw new Error('Já existe um baralho com esse nome.');
  if (!antes && outros.length >= LIMITES_DO_BARALHO.quantos) throw new Error(`Cabem até ${LIMITES_DO_BARALHO.quantos} baralhos.`);
  const iso = agora.toISOString();
  return { id, nome, ...(nota ? { nota } : {}), ...(entrada.guardado ? { guardado: true as const } : {}), criadoEm: antes?.criadoEm ?? iso, atualizadoEm: iso };
}

const baralhoValido = (item: unknown): item is MeuBaralho => {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const b = item as Record<string, unknown>;
  return ehBaralho(b.id) && typeof b.nome === 'string' && b.nome.trim().length > 0 && b.nome.length <= LIMITES_DO_BARALHO.nome
    && (b.nota === undefined || (typeof b.nota === 'string' && b.nota.length <= LIMITES_DO_BARALHO.nota))
    && (b.guardado === undefined || b.guardado === true) && typeof b.criadoEm === 'string' && typeof b.atualizadoEm === 'string';
};
/** Lê o que veio da conta sem confiar. Um por id, o mais novo; em ordem de nome, os guardados por último. */
export function lerBaralhos(bruto: unknown): MeuBaralho[] {
  if (!Array.isArray(bruto)) return [];
  const porId = new Map<string, MeuBaralho>();
  for (const item of bruto.filter(baralhoValido)) { const antes = porId.get(item.id); if (!antes || item.atualizadoEm > antes.atualizadoEm) porId.set(item.id, item); }
  return [...porId.values()].sort((a, b) => Number(!!a.guardado) - Number(!!b.guardado) || a.nome.localeCompare(b.nome, 'pt-BR'));
}

export const baralhoUsado = (baralho: MeuBaralho): BaralhoUsado => ({ id: baralho.id, nome: baralho.nome });
export const usadoValido = (valor: unknown): valor is BaralhoUsado => !!valor && typeof valor === 'object' && ehBaralho((valor as BaralhoUsado).id)
  && typeof (valor as BaralhoUsado).nome === 'string' && (valor as BaralhoUsado).nome.length <= LIMITES_DO_BARALHO.nome;

/** O nome para mostrar: o de agora, se o baralho ainda existe; senão, o que ficou guardado. */
export const nomeDoBaralho = (usado: BaralhoUsado, baralhos: readonly MeuBaralho[]): string => baralhos.find(item => item.id === usado.id)?.nome ?? usado.nome;

/** Filtro do Diário: todos, só o baralho do app, só "meu baralho" sem nome, ou um baralho. */
export type FiltroDeBaralho = 'todos' | 'app' | 'sem-nome' | string;
export function filtrarPorBaralho<T extends { modo: 'fisica' | 'virtual'; baralho?: BaralhoUsado }>(leituras: readonly T[], filtro: FiltroDeBaralho): T[] {
  if (filtro === 'todos') return [...leituras];
  if (filtro === 'app') return leituras.filter(item => item.modo === 'virtual');
  if (filtro === 'sem-nome') return leituras.filter(item => item.modo === 'fisica' && !item.baralho);
  return leituras.filter(item => item.modo === 'fisica' && item.baralho?.id === filtro);
}
