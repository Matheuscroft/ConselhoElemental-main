/**
 * Os relógios do Ateliê que ficam no aparelho: a sessão, o cronômetro de blocos e o croqui de cada arte, e o do estudo no Liceu. Fechar a janela ou o
 * app não perde o tempo. Nada aqui paga: quem paga é a sessão registrada.
 */
import { POSES_DO_CROQUI, type Bloco, type PoseDoCroqui } from './ferramentas';

export interface Relogio {
  /** Segundos já contados antes da última vez em que foi ligado. */ antes: number;
  /** Quando foi ligado; nulo quer dizer parado. */ desde: number | null;
  atividade?: string; /** A obra da sessão, se a pessoa escolheu uma. */ obra?: string; blocos?: Bloco[]; pose?: PoseDoCroqui; quantidade?: number;
}
export type Relogios = Readonly<Record<string, Relogio>>;
export type TipoDeRelogio = 'sessao' | 'blocos' | 'croqui';
export const chaveDoRelogio = (tipo: TipoDeRelogio, arteId: string) => `${tipo}:${arteId}`;
/** O relógio do estudo no Liceu é um só; a disciplina escolhida vai em `atividade`. */
export const RELOGIO_DE_ESTUDO = 'estudo:liceu';
/** A sessão, o estudo e os blocos viram minutos registrados; o croqui é só uma ferramenta e pode correr junto. */
const viraSessao = (chave: string) => !chave.startsWith('croqui:');

export const segundosDoRelogio = (relogio: Relogio | undefined, agora: number): number =>
  relogio ? relogio.antes + (relogio.desde === null ? 0 : Math.max(0, (agora - relogio.desde) / 1000)) : 0;

const parado = (relogio: Relogio, agora: number): Relogio => relogio.desde === null ? relogio : { ...relogio, antes: segundosDoRelogio(relogio, agora), desde: null };
export function pausarRelogio(todos: Relogios, chave: string, agora: number): Relogios {
  const relogio = todos[chave];
  return relogio && relogio.desde !== null ? { ...todos, [chave]: parado(relogio, agora) } : todos;
}
/** Ligar um relógio que vira sessão pausa os outros: o mesmo minuto não conta para duas artes, nem para uma arte e um curso. */
export function ligarRelogio(todos: Relogios, chave: string, agora: number): Relogios {
  if (todos[chave]?.desde != null) return todos;
  const resto = Object.fromEntries(Object.entries(todos).map(([outra, relogio]) => [outra, viraSessao(chave) && viraSessao(outra) ? parado(relogio, agora) : relogio]));
  return { ...resto, [chave]: { ...(todos[chave] ?? { antes: 0 }), desde: agora } };
}
export function apagarRelogio(todos: Relogios, chave: string): Relogios {
  if (!(chave in todos)) return todos;
  return Object.fromEntries(Object.entries(todos).filter(([outra]) => outra !== chave));
}

const numero = (valor: unknown): valor is number => typeof valor === 'number' && Number.isFinite(valor) && valor >= 0;
/** Lê o que estava guardado; o que não fizer sentido fica de fora. */
export function lerRelogios(texto: string | null): Relogios {
  let bruto: unknown;
  try { bruto = JSON.parse(texto ?? 'null'); } catch { return {}; }
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return {};
  const lidos: Record<string, Relogio> = {};
  for (const [chave, valor] of Object.entries(bruto as Record<string, Partial<Relogio> | null>)) {
    if (!/^(sessao|blocos|croqui|estudo):./.test(chave) || !valor || !numero(valor.antes) || !(valor.desde === null || numero(valor.desde))) continue;
    const blocos = Array.isArray(valor.blocos) ? valor.blocos.filter(bloco => typeof bloco?.nome === 'string' && numero(bloco?.minutos)).slice(0, 10) : [];
    lidos[chave] = {
      antes: valor.antes, desde: valor.desde, ...(typeof valor.atividade === 'string' ? { atividade: valor.atividade } : {}), ...(typeof valor.obra === 'string' && valor.obra ? { obra: valor.obra } : {}), ...(blocos.length ? { blocos } : {}),
      ...(POSES_DO_CROQUI.some(pose => pose === valor.pose) ? { pose: valor.pose } : {}), ...(numero(valor.quantidade) ? { quantidade: valor.quantidade } : {}),
    };
  }
  return lidos;
}
