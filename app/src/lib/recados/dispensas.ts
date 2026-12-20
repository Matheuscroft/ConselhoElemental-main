/**
 * Dispensar e "mais tarde" dos Recados (ADR-023): o que fica gravado em `user.recados`, lido sem confiar no que veio.
 * Um mapa id → volta deixa dois aparelhos dispensarem recados diferentes sem que um apague o outro. Puro.
 */
import { MODULOS_DE_RECADO, type ModuloDeRecado, type Recado, type RecadosGravados, type Volta } from './tipos';

const MODULOS = new Set<string>(MODULOS_DE_RECADO.map(modulo => modulo.id));
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const DIA = /^\d{4}-\d{2}-\d{2}$/;
/** Um recado não fica dispensado por mais de um ano: o mapa não cresce para sempre com algo que nunca volta. */
const MAX_MS = 366 * 86_400_000;

const objeto = (valor: unknown): valor is Record<string, unknown> => !!valor && typeof valor === 'object' && !Array.isArray(valor);

export const recadosPadrao = (): RecadosGravados => ({ dispensados: {}, desligados: [], nomes: true });

/** Lê o gravado sem confiar nele: o que não tem a forma certa vira o padrão. */
export function lerRecados(bruto: unknown): RecadosGravados {
  if (!objeto(bruto)) return recadosPadrao();
  const dispensados: Record<string, string> = {};
  if (objeto(bruto.dispensados)) {
    for (const [id, volta] of Object.entries(bruto.dispensados)) {
      if (id && id.length <= 300 && typeof volta === 'string' && ISO.test(volta)) dispensados[id] = volta;
    }
  }
  const desligados = Array.isArray(bruto.desligados)
    ? [...new Set(bruto.desligados.filter((id): id is ModuloDeRecado => typeof id === 'string' && MODULOS.has(id)))]
    : [];
  return { dispensados, desligados, nomes: bruto.nomes !== false };
}

/** O começo (meia-noite local) de um dia `AAAA-MM-DD`. */
const comecoDe = (chave: string) => { const [a, m, d] = chave.split('-').map(Number); return new Date(a, m - 1, d, 0, 0, 0, 0); };

/** O instante em que um recado dispensado agora volta. */
export function instanteDaVolta(volta: Volta, agora: Date): Date {
  let quando: Date;
  if ('horas' in volta) quando = new Date(agora.getTime() + Math.max(0, volta.horas) * 3_600_000);
  else if ('dias' in volta) quando = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + Math.max(1, Math.round(volta.dias)), 0, 0, 0, 0);
  else quando = DIA.test(volta.ate) ? comecoDe(volta.ate) : new Date(agora.getTime() + 86_400_000);
  // Nunca antes de agora nem depois do teto.
  return new Date(Math.min(Math.max(quando.getTime(), agora.getTime()), agora.getTime() + MAX_MS));
}

/** Tira as dispensas que já venceram. */
export function limpar(gravado: RecadosGravados, agora: Date): RecadosGravados {
  const agoraIso = agora.toISOString();
  const dispensados = Object.fromEntries(Object.entries(gravado.dispensados).filter(([, volta]) => volta > agoraIso));
  return Object.keys(dispensados).length === Object.keys(gravado.dispensados).length ? gravado : { ...gravado, dispensados };
}

/** Dispensa ou deixa para mais tarde: grava a volta do recado e, de quebra, limpa o que já venceu. */
export function guardarDispensa(gravado: RecadosGravados, recado: Pick<Recado, 'id' | 'dispensar' | 'maisTarde'>, como: 'dispensar' | 'maisTarde', agora: Date): RecadosGravados {
  const limpo = limpar(gravado, agora);
  return { ...limpo, dispensados: { ...limpo.dispensados, [recado.id]: instanteDaVolta(como === 'dispensar' ? recado.dispensar : recado.maisTarde, agora).toISOString() } };
}

export const estaDispensado = (gravado: RecadosGravados, id: string, agora: Date) => {
  const volta = gravado.dispensados[id];
  return !!volta && volta > agora.toISOString();
};

export function mudarModulo(gravado: RecadosGravados, modulo: ModuloDeRecado, ligado: boolean): RecadosGravados {
  const desligados = ligado ? gravado.desligados.filter(id => id !== modulo) : [...new Set([...gravado.desligados, modulo])];
  return { ...gravado, desligados };
}
