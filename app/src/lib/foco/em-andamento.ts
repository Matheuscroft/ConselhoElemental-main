/**
 * A fila da barra de foco: que tempos em andamento ela mostra, e em que ordem. Só decide o que aparece; nada aqui conta, paga ou grava.
 */
export interface NaFila { chave: string; correndo: boolean }
export interface Candidato extends NaFila { /** Aparece mesmo parado (o cronômetro dos Ciclos e dos Rituais, como sempre). */ sempre?: boolean }

/**
 * O que começa a correr vai para a frente. O que é pausado fica onde está, para poder ser retomado ali mesmo. O que já estava
 * parado quando o app abriu não entra: o tempo dele segue guardado no módulo. Devolve a mesma fila quando nada mudou.
 */
export function proximaFila(fila: readonly NaFila[], agora: readonly Candidato[]): readonly NaFila[] {
  const antes = new Map(fila.map(item => [item.chave, item.correndo])), atual = new Map(agora.map(item => [item.chave, item]));
  const chegando = agora.filter(item => item.correndo ? antes.get(item.chave) !== true : !!item.sempre && !antes.has(item.chave)).map(({ chave, correndo }) => ({ chave, correndo }));
  const novas = new Set(chegando.map(item => item.chave));
  const ficam = fila.filter(item => atual.has(item.chave) && !novas.has(item.chave)).map(item => ({ chave: item.chave, correndo: atual.get(item.chave)!.correndo }));
  const proxima = [...chegando, ...ficam];
  return proxima.length === fila.length && proxima.every((item, i) => item.chave === fila[i].chave && item.correndo === fila[i].correndo) ? fila : proxima;
}

/** Tirar da barra um tempo parado: ele volta quando for retomado. */
export const tirarDaFila = (fila: readonly NaFila[], chave: string): readonly NaFila[] => fila.filter(item => item.chave !== chave);
