/**
 * Trânsitos (ADR-013, fase 2): os astros de agora em aspecto com os pontos do nascimento, com início, picos e fim.
 * Um astro que vai e volta passa até três vezes pelo mesmo ponto: é um trânsito só. Nada daqui toca pontos.
 */
import { ASTROS, longitudeDe, type AstroId } from './astros';
import { ASPECTOS, type CorpoComAspecto, type TipoDeAspecto } from './aspectos';
import type { Mapa } from './mapa';
import { lilithEm, quironEm } from './pontos';
import { diferenca, volta } from './zodiaco';

export type PontoNatal = CorpoComAspecto | 'ascendente' | 'meioDoCeu';
export type AstroEmTransito = Exclude<CorpoComAspecto, 'lua'>;

/** Tolerância dos trânsitos, em graus. Mais justa que a do mapa, para o período ter começo e fim claros. */
export const ORBE_DE_TRANSITO = 1;
/** Quantos dias à frente aparece o que ainda vai começar. */
export const DIAS_ADIANTE = 30;

/**
 * `passo` entre amostras, `alcance` para cada lado e o maior `vao` entre duas passagens do mesmo trânsito, em dias.
 * A Lua fica de fora: o trânsito dela dura horas.
 */
const RITMO: Record<AstroEmTransito, { passo: number; alcance: number; vao: number; peso: number }> = {
  sol: { passo: 1, alcance: 60, vao: 0, peso: 3 },
  mercurio: { passo: 0.5, alcance: 180, vao: 90, peso: 1 },
  venus: { passo: 1, alcance: 270, vao: 160, peso: 2 },
  marte: { passo: 1, alcance: 450, vao: 230, peso: 4 },
  jupiter: { passo: 2, alcance: 700, vao: 300, peso: 5 },
  saturno: { passo: 3, alcance: 900, vao: 320, peso: 6 },
  urano: { passo: 4, alcance: 1300, vao: 340, peso: 7 },
  netuno: { passo: 4, alcance: 1600, vao: 340, peso: 8 },
  plutao: { passo: 4, alcance: 2000, vao: 360, peso: 9 },
  quiron: { passo: 3, alcance: 900, vao: 320, peso: 5 },
  // Lilith anda sempre para a frente: um grau em nove dias, sem idas e voltas.
  lilith: { passo: 1, alcance: 120, vao: 0, peso: 2 },
};
/** A partir de quantos dias, do começo ao fim, o trânsito é de fundo. */
export const DIAS_DE_FUNDO = 45;

const PESO_DO_PONTO: Record<PontoNatal, number> = {
  sol: 3, lua: 3, ascendente: 3, mercurio: 2, venus: 2, marte: 2, meioDoCeu: 2, jupiter: 1, saturno: 1, urano: 1, netuno: 1, plutao: 1, quiron: 1, lilith: 1,
};
const PESO_DO_ASPECTO: Record<TipoDeAspecto, number> = { conjuncao: 4, oposicao: 3, quadratura: 2, trigono: 1, sextil: 0 };

export interface Pico {
  quando: Date;
  /** Falso quando o astro chega perto, para e volta sem encostar no ângulo exato. */
  exato: boolean;
}
export interface Transito {
  chave: string;
  astro: AstroEmTransito;
  ponto: PontoNatal;
  tipo: TipoDeAspecto;
  /** Nulo quando começou antes do trecho calculado. */
  inicio: Date | null;
  /** Nulo quando termina depois do trecho calculado. */
  fim: Date | null;
  picos: Pico[];
  /** Distância do ângulo exato agora, em graus. Nulo se ainda não começou ou se está entre duas passagens. */
  orbe: number | null;
  situacao: 'agora' | 'adiante';
  /** Dura mais que `DIAS_DE_FUNDO`, contando as idas e voltas. */
  lento: boolean;
}

/** Os pontos do nascimento que entram. Sem a hora, a Lua pode estar a até 7° do lugar: fica de fora. */
export function pontosNatais(mapa: Mapa): { id: PontoNatal; longitude: number }[] {
  const pontos: { id: PontoNatal; longitude: number }[] = mapa.astros
    .filter(astro => mapa.angulos || astro.id !== 'lua')
    .map(({ id, longitude }) => ({ id, longitude }));
  for (const extra of mapa.pontos) if (extra.id === 'quiron' || extra.id === 'lilith') pontos.push({ id: extra.id, longitude: extra.longitude });
  if (mapa.angulos) pontos.push({ id: 'ascendente', longitude: mapa.angulos.ascendente }, { id: 'meioDoCeu', longitude: mapa.angulos.meioDoCeu });
  return pontos;
}

/** Onde o astro precisa estar para formar cada aspecto com o ponto. Sextil, quadratura e trígono valem dos dois lados. */
const alvosDe = (longitude: number): { tipo: TipoDeAspecto; alvo: number }[] =>
  (Object.keys(ASPECTOS) as TipoDeAspecto[]).flatMap(tipo => {
    const { angulo } = ASPECTOS[tipo];
    const lados = angulo === 0 || angulo === 180 ? [angulo] : [angulo, -angulo];
    return lados.map(lado => ({ tipo, alvo: volta(longitude + lado) }));
  });

const DIA_MS = 86_400_000;

interface Trecho { de: number; ate: number }

/** Os trechos dentro da tolerância e os picos, a partir das distâncias amostradas. Tempos em índices de amostra. */
function percorrer(distancias: readonly number[]): { trechos: Trecho[]; picos: { em: number; exato: boolean }[] } {
  const trechos: Trecho[] = [];
  const picos: { em: number; exato: boolean }[] = [];
  const orbe = ORBE_DE_TRANSITO;
  for (let i = 0; i + 1 < distancias.length; i += 1) {
    const a = distancias[i];
    const b = distancias[i + 1];
    // Salto de +180 para -180: é o lado oposto do círculo, não uma passagem.
    if (Math.abs(b - a) > 180) continue;
    const passo = b - a;
    let de = 0;
    let ate = 1;
    if (passo === 0) {
      if (Math.abs(a) > orbe) continue;
    } else {
      const t1 = (-orbe - a) / passo;
      const t2 = (orbe - a) / passo;
      de = Math.max(0, Math.min(t1, t2));
      ate = Math.min(1, Math.max(t1, t2));
      if (de > ate) continue;
    }
    const ultimo = trechos[trechos.length - 1];
    if (ultimo && i + de - ultimo.ate < 1e-6) ultimo.ate = i + ate;
    else trechos.push({ de: i + de, ate: i + ate });
    if ((a < 0 && b >= 0) || (a > 0 && b <= 0)) picos.push({ em: i + a / (a - b), exato: true });
  }
  // Chegou perto e voltou sem encostar: o pico é o ponto mais próximo.
  for (let i = 1; i + 1 < distancias.length; i += 1) {
    const [antes, aqui, depois] = [distancias[i - 1], distancias[i], distancias[i + 1]];
    const mesmoLado = Math.sign(antes) === Math.sign(aqui) && Math.sign(depois) === Math.sign(aqui);
    if (mesmoLado && Math.abs(aqui) <= orbe && Math.abs(aqui) < Math.abs(antes) && Math.abs(aqui) <= Math.abs(depois)) picos.push({ em: i, exato: false });
  }
  return { trechos, picos: picos.sort((x, y) => x.em - y.em) };
}

/** Onde está o que transita: os astros pelo motor, Quíron pela tabela do JPL e Lilith pela fórmula. */
export function longitudeEm(id: AstroEmTransito, quando: Date): number {
  if (id === 'quiron') return quironEm(quando) ?? Number.NaN;
  if (id === 'lilith') return lilithEm(quando);
  return longitudeDe(ASTROS.find(astro => astro.id === id)!.corpo, quando);
}
const EM_TRANSITO: readonly AstroEmTransito[] = [...ASTROS.map(astro => astro.id).filter((id): id is Exclude<AstroId, 'lua'> => id !== 'lua'), 'quiron', 'lilith'];

const importancia = (t: Transito): number => (RITMO[t.astro].peso + PESO_DO_PONTO[t.ponto] * 2) * 10 + PESO_DO_ASPECTO[t.tipo];

/** Os trânsitos em andamento e os que começam nos próximos `DIAS_ADIANTE` dias, do mais importante para o menos. */
export function transitosDe(mapa: Mapa, agora: Date): Transito[] {
  const pontos = pontosNatais(mapa);
  const lista: Transito[] = [];
  const hoje = agora.getTime();

  for (const id of EM_TRANSITO) {
    const { passo, alcance, vao } = RITMO[id];
    const comeco = hoje - alcance * DIA_MS;
    const quantas = Math.round((alcance * 2) / passo) + 1;
    const longitudes = Array.from({ length: quantas }, (_, i) => longitudeEm(id, new Date(comeco + i * passo * DIA_MS)));
    const longitudeAgora = longitudeEm(id, agora);
    const quando = (indice: number) => new Date(comeco + indice * passo * DIA_MS);

    for (const ponto of pontos) {
      for (const { tipo, alvo } of alvosDe(ponto.longitude)) {
        const { trechos, picos } = percorrer(longitudes.map(longitude => diferenca(longitude, alvo)));
        const passagens: Trecho[][] = [];
        for (const trecho of trechos) {
          const atual = passagens[passagens.length - 1];
          if (atual && (trecho.de - atual[atual.length - 1].ate) * passo <= vao) atual.push(trecho);
          else passagens.push([trecho]);
        }
        for (const grupo of passagens) {
          const de = grupo[0].de;
          const ate = grupo[grupo.length - 1].ate;
          const inicio = de <= 0 ? null : quando(de);
          const fim = ate >= quantas - 1 ? null : quando(ate);
          const comecouEm = quando(de).getTime();
          if (quando(ate).getTime() < hoje || comecouEm > hoje + DIAS_ADIANTE * DIA_MS) continue;
          const orbeAgora = Math.abs(diferenca(longitudeAgora, alvo));
          lista.push({
            chave: `${id}-${tipo}-${ponto.id}-${Math.round(alvo)}`,
            astro: id, ponto: ponto.id, tipo, inicio, fim,
            picos: picos.filter(p => p.em >= de && p.em <= ate).map(p => ({ quando: quando(p.em), exato: p.exato })),
            orbe: comecouEm <= hoje && orbeAgora <= ORBE_DE_TRANSITO ? orbeAgora : null,
            situacao: comecouEm <= hoje ? 'agora' : 'adiante',
            lento: !inicio || !fim || fim.getTime() - inicio.getTime() > DIAS_DE_FUNDO * DIA_MS,
          });
        }
      }
    }
  }
  return lista.sort((a, b) => importancia(b) - importancia(a));
}
