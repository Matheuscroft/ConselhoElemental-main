/**
 * Maré, fase 2 (ADR-007): padrões lidos dos registros. Tudo puro e só leitura: nada aqui muda pontos, nada diagnostica e
 * nenhum cruzamento afirma causa ("coincide com", nunca "causa"). Cruzamento e Lua só aparecem com dias suficientes.
 */
import { EMOCOES, MOTIVOS, chaveDoDia, dataDaChave, faixaDaEnergia, regiaoDe, valorDoDia, type RegistroMare } from './registros';

/** Dias de registro mínimos de cada lado para um cruzamento ou uma fase da Lua aparecer: antes disso é acaso. */
export const MINIMO_DE_DIAS = 3;

export interface CelulaDoMes { dia: string; valor: number | null; registros: number; doMes: boolean }
/** O mês numa grade de semanas (domingo a sábado), com os dias de fora do mês marcados. `mes` vai de 0 a 11. */
export function mesDe(registros: readonly RegistroMare[], ano: number, mes: number): CelulaDoMes[][] {
  const primeiro = new Date(ano, mes, 1, 12), inicio = new Date(ano, mes, 1 - primeiro.getDay(), 12);
  const ultimo = new Date(ano, mes + 1, 0, 12), semanas = Math.ceil((primeiro.getDay() + ultimo.getDate()) / 7);
  return Array.from({ length: semanas }, (_, s) => Array.from({ length: 7 }, (_, d) => {
    const dia = chaveDoDia(new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + s * 7 + d, 12));
    return { dia, valor: valorDoDia(registros, dia), registros: registros.filter(item => item.dia === dia).length, doMes: Number(dia.slice(5, 7)) - 1 === mes };
  }));
}

export interface Contagem { id: string; nome: string; vezes: number }
const ordenar = (mapa: Map<string, number>, nome: (id: string) => string, limite: number): Contagem[] =>
  [...mapa].map(([id, vezes]) => ({ id, nome: nome(id), vezes })).sort((a, b) => b.vezes - a.vezes || a.nome.localeCompare(b.nome, 'pt-BR')).slice(0, limite);
const contar = (registros: readonly RegistroMare[], campo: 'emocoes' | 'motivos') => {
  const mapa = new Map<string, number>();
  for (const item of registros) for (const id of item[campo]) mapa.set(id, (mapa.get(id) ?? 0) + 1);
  return mapa;
};
const nomeDaEmocao = (id: string) => EMOCOES.find(item => item.id === id)?.nome ?? id;
const nomeDoMotivo = (id: string) => MOTIVOS.find(item => item.id === id)?.nome ?? id;

/** Só os registros dos últimos `dias` dias (contando hoje); sem `dias`, todos. */
export function naJanela(registros: readonly RegistroMare[], hoje: Date, dias?: number): RegistroMare[] {
  if (!dias) return [...registros];
  const corte = chaveDoDia(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - (dias - 1), 12));
  return registros.filter(item => item.dia >= corte);
}

export const emocoesMaisFrequentes = (registros: readonly RegistroMare[], limite = 5): Contagem[] => ordenar(contar(registros, 'emocoes'), nomeDaEmocao, limite);
export const motivosMaisFrequentes = (registros: readonly RegistroMare[], limite = 5): Contagem[] => ordenar(contar(registros, 'motivos'), nomeDoMotivo, limite);

export interface MotivosPorTipoDeDia { agradaveis: Contagem[]; desagradaveis: Contagem[]; diasAgradaveis: number; diasDesagradaveis: number }
/** Os motivos citados nos dias agradáveis (humor do dia acima de zero) e nos desagradáveis (abaixo); o dia neutro fica de fora. */
export function motivosPorTipoDeDia(registros: readonly RegistroMare[], limite = 3): MotivosPorTipoDeDia {
  const dias = [...new Set(registros.map(item => item.dia))];
  const de = (sinal: 1 | -1) => {
    const doTipo = dias.filter(dia => Math.sign(valorDoDia(registros, dia) ?? 0) === sinal);
    return { dias: doTipo.length, lista: ordenar(contar(registros.filter(item => doTipo.includes(item.dia)), 'motivos'), nomeDoMotivo, limite) };
  };
  const bom = de(1), ruim = de(-1);
  return { agradaveis: bom.lista, desagradaveis: ruim.lista, diasAgradaveis: bom.dias, diasDesagradaveis: ruim.dias };
}

export interface Cruzamento { id: string; nome: string; diasCom: number; diasSem: number; mediaCom: number; mediaSem: number; diferenca: number }
const media = (valores: readonly number[]) => valores.reduce((soma, valor) => soma + valor, 0) / valores.length;
const arredondar = (valor: number) => Math.round(valor * 10) / 10;

/**
 * Compara o humor médio dos dias com e sem cada atividade. `atividades` diz, por atividade, em que dias ela aconteceu.
 * Só entra quem tem pelo menos `MINIMO_DE_DIAS` dias de registro de cada lado. É coincidência, não causa.
 */
export function cruzamentos(registros: readonly RegistroMare[], atividades: ReadonlyArray<{ id: string; nome: string; dias: ReadonlySet<string> }>): Cruzamento[] {
  const humores = [...new Set(registros.map(item => item.dia))].map(dia => ({ dia, valor: valorDoDia(registros, dia) as number }));
  return comparar(humores, atividades);
}

/** A energia média de um dia: só conta os registros que informaram a energia. Sem nenhum, nulo. */
export function energiaDoDia(registros: readonly RegistroMare[], dia: string): number | null {
  const valores = registros.filter(item => item.dia === dia && item.energia !== null && item.energia !== undefined).map(item => item.energia as number);
  return valores.length ? Math.max(-3, Math.min(3, Math.round(media(valores)))) : null;
}

/** Como `cruzamentos`, mas com a energia do dia: só entram os dias em que a energia foi informada. */
export function cruzamentosDeEnergia(registros: readonly RegistroMare[], atividades: ReadonlyArray<{ id: string; nome: string; dias: ReadonlySet<string> }>): Cruzamento[] {
  const energias = [...new Set(registros.map(item => item.dia))].flatMap(dia => { const valor = energiaDoDia(registros, dia); return valor === null ? [] : [{ dia, valor }]; });
  return comparar(energias, atividades);
}

/** A média de qualquer valor do dia, com e sem cada atividade. */
export function comparar(dias: ReadonlyArray<{ dia: string; valor: number }>, atividades: ReadonlyArray<{ id: string; nome: string; dias: ReadonlySet<string> }>): Cruzamento[] {
  return atividades.flatMap(atividade => {
    const com = dias.filter(item => atividade.dias.has(item.dia)).map(item => item.valor);
    const sem = dias.filter(item => !atividade.dias.has(item.dia)).map(item => item.valor);
    if (com.length < MINIMO_DE_DIAS || sem.length < MINIMO_DE_DIAS) return [];
    const [mediaCom, mediaSem] = [arredondar(media(com)), arredondar(media(sem))];
    return [{ id: atividade.id, nome: atividade.nome, diasCom: com.length, diasSem: sem.length, mediaCom, mediaSem, diferenca: arredondar(mediaCom - mediaSem) }];
  });
}

export type LadoDoAgrado = 'desagradavel' | 'neutra' | 'agradavel';
export interface Quadrantes { total: number; porLado: Record<LadoDoAgrado, { baixa: number; media: number; alta: number }> }
/** Quantos registros caem em cada quadrante (agrado × energia). Só conta quem informou a energia; abaixo do mínimo, nada. */
export function quadrantes(registros: readonly RegistroMare[]): Quadrantes | null {
  const porLado: Quadrantes['porLado'] = { desagradavel: { baixa: 0, media: 0, alta: 0 }, neutra: { baixa: 0, media: 0, alta: 0 }, agradavel: { baixa: 0, media: 0, alta: 0 } };
  let total = 0;
  for (const item of registros) {
    const faixa = faixaDaEnergia(item.energia);
    if (!faixa) continue;
    porLado[regiaoDe(item.valor)][faixa] += 1; total += 1;
  }
  return total >= MINIMO_DE_DIAS ? { total, porLado } : null;
}

export interface FaseComHumor { nome: string; icone: string; dias: number; media: number }
/** O humor médio por fase da Lua: uma curiosidade, sem efeito nenhum no app. Fases com poucos dias ficam de fora. */
export function humorPorFaseDaLua(registros: readonly RegistroMare[], faseDe: (data: Date) => { name: string; icon: string }): FaseComHumor[] {
  const porFase = new Map<string, { icone: string; valores: number[] }>();
  for (const dia of new Set(registros.map(item => item.dia))) {
    const fase = faseDe(dataDaChave(dia));
    const atual = porFase.get(fase.name) ?? { icone: fase.icon, valores: [] };
    atual.valores.push(valorDoDia(registros, dia) as number);
    porFase.set(fase.name, atual);
  }
  return [...porFase].filter(([, dado]) => dado.valores.length >= MINIMO_DE_DIAS)
    .map(([nome, dado]) => ({ nome, icone: dado.icone, dias: dado.valores.length, media: arredondar(media(dado.valores)) }));
}
