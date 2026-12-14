/**
 * O mapa de nascimento, calculado na hora a partir dos dados guardados (ADR-013). Sem a hora não há Ascendente,
 * Meio do Céu nem casas, e o que pode ter mudado ao longo do dia é dito em vez de suposto.
 */
import { longitudeDe, posicoesEm, ASTROS, type AstroId, type Posicao } from './astros';
import { aspectoComPonto, aspectoEntre, aspectosDe, aspectosDosPontos, type Aspecto, type CorpoComAspecto } from './aspectos';
import { angulosEm, casaDe, type Angulos } from './casas';
import { instanteDe, type Instante } from './fuso';
import { pontosExtrasEm, type PontoExtra } from './pontos';
import { horaValida, lerData, type AstrologiaSettings } from './nascimento';
import { elementoDoSigno, indiceDoSigno, modalidadeDoSigno, type ElementoDoSigno, type Modalidade } from './zodiaco';

export interface AstroNoMapa extends Posicao {
  casa: number | null;
  /** Só sem a hora: os dois signos em que o astro pode estar, quando ele trocou de signo naquele dia. */
  signosPossiveis: [number, number] | null;
}
export interface AspectoNoMapa extends Aspecto {
  /** Só sem a hora: o aspecto não vale o dia inteiro. */
  incerto: boolean;
}
export interface Mapa {
  astros: AstroNoMapa[];
  /** Nodos, Lilith e, com a hora, a Parte da Fortuna. Fora de aspectos, elementos, trânsitos e relações. */
  pontos: PontoExtra[];
  aspectos: AspectoNoMapa[];
  /** Os de Quíron e Lilith, à parte: não entram nas dicas, nas relações nem nos trânsitos. */
  aspectosDosPontos: (Aspecto<CorpoComAspecto> & { incerto: boolean })[];
  angulos: Angulos | null;
  /** Nulo sem a hora. */
  instante: Instante | null;
  /** Quantos dos 10 astros há em cada elemento e modalidade. Leitura do mapa, sem ligação com os pontos do app. */
  elementos: Record<ElementoDoSigno, number>;
  modalidades: Record<Modalidade, number>;
}

const HORA_MS = 3_600_000;

/** O começo, o meio e o fim do dia do nascimento. Sem cidade, o dia inteiro em qualquer fuso do planeta. */
function janelaDoDia(data: { ano: number; mes: number; dia: number }, fuso: string | undefined): [Date, Date, Date] {
  if (fuso) {
    const em = (hora: number, minuto: number) => instanteDe({ ...data, hora, minuto }, fuso).utc;
    return [em(0, 0), em(12, 0), em(23, 59)];
  }
  const meio = Date.UTC(data.ano, data.mes - 1, data.dia, 12);
  return [new Date(meio - 26 * HORA_MS), new Date(meio), new Date(meio + 24 * HORA_MS)];
}

export function calcularMapa(nascimento: string, dados: AstrologiaSettings): Mapa | null {
  const data = lerData(nascimento);
  if (!data) return null;
  const comHora = !dados.semHora && horaValida(dados.hora) && !!dados.cidade;
  if (!comHora && !dados.semHora) return null;

  let instante: Instante | null = null;
  let janela: [Date, Date, Date] | null = null;
  let quando: Date;
  if (comHora) {
    const [hora, minuto] = dados.hora!.split(':').map(Number);
    instante = instanteDe({ ...data, hora, minuto }, dados.cidade!.fuso, dados.ocorrencia === 'segunda' ? 'segunda' : 'primeira');
    quando = instante.utc;
  } else {
    janela = janelaDoDia(data, dados.cidade?.fuso);
    quando = janela[1];
  }

  const angulos = comHora ? angulosEm(quando, dados.cidade!.latitude, dados.cidade!.longitude) : null;
  const posicoes = posicoesEm(quando);
  const nasPontas = janela
    ? [janela[0], janela[2]].map(t => new Map<AstroId, number>(ASTROS.map(astro => [astro.id, longitudeDe(astro.corpo, t)])))
    : null;

  const astros: AstroNoMapa[] = posicoes.map(posicao => {
    const pontas = nasPontas?.map(mapa => indiceDoSigno(mapa.get(posicao.id)!));
    return {
      ...posicao,
      casa: angulos ? casaDe(posicao.longitude, angulos.cuspides) : null,
      signosPossiveis: pontas && pontas[0] !== pontas[1] ? [pontas[0], pontas[1]] : null,
    };
  });

  const aspectos: AspectoNoMapa[] = aspectosDe(posicoes).map(aspecto => ({
    ...aspecto,
    incerto: !!nasPontas && nasPontas.some(mapa => aspectoEntre(
      { id: aspecto.a, longitude: mapa.get(aspecto.a)! }, { id: aspecto.b, longitude: mapa.get(aspecto.b)! },
    )?.tipo !== aspecto.tipo),
  }));

  const elementos: Record<ElementoDoSigno, number> = { fogo: 0, terra: 0, ar: 0, agua: 0 };
  const modalidades: Record<Modalidade, number> = { cardinal: 0, fixo: 0, mutavel: 0 };
  for (const astro of astros) {
    const signo = indiceDoSigno(astro.longitude);
    elementos[elementoDoSigno(signo)] += 1;
    modalidades[modalidadeDoSigno(signo)] += 1;
  }

  const [sol, lua] = posicoes;
  const pontos = pontosExtrasEm(quando, sol.longitude, lua.longitude, angulos);

  // Sem a hora, o aspecto com um ponto é incerto quando não vale o começo e o fim do dia.
  const nasPontasComPontos = janela && nasPontas
    ? [janela[0], janela[2]].map((t, i) => new Map<CorpoComAspecto, number>([
      ...nasPontas[i], ...pontosExtrasEm(t, 0, 0, null).map(p => [p.id as CorpoComAspecto, p.longitude] as [CorpoComAspecto, number]),
    ]))
    : null;
  const comPontos = aspectosDosPontos(posicoes, pontos).map(aspecto => ({
    ...aspecto,
    incerto: !!nasPontasComPontos && nasPontasComPontos.some(mapa => aspectoComPonto(
      { id: aspecto.a, longitude: mapa.get(aspecto.a)! }, { id: aspecto.b, longitude: mapa.get(aspecto.b)! },
    )?.tipo !== aspecto.tipo),
  }));

  return { astros, pontos, aspectos, aspectosDosPontos: comPontos, angulos, instante, elementos, modalidades };
}
