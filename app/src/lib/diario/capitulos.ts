import { CARTAS, type CartaDoConselho } from './cartas.ts';
import { diarioVazio, type DiarioLocal } from './armazenamento.ts';
import { CAPITULO_IDS, type CapituloId, type EstadoDoCapitulo, type ProvaId, type VozId } from './ids.ts';
import { PROVAS, type AcaoLida, type EstadoDoDiario, type HabitoLido } from './provas.ts';
/** Same rule as `completionDay` in `@/lib/cycles/completion-day` (kept here: this module has no runtime imports).
 * A completion counts for its stored calendar day (`dateKey`); older ones are read by their instant. */
const completionDay = (c: { completionDate: Date | string | number; dateKey?: string | null }): Date => {
  const m = typeof c.dateKey === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(c.dateKey) : null;
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(c.completionDate);
};

export interface DefinicaoDeCapitulo {
  readonly id: CapituloId;
  readonly titulo: string;
  readonly subtitulo: string;
  readonly voz: VozId;
}

export const CAPITULOS: readonly DefinicaoDeCapitulo[] = [
  { id: 'despertar', titulo: 'Despertar', subtitulo: 'Entrar e escolher suas áreas', voz: 'agua' },
  { id: 'ritual', titulo: 'Primeiro encargo', subtitulo: 'Concluir um encargo e ver seus elementos', voz: 'fogo' },
  { id: 'ciclo', titulo: 'Primeiro ciclo', subtitulo: 'Criar um hábito e fazê-lo voltar', voz: 'terra' },
  { id: 'trilha', titulo: 'Primeira trilha', subtitulo: 'Dividir um objetivo em passos', voz: 'ar' },
  { id: 'grimorio', titulo: 'Seu Grimório', subtitulo: 'Ver quem você está se tornando', voz: 'conselho' },
];

/**
 * Decisão do Fábio: quem já tem histórico vê tudo selado, em silêncio.
 * Se um dia o selo da conta antiga passar a valer só pelo que o estado cumpre, é só trocar aqui.
 */
export const SELAR_TUDO_NA_CONTA_ANTIGA = true;

export interface ProvaDerivada {
  id: ProvaId;
  titulo: string;
  objetivo: string;
  feita: boolean;
  /** A condição já é verdadeira, mas o capítulo ainda não abriu: ela sela junto quando abrir. */
  guardada: boolean;
  andamento?: { atual: number; total: number };
}

export interface CapituloDerivado {
  id: CapituloId;
  titulo: string;
  subtitulo: string;
  voz: VozId;
  estado: EstadoDoCapitulo;
  provas: ProvaDerivada[];
  feitas: number;
  total: number;
}

export interface CartaDerivada extends CartaDoConselho { recebida: boolean }

export interface DiarioDerivado {
  capitulos: CapituloDerivado[];
  /** O capítulo aberto, ou null quando os cinco estão selados. */
  atual: CapituloId | null;
  /** 1 a 5; é 5 quando tudo está selado. */
  numeroAtual: number;
  feitas: number;
  total: number;
  cartas: CartaDerivada[];
  contaAntiga: boolean;
  /** O que deve ficar guardado neste aparelho depois desta leitura. */
  local: DiarioLocal;
  mudou: boolean;
}

const ehData = (v: Date | string | null | undefined): Date | null => {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

const inicioDoDia = (d: Date): number => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Existe alguma conclusão anterior a hoje? Esse é o sinal de uma conta que já vinha sendo usada. */
export function temHistorico(estado: Pick<EstadoDoDiario, 'habitos' | 'acoes'>, agora: Date): boolean {
  const hoje = inicioDoDia(agora);
  const antes = (v: Date | string | null | undefined) => { const d = ehData(v); return d !== null && d.getTime() < hoje; };
  const deHabito = (h: HabitoLido) => (h.completions ?? []).some((c) => antes(completionDay(c)));
  const deAcao = (a: AcaoLida) => a.isCompleted !== false && antes(a.completedAt);
  return estado.habitos.some(deHabito) || estado.acoes.some(deAcao);
}

/**
 * Lê o estado da conta e devolve os cinco capítulos. Função pura: não escreve em nada.
 * Os capítulos abrem em sequência; as provas de um capítulo aberto selam em qualquer ordem.
 */
export function derivarDiario(estado: EstadoDoDiario, local: DiarioLocal = diarioVazio(), agora: Date = new Date()): DiarioDerivado {
  const contaAntiga = local.antiga === true || (local.primeiraCarga === undefined && temHistorico(estado, agora));
  const comVisitas: EstadoDoDiario = { ...estado, visitas: { ...local.visitas, ...estado.visitas } };

  // Condição verdadeira agora, ou selo que já ficou guardado neste aparelho (o selo é permanente).
  const cumpridaPorEstado = new Map<ProvaId, boolean>();
  for (const p of PROVAS) cumpridaPorEstado.set(p.id, p.cumprida(comVisitas));
  const bruta = (id: ProvaId) => Boolean(cumpridaPorEstado.get(id) || local.provas[id]?.selada);

  // Precedência: uma prova de capítulo posterior, cumprida pelo estado da conta, sela em silêncio as de visita dos anteriores.
  const indiceDe = (c: CapituloId) => CAPITULO_IDS.indexOf(c);
  const ultimaPorEstado = PROVAS.reduce((m, p) => (!p.visita && cumpridaPorEstado.get(p.id) ? Math.max(m, indiceDe(p.capitulo)) : m), -1);
  const cumprida = (p: (typeof PROVAS)[number]) =>
    (SELAR_TUDO_NA_CONTA_ANTIGA && contaAntiga) || bruta(p.id) || (p.visita && indiceDe(p.capitulo) < ultimaPorEstado);

  let anteriorSelado = true;
  const capitulos: CapituloDerivado[] = CAPITULOS.map((def) => {
    const definidas = PROVAS.filter((p) => p.capitulo === def.id);
    const todasFeitas = definidas.every(cumprida);
    const selado = anteriorSelado && todasFeitas;
    const aberto = anteriorSelado && !todasFeitas;
    const estadoDoCapitulo: EstadoDoCapitulo = selado ? 'selado' : aberto ? 'aberto' : 'adormecido';
    anteriorSelado = selado;
    const provas = definidas.map((p): ProvaDerivada => {
      const feita = estadoDoCapitulo !== 'adormecido' && cumprida(p);
      const guardada = estadoDoCapitulo === 'adormecido' && cumprida(p);
      const andamento = !feita && !guardada ? p.andamento?.(comVisitas) ?? undefined : undefined;
      return { id: p.id, titulo: p.titulo, objetivo: p.objetivo, feita, guardada, ...(andamento ? { andamento } : {}) };
    });
    return { id: def.id, titulo: def.titulo, subtitulo: def.subtitulo, voz: def.voz, estado: estadoDoCapitulo, provas, feitas: provas.filter((p) => p.feita).length, total: provas.length };
  });

  const atualIndice = capitulos.findIndex((c) => c.estado === 'aberto');
  const stamp = agora.toISOString();
  const novo: DiarioLocal = {
    versao: 1,
    primeiraCarga: local.primeiraCarga ?? stamp,
    ...(contaAntiga ? { antiga: true as const } : {}),
    capitulos: { ...local.capitulos },
    provas: { ...local.provas },
    visitas: { ...local.visitas },
    ...(local.primeiroRitual ? { primeiroRitual: { ...local.primeiroRitual } } : {}),
  };
  for (const c of capitulos) {
    for (const p of c.provas) if (p.feita && !novo.provas[p.id]?.selada) novo.provas[p.id] = { selada: stamp, ...(contaAntiga ? { celebrada: true as const } : {}) };
    if (c.estado === 'selado' && !novo.capitulos[c.id]?.selado) novo.capitulos[c.id] = { selado: stamp };
  }

  return {
    capitulos,
    atual: atualIndice === -1 ? null : capitulos[atualIndice].id,
    numeroAtual: atualIndice === -1 ? CAPITULOS.length : atualIndice + 1,
    feitas: capitulos.reduce((n, c) => n + c.feitas, 0),
    total: capitulos.reduce((n, c) => n + c.total, 0),
    cartas: CARTAS.map((c) => ({ ...c, recebida: capitulos.find((x) => x.id === c.capitulo)?.estado === 'selado' })),
    contaAntiga,
    local: novo,
    mudou: JSON.stringify(novo) !== JSON.stringify(local),
  };
}
