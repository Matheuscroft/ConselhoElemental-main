/**
 * Repouso, fase 3 (ADR-010): a regularidade dos horários, o que anda junto com o sono e a Lua de cada noite.
 * Tudo puro e só leitura: nada muda pontos nem diagnostica, e nenhuma comparação afirma causa. Dia sem noite registrada fica fora das contas.
 */
import { MINIMO_DE_DIAS, comparar, cruzamentos, cruzamentosDeEnergia, type Cruzamento } from '@/lib/mare/padroes';
import type { RegistroMare } from '@/lib/mare/registros';
import { bateuAMeta, chaveDoDia, dataDaChave, diasAntes, type RegistroDeSono } from './noites';
import { MINUTOS_DO_DIA, mediaDeHorario, minutoDoDia } from './relogio';
import { ehSonhoLembrado } from './sonhos';

export { MINIMO_DE_DIAS };
export const JANELA_DOS_PADROES = 90;
export const NOITES_PARA_REGULARIDADE = 5;

/** As noites dos últimos `dias` dias, contando hoje. */
export function noitesNaJanela(registros: readonly RegistroDeSono[], hoje: string, dias: number): RegistroDeSono[] {
  const corte = chaveDoDia(diasAntes(dataDaChave(hoje), dias - 1));
  return registros.filter(item => item.tipo === 'noite' && item.dia >= corte && item.dia <= hoje);
}

// ---------- regularidade ----------

/** Quantos minutos `b` vem depois de `a` no relógio, pelo caminho mais curto (de -720 a 720). */
export const distanciaNoRelogio = (a: number, b: number): number => {
  const volta = ((b - a) % MINUTOS_DO_DIA + MINUTOS_DO_DIA) % MINUTOS_DO_DIA;
  return volta > MINUTOS_DO_DIA / 2 ? volta - MINUTOS_DO_DIA : volta;
};
/** O quanto os horários se afastam, em média, do horário de costume. */
const variacao = (minutos: readonly number[]): number => {
  const costume = mediaDeHorario(minutos);
  return Math.round(minutos.reduce((soma, minuto) => soma + Math.abs(distanciaNoRelogio(costume, minuto)), 0) / minutos.length);
};

export interface Regularidade {
  noites: number;
  /** Em minutos, para mais ou para menos. */
  dormir: number;
  acordar: number;
  ritmo: 'firme' | 'solto' | 'muito-solto';
  /** Quanto o fim de semana atrasa (positivo) ou adianta os horários; nulo com poucas noites de algum lado. */
  fimDeSemana: { dormir: number; acordar: number } | null;
}
export function regularidade(noites: readonly RegistroDeSono[]): Regularidade | null {
  if (noites.length < NOITES_PARA_REGULARIDADE) return null;
  const dormiu = (lista: readonly RegistroDeSono[]) => lista.map(item => minutoDoDia(new Date(item.inicio)));
  const acordou = (lista: readonly RegistroDeSono[]) => lista.map(item => minutoDoDia(new Date(item.fim)));
  const dormir = variacao(dormiu(noites)), acordar = variacao(acordou(noites)), maior = Math.max(dormir, acordar);
  // A noite é do dia em que a pessoa acorda: sábado e domingo são as manhãs de folga da maioria.
  const folga = noites.filter(item => [0, 6].includes(dataDaChave(item.dia).getDay())), semana = noites.filter(item => !folga.includes(item));
  return {
    noites: noites.length, dormir, acordar, ritmo: maior <= 30 ? 'firme' : maior <= 60 ? 'solto' : 'muito-solto',
    fimDeSemana: folga.length < MINIMO_DE_DIAS || semana.length < MINIMO_DE_DIAS ? null : {
      dormir: distanciaNoRelogio(mediaDeHorario(dormiu(semana)), mediaDeHorario(dormiu(folga))),
      acordar: distanciaNoRelogio(mediaDeHorario(acordou(semana)), mediaDeHorario(acordou(folga))),
    },
  };
}

// ---------- o que anda junto ----------

export interface DiaDeTrabalho { dia: string; oficio: { minutos: number; foco?: number; desgaste?: number } }
export interface TrabalhoDepoisDoSono { foco: Cruzamento | null; desgaste: Cruzamento | null }
const NA_META = (noites: readonly RegistroDeSono[]) => [{ id: 'na-meta', nome: 'Noite na meta', dias: new Set(noites.filter(bateuAMeta).map(item => item.dia)) }];
const media = (valores: readonly number[]) => valores.reduce((soma, valor) => soma + valor, 0) / valores.length;

/** O foco e o desgaste do trabalho no dia que começa depois da noite: com a meta batida e sem. Fecha o item L.4 do Ofício. */
export function trabalhoDepoisDoSono(noites: readonly RegistroDeSono[], dias: readonly DiaDeTrabalho[]): TrabalhoDepoisDoSono {
  const comNoite = new Set(noites.map(item => item.dia));
  const de = (campo: 'foco' | 'desgaste') => {
    const porDia = new Map<string, number[]>();
    // Dois trabalhos no mesmo dia viram uma média: o dia conta uma vez.
    for (const { dia, oficio } of dias) if (comNoite.has(dia) && oficio[campo] !== undefined) porDia.set(dia, [...(porDia.get(dia) ?? []), oficio[campo]!]);
    return comparar([...porDia].map(([dia, valores]) => ({ dia, valor: media(valores) })), NA_META(noites))[0] ?? null;
  };
  return { foco: de('foco'), desgaste: de('desgaste') };
}

export interface FontesDoSono {
  registros: readonly RegistroDeSono[]; mares: readonly RegistroMare[]; trabalho: readonly DiaDeTrabalho[];
  treinos: ReadonlySet<string>; agua: ReadonlySet<string>;
}
export interface OQueAndaComOSono extends TrabalhoDepoisDoSono {
  humor: Cruzamento | null;
  energia: Cruzamento | null;
  /** De cada 100 dias com sonho anotado, em quantos houve pesadelo: noite na meta contra noite curta. */
  pesadelos: Cruzamento | null;
  /** Minutos dormidos na noite que fecha um dia de treino, de jornada longa ou de meta de água. */
  noiteSeguinte: Cruzamento[];
}
export function oQueAndaComOSono({ registros, mares, trabalho, treinos, agua }: FontesDoSono, hoje: string): OQueAndaComOSono {
  const noites = noitesNaJanela(registros, hoje, JANELA_DOS_PADROES), comNoite = new Set(noites.map(item => item.dia)), naMeta = NA_META(noites);
  const humores = mares.filter(item => comNoite.has(item.dia));
  const sonhos = new Map<string, boolean>();
  for (const item of registros) if (ehSonhoLembrado(item) && comNoite.has(item.dia)) sonhos.set(item.dia, sonhos.get(item.dia) || item.sonho!.tom === 'pesadelo');

  const vespera = (dia: string) => chaveDoDia(diasAntes(dataDaChave(dia), 1));
  const seguintes = noites.map(item => ({ dia: vespera(item.dia), valor: item.minutos }));
  const minutosDeTrabalho = new Map<string, number>();
  for (const { dia, oficio } of trabalho) minutosDeTrabalho.set(dia, (minutosDeTrabalho.get(dia) ?? 0) + oficio.minutos);
  const depoisDe = (id: string, nome: string, dias: ReadonlySet<string>, usadoEm: ReadonlySet<string> = dias) => {
    // Antes do primeiro uso do módulo, "sem" seria só falta de registro.
    const primeiro = [...usadoEm].sort()[0];
    return primeiro ? comparar(seguintes.filter(item => item.dia >= primeiro), [{ id, nome, dias }]) : [];
  };
  return {
    humor: cruzamentos(humores, naMeta)[0] ?? null,
    energia: cruzamentosDeEnergia(humores, naMeta)[0] ?? null,
    ...trabalhoDepoisDoSono(noites, trabalho),
    pesadelos: comparar([...sonhos].map(([dia, ruim]) => ({ dia, valor: ruim ? 100 : 0 })), naMeta)[0] ?? null,
    noiteSeguinte: [
      ...depoisDe('treino', 'Treino', treinos),
      ...depoisDe('jornada-longa', 'Trabalho por mais de 8h', new Set([...minutosDeTrabalho].filter(([, minutos]) => minutos > 480).map(([dia]) => dia)), new Set(minutosDeTrabalho.keys())),
      ...depoisDe('agua', 'Meta de água batida', agua),
    ],
  };
}

// ---------- a Lua ----------

export type FaseDaLua = (quando: Date) => string;
/** A noite do dia é a que termina na manhã dele; sem o horário, vale a meia-noite. */
export const luaDaNoite = (registro: Pick<RegistroDeSono, 'tipo' | 'dia' | 'inicio'>, faseDe: FaseDaLua): string => {
  if (registro.tipo !== 'sonho') return faseDe(new Date(registro.inicio));
  const [ano, mes, dia] = registro.dia.split('-').map(Number);
  return faseDe(new Date(ano, mes - 1, dia));
};

export interface SonoPorFase { fase: string; noites: number; minutos: number }
/** O sono médio por fase da Lua, na ordem das fases em que apareceu mais sono; fase com poucas noites fica de fora. Curiosidade, sem efeito nenhum. */
export function sonoPorFaseDaLua(noites: readonly RegistroDeSono[], faseDe: FaseDaLua): SonoPorFase[] {
  const porFase = new Map<string, number[]>();
  for (const noite of noites) { const fase = luaDaNoite(noite, faseDe); porFase.set(fase, [...(porFase.get(fase) ?? []), noite.minutos]); }
  return [...porFase].filter(([, minutos]) => minutos.length >= MINIMO_DE_DIAS)
    .map(([fase, minutos]) => ({ fase, noites: minutos.length, minutos: Math.round(media(minutos)) })).sort((a, b) => b.minutos - a.minutos || a.fase.localeCompare(b.fase, 'pt-BR'));
}
