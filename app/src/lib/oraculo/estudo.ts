/**
 * O modo estudo do Oráculo (ADR-014, fase 4): reconhecer as 78 cartas pela imagem, com revisão espaçada. A regra é a
 * mesma do vocabulário do Idiomas: lembrou, sobe uma caixa e espaça mais (1, 3, 7, 14, 30 e 60 dias); não lembrou,
 * volta ao começo e reaparece amanhã. Um registro por carta estudada, que vai no sync. Estudar não dá pontos.
 */
import { CARTAS, cartaExiste, cartaPorId, NAIPES, type Carta, type NaipeId } from './cartas';
import { acasoDoAparelho, inteiroAte, type Acaso } from './baralho';
import { somarDias } from './leitura';

/** Dias até a próxima revisão depois de lembrar, por caixa (1 a 6). Os mesmos do Idiomas. */
export const INTERVALOS_DO_ESTUDO = [1, 3, 7, 14, 30, 60] as const;
/** Cartas por rodada: curta o bastante para caber num intervalo do dia. */
export const CARTAS_POR_RODADA = 10;
/** A partir desta caixa (14 dias ou mais), a carta conta como firme. */
export const CAIXA_FIRME = 4;
export const PREFIXO_DO_ESTUDO = 'estudo-';

export interface EstudoDaCarta {
  /** `estudo-<id da carta>`: um por carta, o mesmo em todos os aparelhos. */
  id: string;
  carta: string;
  /** 0 (não lembrou da última vez) a 6. */
  caixa: number;
  /** `YYYY-MM-DD`: a partir deste dia a carta volta. */
  proxima: string;
  acertos: number;
  erros: number;
  /** ISO, da última resposta: entre dois aparelhos, vale a mais recente. */
  revisadaEm: string;
}

export type GrupoDoEstudo = 'todas' | 'maiores' | NaipeId;
export const GRUPOS_DO_ESTUDO: ReadonlyArray<{ id: GrupoDoEstudo; nome: string }> = [
  { id: 'todas', nome: 'Todas as 78' }, { id: 'maiores', nome: 'Arcanos maiores' }, ...NAIPES.map(naipe => ({ id: naipe.id, nome: naipe.nome })),
];
export const grupoValido = (valor: unknown): valor is GrupoDoEstudo => GRUPOS_DO_ESTUDO.some(grupo => grupo.id === valor);

export const cartasDoGrupo = (grupo: GrupoDoEstudo): Carta[] => CARTAS.filter(carta =>
  grupo === 'todas' || (grupo === 'maiores' ? carta.tipo === 'maior' : carta.tipo === 'menor' && carta.naipe === grupo));

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const inteiro = (valor: unknown, de: number, ate: number): valor is number => Number.isInteger(valor) && (valor as number) >= de && (valor as number) <= ate;

/** Só os registros que fazem sentido; com dois da mesma carta, fica o de resposta mais recente. */
export function lerEstudo(bruto: unknown): EstudoDaCarta[] {
  if (!Array.isArray(bruto)) return [];
  const porCarta = new Map<string, EstudoDaCarta>();
  for (const item of bruto) {
    if (!item || typeof item !== 'object') continue;
    const e = item as Record<string, unknown>;
    if (!cartaExiste(e.carta) || e.id !== `${PREFIXO_DO_ESTUDO}${e.carta}` || !inteiro(e.caixa, 0, INTERVALOS_DO_ESTUDO.length)
      || typeof e.proxima !== 'string' || !DIA.test(e.proxima) || !inteiro(e.acertos, 0, 1e6) || !inteiro(e.erros, 0, 1e6)
      || typeof e.revisadaEm !== 'string' || Number.isNaN(Date.parse(e.revisadaEm))) continue;
    const lido: EstudoDaCarta = { id: e.id, carta: e.carta, caixa: e.caixa, proxima: e.proxima, acertos: e.acertos, erros: e.erros, revisadaEm: e.revisadaEm };
    const outro = porCarta.get(lido.carta);
    if (!outro || outro.revisadaEm < lido.revisadaEm) porCarta.set(lido.carta, lido);
  }
  return [...porCarta.values()];
}

/** A resposta de uma carta: o registro novo, a partir do anterior (se houver). */
export function responder(anterior: EstudoDaCarta | undefined, carta: string, lembrou: boolean, hoje: string, agora: Date): EstudoDaCarta {
  if (!cartaExiste(carta)) throw new Error('Carta inválida.');
  const caixa = lembrou ? Math.min((anterior?.caixa ?? 0) + 1, INTERVALOS_DO_ESTUDO.length) : 0;
  return {
    id: `${PREFIXO_DO_ESTUDO}${carta}`, carta, caixa,
    proxima: somarDias(hoje, lembrou ? INTERVALOS_DO_ESTUDO[caixa - 1] : 1),
    acertos: (anterior?.acertos ?? 0) + (lembrou ? 1 : 0), erros: (anterior?.erros ?? 0) + (lembrou ? 0 : 1),
    revisadaEm: agora.toISOString(),
  };
}

/**
 * A rodada: primeiro as que pedem revisão (as mais atrasadas antes), depois cartas que ainda não foram estudadas,
 * embaralhadas, até `tamanho`. As que só voltam depois de hoje ficam de fora.
 */
export function rodadaDeEstudo(estudo: readonly EstudoDaCarta[], grupo: GrupoDoEstudo, hoje: string, acaso: Acaso = acasoDoAparelho, tamanho = CARTAS_POR_RODADA): Carta[] {
  const porCarta = new Map(estudo.map(item => [item.carta, item]));
  const doGrupo = cartasDoGrupo(grupo);
  const vencidas = doGrupo.filter(carta => { const e = porCarta.get(carta.id); return !!e && e.proxima <= hoje; })
    .sort((a, b) => porCarta.get(a.id)!.proxima.localeCompare(porCarta.get(b.id)!.proxima));
  const novas = doGrupo.filter(carta => !porCarta.has(carta.id));
  for (let i = novas.length - 1; i > 0; i--) { const j = inteiroAte(i + 1, acaso); [novas[i], novas[j]] = [novas[j], novas[i]]; }
  return [...vencidas, ...novas].slice(0, tamanho);
}

export interface ResumoDoEstudo {
  total: number;
  /** Já estudadas ao menos uma vez. */
  estudadas: number;
  /** Na caixa firme ou além. */
  firmes: number;
  paraRevisar: number;
  novas: number;
  /** O próximo dia em que alguma volta, quando nenhuma pede revisão hoje. */
  proxima: string | null;
}

export function resumoDoEstudo(estudo: readonly EstudoDaCarta[], grupo: GrupoDoEstudo, hoje: string): ResumoDoEstudo {
  const ids = new Set(cartasDoGrupo(grupo).map(carta => carta.id));
  const doGrupo = estudo.filter(item => ids.has(item.carta));
  const paraRevisar = doGrupo.filter(item => item.proxima <= hoje).length;
  const futuras = doGrupo.filter(item => item.proxima > hoje).map(item => item.proxima).sort();
  return {
    total: ids.size, estudadas: doGrupo.length, firmes: doGrupo.filter(item => item.caixa >= CAIXA_FIRME).length,
    paraRevisar, novas: ids.size - doGrupo.length, proxima: paraRevisar ? null : futuras[0] ?? null,
  };
}

/** A carta do registro, para a tela; nulo se a carta não existir mais. */
export const cartaDoEstudo = (item: EstudoDaCarta): Carta | undefined => cartaPorId(item.carta);
