/**
 * O tempo de uma prática do Sopro (ADR-039). Conta pelo relógio do aparelho: com a tela apagada, o tempo continua certo. Três segundos de
 * chegada antes de começar. Puro.
 */
import type { ElementId } from '@/types';
import { ELEMENTOS_DO_SOPRO, corDoGrupo, type FaseDoAr, type PraticaDoSopro, type SomDoSopro } from './praticas';

export const CHEGADA = 3;
/** Menos que isso não vira registro: sair logo no começo não é ter feito. */
export const MINIMO = 60;
/** O ar de quem só observa: serve às cenas sem ritmo próprio. */
export const CALMO: readonly FaseDoAr[] = [{ texto: 'Puxe o ar', segundos: 4, ar: 1 }, { texto: 'Solte', segundos: 6, ar: 0 }];

export interface Escolhas { min: number; som: SomDoSopro; hz: number; voz: boolean; elemento: ElementId; palavra: string }
export interface SessaoDoSopro extends Escolhas { ritmo?: readonly FaseDoAr[]; cor: string; /** Em segundos, sem a chegada. */ total: number; /** Segundos já contados até a última pausa; começa em -3. */ antes: number; /** Quando voltou a correr; sem valor, está em pausa. */ desde?: number }

export const escolhasIniciais = (pratica: PraticaDoSopro): Escolhas => ({
  min: pratica.min[pratica.min.length > 2 ? 1 : 0], som: pratica.mudo ? 'nenhum' : pratica.som ?? (pratica.porta === 'respirar' ? 'vento' : 'nenhum'), hz: 432, voz: !!pratica.voz, elemento: 'ar', palavra: 'Om',
});

export const cicloDe = (ritmo: readonly FaseDoAr[]) => ritmo.reduce((soma, fase) => soma + fase.segundos, 0);
/** Com ritmo, a prática só termina no fim de uma volta: nunca corta quem está puxando o ar. */
export const totalDe = (min: number, ritmo?: readonly FaseDoAr[]) => ritmo ? Math.ceil(min * 60 / cicloDe(ritmo)) * cicloDe(ritmo) : min * 60;
export const ritmoDe = (pratica: PraticaDoSopro, elemento: ElementId): readonly FaseDoAr[] | undefined =>
  pratica.elemento ? [{ texto: ELEMENTOS_DO_SOPRO[elemento].puxe, segundos: 4, ar: 1 }, { texto: ELEMENTOS_DO_SOPRO[elemento].solte, segundos: 6, ar: 0 }] : pratica.ritmo;

export function abrirSessao(pratica: PraticaDoSopro, escolhas: Escolhas, agora: number): SessaoDoSopro {
  const ritmo = ritmoDe(pratica, escolhas.elemento);
  return { ...escolhas, ritmo, cor: pratica.elemento ? ELEMENTOS_DO_SOPRO[escolhas.elemento].cor : corDoGrupo(pratica.porta), total: totalDe(escolhas.min, ritmo), antes: -CHEGADA, desde: agora };
}
/** De -3 (a chegada) até `total`. */
export const segundosDa = (sessao: SessaoDoSopro, agora: number) => Math.min(sessao.total, sessao.antes + (sessao.desde === undefined ? 0 : Math.max(0, agora - sessao.desde) / 1000));
export const pausar = (sessao: SessaoDoSopro, agora: number): SessaoDoSopro => ({ ...sessao, antes: segundosDa(sessao, agora), desde: undefined });
/** Quem parou volta puxando o ar, no começo da mesma volta. */
export function continuar(sessao: SessaoDoSopro, agora: number): SessaoDoSopro {
  if (!sessao.ritmo || sessao.antes < 0) return { ...sessao, desde: agora };
  const ciclo = cicloDe(sessao.ritmo);
  return { ...sessao, antes: Math.floor(sessao.antes / ciclo) * ciclo, desde: agora };
}
/** Inteiros, e só o que passou: quem fica até o fim leva o tempo escolhido; quem sai antes, os minutos completos. */
export const minutosFeitos = (sessao: SessaoDoSopro, segundos: number) => segundos >= sessao.total ? sessao.min : Math.min(sessao.min, Math.floor(Math.max(0, segundos) / 60));

const suave = (x: number) => x * x * (3 - 2 * x);
export interface ArAgora { fase: number; texto: string; /** Segundos que faltam na fase, para cima. */ resta: number; ar: number; sobe: boolean; lado: number; treme: boolean }
export function noAr(ritmo: readonly FaseDoAr[], segundos: number): ArAgora {
  let resto = Math.max(0, segundos) % cicloDe(ritmo), i = 0, antes = ritmo[ritmo.length - 1].ar;
  while (i < ritmo.length - 1 && resto >= ritmo[i].segundos) { resto -= ritmo[i].segundos; antes = ritmo[i].ar; i++; }
  const fase = ritmo[i];
  return { fase: i, texto: fase.texto, resta: Math.ceil(fase.segundos - resto), ar: antes + (fase.ar - antes) * suave(Math.min(1, resto / fase.segundos)), sobe: fase.ar > antes, lado: fase.lado ?? 0, treme: !!fase.treme };
}

/** Qual fala está na tela. As falas se repartem por igual no tempo. */
export const falaEm = (falas: number, segundos: number, total: number) => Math.min(falas - 1, Math.floor(Math.max(0, segundos) / total * falas));
export const relogio = (segundos: number) => `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
