/**
 * A leitura dos chakras (ADR-017). Funções puras: estado de cada chakra, foco, comparação e conferência do que veio
 * guardado. Os limites são uma regra do app, não uma medida validada, e o valor do foco nunca aparece na tela.
 * Conteúdo íntimo: nada daqui vai para notificação, Santuário ou IA. Nada aqui pontua.
 */
import { IDS_DOS_CHAKRAS, type ChakraId } from './chakras';
import { FRASES, VERSAO_DAS_FRASES, idDaFrase } from './frases';

export const LIMITE_DA_NOTA = 2000;
export const ESTADOS = {
  recolhido: 'Recolhido',
  'em-fluxo': 'Em fluxo',
  intenso: 'Intenso',
  oscilando: 'Oscilando',
  'sem-sinal': 'Sem sinal claro',
} as const;
export type Estado = keyof typeof ESTADOS;
/** De 0 a 4; `null` é "Prefiro não responder". */
export type Resposta = number | null;
export type Respostas = Record<string, Resposta>;

export interface LeituraDosChakras {
  id: string;
  /** Dia local, `AAAA-MM-DD`. */
  dia: string;
  /** O instante em que foi concluída (ISO). */
  feitaEm: string;
  /** A versão das frases respondidas. */
  versao: string;
  respostas: Respostas;
  /** Cópia do resultado: mudar a regra ou um texto não reescreve leituras antigas. */
  estados: Record<ChakraId, Estado>;
  foco?: ChakraId;
  nota?: string;
}

/** A primeira regra que servir (tabela do ADR-017). */
export function estadoDe(falta: Resposta, equilibrio: Resposta, excesso: Resposta): Estado {
  if (falta === null || equilibrio === null || excesso === null) return 'sem-sinal';
  if (falta >= 3 && excesso >= 3) return 'oscilando';
  if (falta >= 3) return 'recolhido';
  if (excesso >= 3) return 'intenso';
  if (equilibrio >= 2) return 'em-fluxo';
  return 'sem-sinal';
}

const resposta = (respostas: Respostas, chakra: ChakraId, tipo: 'falta' | 'equilibrio' | 'excesso'): Resposta => respostas[idDaFrase(chakra, tipo)] ?? null;

export const estadosDe = (respostas: Respostas): Record<ChakraId, Estado> => Object.fromEntries(IDS_DOS_CHAKRAS.map(id =>
  [id, estadoDe(resposta(respostas, id, 'falta'), resposta(respostas, id, 'equilibrio'), resposta(respostas, id, 'excesso'))])) as Record<ChakraId, Estado>;

export const pedeCuidado = (estado: Estado): boolean => estado === 'recolhido' || estado === 'intenso' || estado === 'oscilando';

/** Um só: o maior `max(falta, excesso) − equilíbrio` entre os que pedem cuidado; no empate, o mais perto da raiz. */
export function sugerirFoco(respostas: Respostas): ChakraId | null {
  const estados = estadosDe(respostas);
  let foco: ChakraId | null = null, maior = -Infinity;
  for (const id of IDS_DOS_CHAKRAS) {
    if (!pedeCuidado(estados[id])) continue;
    const valor = Math.max(resposta(respostas, id, 'falta')!, resposta(respostas, id, 'excesso')!) - resposta(respostas, id, 'equilibrio')!;
    if (valor > maior) { foco = id; maior = valor; }
  }
  return foco;
}

/** Os gestos que a pessoa vê para o foco: um no recolhido e no intenso, os dois nos demais. */
export const gestosDoEstado = (estado: Estado): readonly ('recolhido' | 'intenso')[] =>
  estado === 'recolhido' ? ['recolhido'] : estado === 'intenso' ? ['intenso'] : ['recolhido', 'intenso'];

const respostaValida = (valor: unknown): valor is Resposta => valor === null || (Number.isInteger(valor) && (valor as number) >= 0 && (valor as number) <= 4);

/** Todas as 21 precisam de uma escolha, nem que seja "Prefiro não responder". */
export function concluirLeitura(entrada: { respostas: Respostas; nota?: string }, { id, dia, feitaEm }: { id: string; dia: string; feitaEm: string }): LeituraDosChakras {
  const respostas: Respostas = {};
  for (const frase of FRASES) {
    const valor = entrada.respostas[frase.id];
    if (valor === undefined) throw new Error('Ainda há frases sem resposta.');
    if (!respostaValida(valor)) throw new Error('Resposta inválida.');
    respostas[frase.id] = valor;
  }
  const nota = (entrada.nota ?? '').trim();
  if (nota.length > LIMITE_DA_NOTA) throw new Error(`A nota vai até ${LIMITE_DA_NOTA} caracteres.`);
  const foco = sugerirFoco(respostas);
  return { id, dia, feitaEm, versao: VERSAO_DAS_FRASES, respostas, estados: estadosDe(respostas), ...(foco ? { foco } : {}), ...(nota ? { nota } : {}) };
}

const objeto = (valor: unknown): valor is Record<string, unknown> => !!valor && typeof valor === 'object' && !Array.isArray(valor);
const ehChakra = (valor: unknown): valor is ChakraId => (IDS_DOS_CHAKRAS as readonly unknown[]).includes(valor);

function ehLeitura(item: unknown): item is LeituraDosChakras {
  // `tipo` marca o que não é leitura (práticas e notas das próximas fases): fica guardado e não aparece aqui.
  if (!objeto(item) || item.tipo !== undefined) return false;
  if (typeof item.id !== 'string' || !item.id || typeof item.versao !== 'string') return false;
  if (typeof item.dia !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.dia)) return false;
  if (typeof item.feitaEm !== 'string' || !Number.isFinite(Date.parse(item.feitaEm))) return false;
  if (!objeto(item.respostas) || !Object.values(item.respostas).every(respostaValida)) return false;
  const estados = item.estados;
  if (!objeto(estados) || !IDS_DOS_CHAKRAS.every(id => typeof estados[id] === 'string' && Object.hasOwn(ESTADOS, estados[id] as string))) return false;
  return (item.foco === undefined || ehChakra(item.foco)) && (item.nota === undefined || typeof item.nota === 'string');
}

/** O que a tela mostra: só leituras inteiras, da mais nova à mais antiga. O resto continua guardado como está. */
export const lerLeiturasDosChakras = (guardadas: unknown): LeituraDosChakras[] =>
  (Array.isArray(guardadas) ? guardadas : []).filter(ehLeitura).sort((a, b) => b.feitaEm.localeCompare(a.feitaEm) || b.id.localeCompare(a.id));

/** Chakra por chakra, o que era e o que é, sem dizer se melhorou. */
export const comparar = (nova: LeituraDosChakras, anterior: LeituraDosChakras) =>
  IDS_DOS_CHAKRAS.map(id => ({ chakra: id, antes: anterior.estados[id], agora: nova.estados[id] }));
