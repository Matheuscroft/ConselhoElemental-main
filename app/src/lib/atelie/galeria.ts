/**
 * A galeria das obras e o caderno de ideias (ADR-022, 25/12/2026). Nada aqui paga: são leituras do que já está guardado. A capa
 * desenhada sai do próprio id da obra, então é sempre a mesma em qualquer aparelho e não ocupa espaço. Puro.
 */
import { midiasDe, obrasDe, type Ideia, type ItemDoAtelie, type Midia, type Obra, type RegistroDoAtelie, type SituacaoDaObra } from './tipos';

/** O que está em andamento vem primeiro; o que foi guardado, por último. */
const ORDEM: readonly SituacaoDaObra[] = ['aprendendo', 'pronto', 'repertorio', 'quero', 'aposentado'];

export interface Quadro {
  obra: Obra; /** A foto mais recente do trabalho, se houver. */ foto?: Midia;
  minutos: number; sessoes: number; ultima?: string;
}
export function quadrosDe(itens: readonly ItemDoAtelie[], registros: readonly RegistroDoAtelie[], arteId: string): Quadro[] {
  return obrasDe(itens, arteId).map(obra => {
    const sessoes = registros.filter(item => item.obraId === obra.id);
    return {
      obra, foto: midiasDe(itens, obra.id).filter(item => item.tipo === 'foto').at(-1),
      minutos: sessoes.reduce((soma, item) => soma + item.minutos, 0), sessoes: sessoes.length, ultima: sessoes.map(item => item.dia).sort().at(-1),
    };
  }).sort((a, b) => ORDEM.indexOf(a.obra.situacao) - ORDEM.indexOf(b.obra.situacao) || (b.ultima ?? '').localeCompare(a.ultima ?? '') || a.obra.titulo.localeCompare(b.obra.titulo, 'pt-BR'));
}

/** Números de 0 a 1, sempre os mesmos para o mesmo texto. */
export function sorteioDe(semente: string): () => number {
  let estado = 2166136261;
  for (const letra of semente) estado = Math.imul(estado ^ letra.charCodeAt(0), 16777619) >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface NotaDoCaderno { ideia: Ideia; /** A obra a que a ideia está ligada. */ obra?: Obra }
/** As ideias da arte e das obras dela: as fixadas no alto, depois as mais novas. */
export function cadernoDe(itens: readonly ItemDoAtelie[], arteId: string): NotaDoCaderno[] {
  const obras = new Map(obrasDe(itens, arteId).map(obra => [obra.id, obra]));
  return itens.filter((item): item is Ideia => item.kind === 'ideia' && (item.paiId === arteId || obras.has(item.paiId)))
    .map((ideia, ordem) => ({ ideia, ordem }))
    .sort((a, b) => Number(!!b.ideia.fixada) - Number(!!a.ideia.fixada) || b.ideia.dia.localeCompare(a.ideia.dia) || b.ordem - a.ordem)
    .map(({ ideia }) => { const obra = obras.get(ideia.paiId); return obra ? { ideia, obra } : { ideia }; });
}
/** O título sugerido quando a ideia vira obra: a primeira linha, cortada numa palavra inteira. */
export function tituloDaIdeia(texto: string): string {
  const linha = texto.trim().split('\n')[0].trim();
  if (linha.length <= 60) return linha.replace(/[.,;:]+$/, '');
  const corte = linha.slice(0, 60), espaco = corte.lastIndexOf(' ');
  return (espaco > 20 ? corte.slice(0, espaco) : corte).replace(/[.,;:]+$/, '');
}
