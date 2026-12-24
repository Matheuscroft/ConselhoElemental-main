/**
 * Órbitas (ADR-013): o que o mapa e a leitura precisam saber de cada astro numa data. A direção vista da Terra, o signo e
 * o retrógrado saem das mesmas funções do Céu de hoje (`astros.ts`); aqui só se acrescenta distância, o lugar em volta
 * do Sol, os trechos retrógrados e o resto do que a tela lê. Calculado no aparelho. Nada daqui toca pontos.
 */
import {
  Body, Constellation, EquatorFromVector, GeoVector, HelioVector, KM_PER_AU, MoonPhase, NextLunarApsis, RotateVector,
  Rotation_EQJ_ECT, SearchLunarApsis,
} from 'astronomy-engine';
import { ASTROS, longitudeDe, velocidadeDe, type AstroId } from './astros';
import { diferenca, indiceDoSigno } from './zodiaco';

const DIA_MS = 86_400_000;
export const ANO_MS = 365.25 * DIA_MS;
export { KM_PER_AU };

/** O intervalo de datas que a tela aceita. */
export const DATA_MINIMA = Date.UTC(1800, 0, 2, 12);
export const DATA_MAXIMA = Date.UTC(2200, 11, 30, 12);
export const dentroDoIntervalo = (ms: number): number => Math.min(DATA_MAXIMA, Math.max(DATA_MINIMA, ms));

export const corpoDo = (id: AstroId): Body => ASTROS.find(astro => astro.id === id)!.corpo;

/** Os que têm retrógrado: o Sol e a Lua nunca andam para trás. */
export const PLANETAS: readonly AstroId[] = ['mercurio', 'venus', 'marte', 'jupiter', 'saturno', 'urano', 'netuno', 'plutao'];
export const temRetrogrado = (id: AstroId): boolean => PLANETAS.includes(id);

/** Direção (longitude tropical) e distância, em unidades astronômicas, vistas da Terra. */
export function vistoDaTerra(id: AstroId, ms: number): { longitude: number; distancia: number } {
  const quando = new Date(ms);
  return { longitude: longitudeDe(corpoDo(id), quando), distancia: GeoVector(corpoDo(id), quando, true).Length() };
}
export const estaRetrogradoEm = (id: AstroId, ms: number): boolean => temRetrogrado(id) && velocidadeDe(corpoDo(id), new Date(ms)) < 0;

const AMOSTRAS = new Map<string, { longitude: number; distancia: number }>();
/** O mesmo que `vistoDaTerra`, numa grade fixa de dias e guardado: os caminhos se refazem sem recalcular. */
export function amostra(id: AstroId, indice: number, passoDias: number) {
  const chave = `${id}|${passoDias}|${indice}`;
  let achada = AMOSTRAS.get(chave);
  if (!achada) {
    if (AMOSTRAS.size > 60_000) AMOSTRAS.clear();
    AMOSTRAS.set(chave, achada = vistoDaTerra(id, indice * passoDias * DIA_MS));
  }
  return achada;
}

/* ---------- Em volta do Sol ---------- */

export type CorpoEmOrbita = AstroId | 'terra';
export interface NoSol { x: number; y: number; distancia: number }

// Um eixo só para todas as datas (a eclíptica de dezembro de 2026): com o eixo da data, as órbitas não fechariam.
const EIXO_FIXO = Rotation_EQJ_ECT(new Date(Date.UTC(2026, 11, 16)));

export function emVoltaDoSol(id: CorpoEmOrbita, ms: number): NoSol {
  const corpo = id === 'terra' ? Body.Earth : corpoDo(id);
  const v = RotateVector(EIXO_FIXO, HelioVector(corpo, new Date(ms)));
  return { x: v.x, y: v.y, distancia: v.Length() };
}

/** Dias de uma volta em torno do Sol; a Lua, em torno da Terra. */
export const VOLTA_EM_DIAS: Record<Exclude<CorpoEmOrbita, 'sol'>, number> = {
  terra: 365.256, lua: 27.322, mercurio: 87.969, venus: 224.701, marte: 686.98, jupiter: 4332.59,
  saturno: 10759.22, urano: 30688.5, netuno: 60182, plutao: 90560,
};

const ORBITAS = new Map<string, { pontos: NoSol[]; maximo: number }>();
/** Uma volta inteira, em 240 pontos, ao redor da data de referência do eixo. */
export function orbitaDe(id: Exclude<CorpoEmOrbita, 'sol' | 'lua'>) {
  let orbita = ORBITAS.get(id);
  if (!orbita) {
    const meio = Date.UTC(2026, 11, 16);
    const pontos = Array.from({ length: 241 }, (_, i) => emVoltaDoSol(id, meio + (i / 240 - .5) * VOLTA_EM_DIAS[id] * DIA_MS));
    ORBITAS.set(id, orbita = { pontos, maximo: Math.max(...pontos.map(p => p.distancia)) });
  }
  return orbita;
}

/* ---------- Retrógrados e signos ---------- */

export interface Trecho { retrogrado: boolean; de: number; ate: number }

/** O instante em que a resposta muda, entre `a` (ainda `antes`) e `b`, com folga de um segundo: o horário mostrado é o mesmo a qualquer hora em que se olhe. */
function virada<T>(pergunta: (ms: number) => T, antes: T, a: number, b: number): number {
  while (b - a > 1_000) {
    const meio = (a + b) / 2;
    if (pergunta(meio) === antes) a = meio; else b = meio;
  }
  return (a + b) / 2;
}

const TRECHOS = new Map<AstroId, Trecho[]>();
/** O trecho direto ou retrógrado que contém o instante, com o começo e o fim. */
export function trechoDe(id: AstroId, ms: number): Trecho {
  let guardados = TRECHOS.get(id);
  if (!guardados) TRECHOS.set(id, guardados = []);
  const achado = guardados.find(t => ms >= t.de && ms < t.ate);
  if (achado) return achado;
  const pergunta = (x: number) => estaRetrogradoEm(id, x);
  const retrogrado = pergunta(ms);
  // Nenhum retrógrado dura menos que o passo, e nenhum trecho direto passa de dois anos e meio.
  const passo = (id === 'mercurio' ? 3 : 6) * DIA_MS;
  let a = ms;
  let b = ms;
  for (let i = 0; i < 300 && pergunta(a) === retrogrado; i += 1) a -= passo;
  for (let i = 0; i < 300 && pergunta(b) === retrogrado; i += 1) b += passo;
  const trecho = { retrogrado, de: virada(pergunta, !retrogrado, a, a + passo), ate: virada(pergunta, retrogrado, b - passo, b) };
  if (guardados.length > 400) guardados.length = 0;
  guardados.push(trecho);
  return trecho;
}

/** Os períodos retrógrados que tocam o intervalo, inteiros. */
export function retrogradosEntre(id: AstroId, de: number, ate: number): Trecho[] {
  if (!temRetrogrado(id)) return [];
  const achados: Trecho[] = [];
  for (let x = de, i = 0; x < ate && i < 200; i += 1) {
    const trecho = trechoDe(id, x);
    if (trecho.retrogrado) achados.push(trecho);
    x = trecho.ate + 3_600_000;
  }
  return achados;
}

/** O retrógrado em curso, ou o próximo. */
export function retrogradoDaVez(id: AstroId, ms: number): Trecho | null {
  if (!temRetrogrado(id)) return null;
  const trecho = trechoDe(id, ms);
  return trecho.retrogrado ? trecho : trechoDe(id, trecho.ate + DIA_MS);
}

export interface Mudanca { quando: number; signo: number }
const MUDANCAS = new Map<AstroId, Mudanca & { desde: number }>();
/** A próxima vez em que o astro muda de signo, para a frente ou voltando. */
export function proximaMudancaDeSigno(id: AstroId, ms: number): Mudanca {
  const guardada = MUDANCAS.get(id);
  if (guardada && ms >= guardada.desde && ms < guardada.quando) return guardada;
  const signo = (x: number) => indiceDoSigno(longitudeDe(corpoDo(id), new Date(x)));
  const atual = signo(ms);
  const passo = (id === 'lua' ? .25 : id === 'sol' || id === 'mercurio' || id === 'venus' ? 1 : 5) * DIA_MS;
  let b = ms;
  for (let i = 0; i < 3000 && signo(b) === atual; i += 1) b += passo;
  const quando = virada(signo, atual, b - passo, b);
  const mudanca = { quando, signo: signo(quando + 600_000), desde: ms };
  MUDANCAS.set(id, mudanca);
  return mudanca;
}

/* ---------- Constelação ---------- */

const CONSTELACOES: Record<string, string> = {
  Ari: 'Áries', Tau: 'Touro', Gem: 'Gêmeos', Cnc: 'Câncer', Leo: 'Leão', Vir: 'Virgem', Lib: 'Libra', Sco: 'Escorpião',
  Oph: 'Ofiúco', Sgr: 'Sagitário', Cap: 'Capricórnio', Aqr: 'Aquário', Psc: 'Peixes', Cet: 'Baleia', Ori: 'Órion',
  Sex: 'Sextante', Crv: 'Corvo', Crt: 'Taça', Aur: 'Cocheiro', Peg: 'Pégaso', Sct: 'Escudo', Hya: 'Hidra',
  Com: 'Cabeleira de Berenice', Boo: 'Boieiro', Ser: 'Serpente', Mic: 'Microscópio', PsA: 'Peixe Austral',
  Eri: 'Erídano', LMi: 'Leão Menor', CMi: 'Cão Menor', Aql: 'Águia', Lyn: 'Lince',
};
/** O desenho de estrelas que está atrás do astro, que não é o mesmo que o signo. */
export function constelacaoDe(id: AstroId, ms: number): string {
  const { ra, dec } = EquatorFromVector(GeoVector(corpoDo(id), new Date(ms), true));
  const { symbol, name } = Constellation(ra, dec);
  return CONSTELACOES[symbol] ?? name;
}

/* ---------- A Lua ---------- */

/** Graus entre a Lua e o Sol vistos daqui: 0 na nova, 180 na cheia. */
export const elongacaoDaLua = (ms: number): number => MoonPhase(new Date(ms));

export function ondeALua(elongacao: number): string {
  const e = ((elongacao % 360) + 360) % 360;
  if (e < 15 || e > 345) return 'Na frente da Terra, entre ela e o Sol';
  if (Math.abs(diferenca(e, 180)) < 15) return 'Atrás da Terra, do lado oposto ao Sol';
  if (Math.abs(diferenca(e, 90)) < 15) return 'De lado, a caminho de trás da Terra';
  if (Math.abs(diferenca(e, 270)) < 15) return 'De lado, voltando para a frente da Terra';
  return e < 90 ? 'Saindo da frente da Terra' : e < 180 ? 'Indo para trás da Terra' : e < 270 ? 'Saindo de trás da Terra' : 'Voltando para a frente da Terra';
}

/** O próximo ponto mais perto e o próximo mais longe da Terra, na ordem em que vêm. */
export function apsidesDaLua(ms: number): { maisLonge: boolean; quando: number; km: number }[] {
  const primeira = SearchLunarApsis(new Date(ms));
  return [primeira, NextLunarApsis(primeira)].map(a => ({ maisLonge: a.kind === 1, quando: a.time.date.getTime(), km: a.dist_km }));
}
