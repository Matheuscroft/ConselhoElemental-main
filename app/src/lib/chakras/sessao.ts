/**
 * A prática em andamento: fica só neste aparelho, por personagem, para fechar a janela ou o app não perder o tempo. Não dá
 * pontos e só entra no histórico se a pessoa anotar. Puro, menos ler e guardar.
 */
import { chakraPorId, type ChakraId } from './chakras';
import { MINUTOS_DA_MEDITACAO, MINUTOS_DA_RESPIRACAO, PRATICAS, RITMOS, duracaoDaRespiracao, type Ritmo, type TipoDePratica } from './praticas';

export interface SessaoDePratica {
  chakra: ChakraId; pratica: TipoDePratica; minutos: number; ritmo: Ritmo['id'];
  /** Segundos contados antes da última vez em que foi ligada. */ antes: number;
  /** Quando foi ligada; nulo quer dizer em pausa. */ desde: number | null;
  /** A última mexida: uma prática esquecida some depois de meio dia. */ quando: number;
}
const VALIDADE = 12 * 3600_000;

export const ritmoDe = (sessao: Pick<SessaoDePratica, 'ritmo'>) => RITMOS.find(item => item.id === sessao.ritmo) ?? RITMOS[0];
export const totalDaSessao = (sessao: Pick<SessaoDePratica, 'pratica' | 'minutos' | 'ritmo'>) => sessao.pratica === 'respiracao' ? duracaoDaRespiracao(ritmoDe(sessao), sessao.minutos) : sessao.minutos * 60;
/** Quanto já passou, sem ir além do fim. */
export const segundosDaSessao = (sessao: SessaoDePratica, agora: number) => Math.min(totalDaSessao(sessao), sessao.antes + (sessao.desde === null ? 0 : Math.max(0, (agora - sessao.desde) / 1000)));
export const terminou = (sessao: SessaoDePratica, agora: number) => segundosDaSessao(sessao, agora) >= totalDaSessao(sessao);

export const comecarSessao = (dados: Pick<SessaoDePratica, 'chakra' | 'pratica' | 'minutos' | 'ritmo'>, agora: number): SessaoDePratica => ({ ...dados, antes: 0, desde: agora, quando: agora });
/** A respiração pausa no começo do ciclo em que estava: quem volta, volta inspirando. */
export function pausarSessao(sessao: SessaoDePratica, agora: number): SessaoDePratica {
  if (sessao.desde === null || terminou(sessao, agora)) return sessao;
  const passados = segundosDaSessao(sessao, agora), { inspirar, soltar } = ritmoDe(sessao), ciclo = inspirar + soltar;
  return { ...sessao, antes: sessao.pratica === 'respiracao' ? Math.floor(passados / ciclo) * ciclo : passados, desde: null, quando: agora };
}
export const continuarSessao = (sessao: SessaoDePratica, agora: number): SessaoDePratica => sessao.desde === null ? { ...sessao, desde: agora, quando: agora } : sessao;

const numero = (valor: unknown): valor is number => typeof valor === 'number' && Number.isFinite(valor) && valor >= 0;
/** O que estava guardado; o que não fizer sentido ou ficou velho não volta. */
export function abrirSessao(texto: string | null, agora: number): SessaoDePratica | null {
  try {
    const s = JSON.parse(texto ?? 'null') as Partial<SessaoDePratica> | null;
    if (!s || !chakraPorId(s.chakra ?? '') || !Object.hasOwn(PRATICAS, s.pratica ?? '') || !RITMOS.some(item => item.id === s.ritmo)) return null;
    const minutos: readonly number[] = s.pratica === 'respiracao' ? MINUTOS_DA_RESPIRACAO : MINUTOS_DA_MEDITACAO;
    if (!minutos.includes(s.minutos!) || !numero(s.antes) || !(s.desde === null || numero(s.desde)) || !numero(s.quando) || Math.abs(agora - s.quando) > VALIDADE) return null;
    return { chakra: s.chakra!, pratica: s.pratica!, minutos: s.minutos!, ritmo: s.ritmo!, antes: s.antes, desde: s.desde, quando: s.quando };
  } catch { return null; }
}

const chave = (dono: string) => `chakras:pratica:${dono}`;
export const lerSessao = (dono: string): SessaoDePratica | null => { try { return abrirSessao(localStorage.getItem(chave(dono)), Date.now()); } catch { return null; } };
export function guardarSessao(dono: string, sessao: SessaoDePratica | null): void {
  try { if (sessao) localStorage.setItem(chave(dono), JSON.stringify(sessao)); else localStorage.removeItem(chave(dono)); } catch { /* sem armazenamento: vale só nesta visita */ }
}

const CHAVE_DO_SINO = 'chakras:sino';
export const sinoLigado = () => { try { return localStorage.getItem(CHAVE_DO_SINO) !== 'nao'; } catch { return true; } };
export const guardarSino = (ligado: boolean) => { try { localStorage.setItem(CHAVE_DO_SINO, ligado ? 'sim' : 'nao'); } catch { /* idem */ } };
