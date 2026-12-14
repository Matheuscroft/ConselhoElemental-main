/**
 * Ciclos do mapa (ADR-013, fase 4): a revolução solar, quando o Sol volta ao ponto exato do nascimento, e os retornos
 * de Júpiter e de Saturno ao lugar em que estavam. Tudo calculado no aparelho. Nada daqui toca pontos.
 */
import { Body } from 'astronomy-engine';
import { longitudeDe } from './astros';
import type { Mapa } from './mapa';
import { quironEm } from './pontos';
import { lerData } from './nascimento';
import { diferenca } from './zodiaco';

const DIA_MS = 86_400_000;
const ANO_DIAS = 365.25;

/** Distância assinada, em graus, entre o astro e o ponto, de -180 a 180. Zero é o encontro exato. */
type Onde = Body | ((quando: Date) => number);
const distanciaAo = (corpo: Onde, alvo: number, quando: Date): number =>
  diferenca(typeof corpo === 'function' ? corpo(quando) : longitudeDe(corpo, quando), alvo);

/** O instante exato do encontro entre dois instantes que o cercam, por bisseção. */
function refinar(corpo: Onde, alvo: number, de: number, ate: number): Date {
  let a = de;
  let b = ate;
  const sinal = Math.sign(distanciaAo(corpo, alvo, new Date(a)));
  for (let volta = 0; volta < 48 && b - a > 1000; volta += 1) {
    const meio = (a + b) / 2;
    if (Math.sign(distanciaAo(corpo, alvo, new Date(meio))) === sinal) a = meio; else b = meio;
  }
  return new Date((a + b) / 2);
}

/** Todas as vezes em que o astro cruza o ponto entre dois instantes, com amostras a cada `passo` dias. */
function cruzamentos(corpo: Onde, alvo: number, de: Date, ate: Date, passo: number): Date[] {
  const achados: Date[] = [];
  let anterior = distanciaAo(corpo, alvo, de);
  let tAnterior = de.getTime();
  for (let t = de.getTime() + passo * DIA_MS; t <= ate.getTime() + passo * DIA_MS; t += passo * DIA_MS) {
    const atual = distanciaAo(corpo, alvo, new Date(t));
    // Passar por ±180° não é encontro: só vale a troca de sinal perto de zero.
    if (Math.sign(atual) !== Math.sign(anterior) && Math.abs(atual) < 90 && Math.abs(anterior) < 90) achados.push(refinar(corpo, alvo, tAnterior, t));
    anterior = atual;
    tAnterior = t;
  }
  return achados;
}

export interface RevolucaoSolar {
  /** O instante em que o Sol volta à longitude do nascimento. */
  quando: Date;
  /** Os anos completos que a pessoa faz nesse aniversário. */
  idade: number;
  /** Sem a hora de nascimento, o Sol de referência é o do meio-dia, e o instante pode variar até 12 horas. */
  aproximada: boolean;
}

/** A revolução solar do aniversário que cai em `ano`. */
export function revolucaoSolar(mapa: Mapa, nascimento: string, ano: number): RevolucaoSolar | null {
  const data = lerData(nascimento);
  const sol = mapa.astros.find(astro => astro.id === 'sol');
  if (!data || !sol) return null;
  const aniversario = Date.UTC(ano, data.mes - 1, data.dia, 12);
  const [achado] = cruzamentos(Body.Sun, sol.longitude, new Date(aniversario - 2 * DIA_MS), new Date(aniversario + 2 * DIA_MS), 0.5);
  return achado ? { quando: achado, idade: ano - data.ano, aproximada: !mapa.instante } : null;
}

/** A revolução solar que vale agora: a do aniversário deste ano até 30 dias depois dele, e depois a do ano seguinte. */
export function proximaRevolucao(mapa: Mapa, nascimento: string, agora: Date): RevolucaoSolar | null {
  const deste = revolucaoSolar(mapa, nascimento, agora.getUTCFullYear());
  if (deste && deste.quando.getTime() + 30 * DIA_MS >= agora.getTime()) return deste;
  return revolucaoSolar(mapa, nascimento, agora.getUTCFullYear() + 1);
}

export type AstroDeRetorno = 'jupiter' | 'saturno' | 'quiron';
const RETORNO: Record<AstroDeRetorno, { corpo: Onde; nome: string; passo: number; vao: number }> = {
  jupiter: { corpo: Body.Jupiter, nome: 'Júpiter', passo: 5, vao: 200 },
  saturno: { corpo: Body.Saturn, nome: 'Saturno', passo: 10, vao: 320 },
  // Depois de 2100 a tabela acaba: a distância vira NaN e nada é achado.
  quiron: { corpo: quando => quironEm(quando) ?? Number.NaN, nome: 'Quíron', passo: 10, vao: 320 },
};
export const nomeDoRetorno = (astro: AstroDeRetorno): string => RETORNO[astro].nome;

export interface Retorno {
  astro: AstroDeRetorno;
  /** 1 é o primeiro retorno. */
  numero: number;
  /** Uma passagem, ou até três quando o astro vai e volta pelo ponto. */
  passagens: Date[];
  /** Idade aproximada, em anos, na primeira passagem. */
  idade: number;
  situacao: 'passou' | 'agora' | 'adiante';
}

const ANOS_DE_VIDA = 90;

/** Os retornos de Júpiter, de Saturno e de Quíron ao lugar do nascimento, da data de nascimento até os 90 anos. */
export function retornosDe(mapa: Mapa, nascimento: string, agora: Date): Retorno[] {
  const data = lerData(nascimento);
  if (!data) return [];
  const nasceu = Date.UTC(data.ano, data.mes - 1, data.dia, 12);
  const ate = new Date(nasceu + ANOS_DE_VIDA * ANO_DIAS * DIA_MS);
  const lista: Retorno[] = [];
  (Object.keys(RETORNO) as AstroDeRetorno[]).forEach(astro => {
    const ponto = astro === 'quiron' ? mapa.pontos.find(p => p.id === 'quiron') : mapa.astros.find(a => a.id === astro);
    if (!ponto) return;
    const { corpo, passo, vao } = RETORNO[astro];
    // O primeiro encontro, no próprio nascimento, não conta: começa depois de um ano.
    const passagens = cruzamentos(corpo, ponto.longitude, new Date(nasceu + ANO_DIAS * DIA_MS), ate, passo);
    const grupos: Date[][] = [];
    for (const passagem of passagens) {
      const ultimo = grupos[grupos.length - 1];
      if (ultimo && passagem.getTime() - ultimo[ultimo.length - 1].getTime() <= vao * DIA_MS) ultimo.push(passagem); else grupos.push([passagem]);
    }
    grupos.forEach((grupo, i) => {
      const comeca = grupo[0].getTime();
      const termina = grupo[grupo.length - 1].getTime();
      lista.push({
        astro, numero: i + 1, passagens: grupo, idade: Math.round((comeca - nasceu) / (ANO_DIAS * DIA_MS)),
        situacao: termina < agora.getTime() ? 'passou' : comeca <= agora.getTime() ? 'agora' : 'adiante',
      });
    });
  });
  return lista.sort((a, b) => a.passagens[0].getTime() - b.passagens[0].getTime());
}
