import { abertura, conclusao, conquista, nivel, ponto, selo, toque, trocaDeElemento, type ElementoSom } from './cues';
import { motor } from './engine';
import { dispararHaptico } from './haptico';
import { lerPreferencias, salvarPreferencias } from './preferencias';

export type { ElementoSom } from './cues';
export { INTERVALO_PONTO_MS, MAX_TIQUES_PONTO, passosDePonto } from './cues';
export {
  CHAVE_SOM,
  PADROES_SOM,
  assinarPreferencias,
  lerPreferencias,
  salvarPreferencias,
  type PreferenciasSom,
} from './preferencias';

/** Call from a real gesture (a tap). Creates/resumes the audio context. */
export function ativarSom(): Promise<boolean> {
  return motor.ativarSom();
}

export const silenciado = (): boolean => !lerPreferencias().ligado;
export const definirSilenciado = (mudo: boolean) => salvarPreferencias({ ligado: !mudo });
export const volume = (): number => lerPreferencias().volume;
export const definirVolume = (v: number) => salvarPreferencias({ volume: v });
export const definirHaptico = (ligado: boolean) => salvarPreferencias({ haptico: ligado });

/** Reduced motion: long cues play only their first layer, counting ticks and vibration stay off. */
function movimentoReduzido(): boolean {
  try {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function vibrar(padrao: number[]): void {
  try {
    if (!lerPreferencias().haptico || movimentoReduzido()) return;
    dispararHaptico(padrao);
  } catch {
    /* no vibration support */
  }
}

export function tocarConclusao(elemento: ElementoSom, intensidade = 0.5): void {
  motor.tocarConclusao(conclusao(elemento, intensidade));
  vibrar([12]);
}

export function tocarNivel(elemento: ElementoSom, nivelAlcancado = 2): void {
  motor.tocar(nivel(elemento, nivelAlcancado, movimentoReduzido()));
  vibrar([20, 70, 20, 70, 60]);
}

export function tocarTrocaDeElemento(de: ElementoSom, para: ElementoSom): void {
  motor.tocar(trocaDeElemento(de, para));
}

export function tocarToque(): void {
  motor.tocar(toque());
}

export function tocarConquista(): void {
  motor.tocar(conquista(movimentoReduzido()));
  vibrar([30, 50, 30, 50, 30, 50, 80]);
}

/** One tick of a counting sequence (see `passosDePonto`); silent in reduced motion. */
export function tocarPonto(elemento: ElementoSom, passo = 0): void {
  if (movimentoReduzido()) return;
  motor.tocarPonto(ponto(elemento, passo));
}

/** Opens a ceremony; in reduced motion only the breath (first layer). */
export function tocarAbertura(elemento: ElementoSom): void {
  motor.tocar(abertura(elemento, movimentoReduzido()));
}

/** A chapter sealed. */
export function tocarSelo(): void {
  motor.tocar(selo());
}

/** The smallest tick: a step of a slider passes under the finger. Follows the touch-feedback setting. */
export const vibrarDeLeve = (): void => vibrar([8]);

/** For the sound test panel: fires the same pattern a level-up would. */
export const tocarVibracaoDeTeste = (): void => vibrar([20, 70, 20, 70, 60]);
