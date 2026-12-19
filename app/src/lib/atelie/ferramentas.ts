/**
 * Ferramentas do Ateliê (ADR-022, fase 4): contas puras do metrônomo, do afinador, do cronômetro de prática com blocos e do
 * timer de croqui. Sem som, relógio nem rede: as telas ligam isso ao navegador. Nada daqui paga; o cronômetro só preenche a sessão.
 */
import type { TipoDeSessao } from './tipos';

// ---------- metrônomo ----------
export const BPM_MINIMO = 30, BPM_MAXIMO = 300;
export const limitarBpm = (bpm: number) => Number.isFinite(bpm) ? Math.min(BPM_MAXIMO, Math.max(BPM_MINIMO, Math.round(bpm))) : 60;
/** Segundos entre dois tempos. */
export const intervaloDoTempo = (bpm: number) => 60 / limitarBpm(bpm);
/** O tempo 1 do compasso soa mais forte. `tempos` vai de 1 a 12. */
export const ehAcento = (indice: number, tempos: number) => indice % Math.max(1, Math.min(12, Math.round(tempos))) === 0;
/** O BPM de quem bate no botão: a média dos intervalos entre as batidas recentes (ms), ou `null` com menos de duas. */
export function bpmDasBatidas(instantes: readonly number[]): number | null {
  const recentes = instantes.slice(-5);
  if (recentes.length < 2) return null;
  const media = (recentes[recentes.length - 1] - recentes[0]) / (recentes.length - 1);
  return media > 0 ? limitarBpm(60000 / media) : null;
}

// ---------- afinador ----------
export const NOMES_DAS_NOTAS = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'] as const;
export interface NotaAfinada { nome: string; oitava: number; centavos: number; frequencia: number }
/** A nota mais próxima de uma frequência (Lá central em `la`, 440 Hz por padrão) e quantos centésimos de semitom faltam ou sobram. */
export function notaDaFrequencia(hz: number, la = 440): NotaAfinada | null {
  if (!(hz > 20) || !(hz < 5000) || !(la > 300) || !(la < 600)) return null;
  const semitons = 12 * Math.log2(hz / la) + 69;
  const perto = Math.round(semitons);
  return { nome: NOMES_DAS_NOTAS[((perto % 12) + 12) % 12], oitava: Math.floor(perto / 12) - 1, centavos: Math.round((semitons - perto) * 100), frequencia: hz };
}
/**
 * A frequência de um trecho do microfone, por autocorrelação (com a interpolação do pico). `null` em silêncio ou sem tom claro.
 * `amostras` são os valores de -1 a 1; precisa de pelo menos duas vezes o período mais longo (cerca de 2048 amostras a 44,1 kHz).
 */
export function detectarFrequencia(amostras: ArrayLike<number>, taxa: number, minimo = 60, maximo = 1500): number | null {
  const n = amostras.length;
  let energia = 0;
  for (let i = 0; i < n; i++) energia += amostras[i] * amostras[i];
  if (Math.sqrt(energia / n) < 0.01) return null;
  const menor = Math.floor(taxa / maximo), maior = Math.min(Math.ceil(taxa / minimo), Math.floor(n / 2));
  if (maior <= menor + 2) return null;
  const correlacao = new Float64Array(maior + 2);
  for (let atraso = 0; atraso <= maior + 1 && atraso < n; atraso++) {
    let soma = 0;
    for (let i = 0; i + atraso < n; i++) soma += amostras[i] * amostras[i + atraso];
    correlacao[atraso] = soma;
  }
  // Passa o primeiro declive (o pico do atraso zero) e procura o primeiro pico forte: evita pegar a oitava de baixo.
  let i = 1;
  while (i < maior && correlacao[i] > correlacao[i + 1]) i++;
  let melhor = -1, valor = 0;
  for (let atraso = Math.max(i, menor); atraso <= maior; atraso++) if (correlacao[atraso] > valor) { valor = correlacao[atraso]; melhor = atraso; }
  if (melhor < 0 || valor < 0.3 * correlacao[0]) return null;
  const limite = valor * 0.9;
  for (let atraso = Math.max(i, menor); atraso <= maior; atraso++) {
    if (correlacao[atraso] >= limite && correlacao[atraso] >= correlacao[atraso - 1] && correlacao[atraso] >= correlacao[atraso + 1]) { melhor = atraso; break; }
  }
  const antes = correlacao[melhor - 1] ?? correlacao[melhor], depois = correlacao[melhor + 1] ?? correlacao[melhor];
  const divisor = antes - 2 * correlacao[melhor] + depois;
  const deslocamento = divisor === 0 ? 0 : 0.5 * (antes - depois) / divisor;
  return taxa / (melhor + deslocamento);
}

// ---------- cronômetro de prática com blocos ----------
export interface Bloco { nome: string; minutos: number }
export const TIPO_DO_CRONOMETRO: TipoDeSessao = 'pratica';
/** Os blocos de uma prática; nome vazio vira "Bloco n" e minutos fora de 1 a 240 são ignorados. */
export function blocosValidos(blocos: readonly Bloco[]): Bloco[] {
  return blocos.filter(bloco => Number.isFinite(bloco.minutos) && bloco.minutos >= 1 && bloco.minutos <= 240)
    .map((bloco, i) => ({ nome: bloco.nome.trim().slice(0, 60) || `Bloco ${i + 1}`, minutos: Math.round(bloco.minutos) }));
}
export const totalDosBlocos = (blocos: readonly Bloco[]) => blocos.reduce((soma, bloco) => soma + bloco.minutos, 0);
/** Em qual bloco está o relógio depois de `segundos` de prática, e quanto falta nele. `null` quando a lista acabou. */
export function blocoAtual(blocos: readonly Bloco[], segundos: number): { indice: number; faltam: number } | null {
  let acumulado = 0;
  for (let indice = 0; indice < blocos.length; indice++) {
    acumulado += blocos[indice].minutos * 60;
    if (segundos < acumulado) return { indice, faltam: acumulado - segundos };
  }
  return null;
}
/** Minutos inteiros de uma prática (arredonda para cima a partir de 30 s), para preencher a sessão. */
export const minutosDaPratica = (segundos: number) => Math.max(0, Math.round(segundos / 60));

// ---------- croqui ----------
export const POSES_DO_CROQUI = [30, 60, 300] as const;
export type PoseDoCroqui = typeof POSES_DO_CROQUI[number];
/** O plano de uma sessão de croqui: quantas poses de quantos segundos e o tempo total. Poses entre 1 e 60. */
export function planoDoCroqui(pose: PoseDoCroqui, quantidade: number): { poses: number; segundosPorPose: number; totalSegundos: number } {
  const poses = Number.isFinite(quantidade) ? Math.min(60, Math.max(1, Math.round(quantidade))) : 1;
  const segundosPorPose = POSES_DO_CROQUI.includes(pose) ? pose : POSES_DO_CROQUI[0];
  return { poses, segundosPorPose, totalSegundos: poses * segundosPorPose };
}
/** A pose em que o relógio está depois de `segundos`, quanto falta nela e se a sessão acabou. */
export function poseAtual(plano: { poses: number; segundosPorPose: number }, segundos: number): { numero: number; faltam: number; acabou: boolean } {
  const total = plano.poses * plano.segundosPorPose;
  if (segundos >= total) return { numero: plano.poses, faltam: 0, acabou: true };
  const numero = Math.floor(segundos / plano.segundosPorPose) + 1;
  return { numero, faltam: numero * plano.segundosPorPose - segundos, acabou: false };
}

/** Quais ferramentas servem a cada tipo de arte. O cronômetro serve a todos. */
export function ferramentasDoTipo(tipoDeArte: string): readonly ('metronomo' | 'afinador' | 'cronometro' | 'croqui')[] {
  if (tipoDeArte === 'instrumento' || tipoDeArte === 'canto') return ['metronomo', 'afinador', 'cronometro'];
  if (tipoDeArte === 'danca') return ['metronomo', 'cronometro'];
  if (tipoDeArte === 'desenho' || tipoDeArte === 'pintura') return ['croqui', 'cronometro'];
  return ['cronometro'];
}
