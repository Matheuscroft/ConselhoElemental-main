/**
 * A agenda de avisos do aparelho: junta os instantes de todos os módulos numa lista só, porque cada envio troca a anterior.
 *
 * A rota de cada aviso (qual tela abrir ao tocar) NÃO vai ao servidor: fica no armazenamento deste aparelho, onde o
 * service worker a lê na hora do aviso. O servidor continua recebendo só instantes. Puro.
 */
import type { AvisoDePush } from './avisos';

/** Três dias de avisos de todos os módulos; o servidor aceita bem mais que isto por pessoa. */
export const MAX_NA_AGENDA = 96;
/** Onde vai parar o toque quando dois módulos avisam no mesmo minuto. */
export const ROTA_COMUM = '/santuario';

export interface FonteDeAvisos { rota: string; avisos: readonly AvisoDePush[] }
export interface Agenda { avisos: AvisoDePush[]; /** instante → tela; só neste aparelho. */ rotas: Record<string, string> }

export function montarAgenda(fontes: readonly FonteDeAvisos[], maximo = MAX_NA_AGENDA): Agenda {
  const rotas = new Map<string, string>();
  for (const { rota, avisos } of fontes) for (const { disparaEm } of avisos) {
    const atual = rotas.get(disparaEm);
    rotas.set(disparaEm, atual === undefined || atual === rota ? rota : ROTA_COMUM);
  }
  const escolhidos = [...rotas].sort(([a], [b]) => a.localeCompare(b)).slice(0, maximo);
  return { avisos: escolhidos.map(([disparaEm]) => ({ disparaEm })), rotas: Object.fromEntries(escolhidos) };
}

/** O cache que o aparelho e o service worker dividem (o nome também está em `service-worker-source.ts`). */
const CACHE = 'ce-avisos-v1', ENDERECO = '/__avisos';
export async function guardarRotas(rotas: Agenda['rotas']): Promise<void> {
  try { await (await caches.open(CACHE)).put(ENDERECO, new Response(JSON.stringify(rotas), { headers: { 'Content-Type': 'application/json' } })); }
  catch { /* sem o cache, o toque abre o Santuário */ }
}
export async function esquecerRotas(): Promise<void> { try { await caches.delete(CACHE); } catch { /* nada guardado */ } }
