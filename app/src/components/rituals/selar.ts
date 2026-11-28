import type { ElementId } from '@/types';

/** Quanto se segura o selo para concluir. Mude aqui: o resto (quadrantes, anel, sons) acompanha. */
export const TEMPO_DE_SELAR_MS = 2000;
export const QUADRANTES_DO_SELO = 4;
/** Por quanto tempo a mensagem de conclusão fica na tela. */
export const MENSAGEM_DE_SELO_MS = 1600;
export const TEXTO_DE_SELO = 'Ritual selado.';
const PARTICULAS = 10;
/** Duração das partículas: o beat "conjure" (720 ms). */
const VOO_DAS_PARTICULAS_MS = 720;

export interface ProgressoDeSelar {
  /** 0 a 1. */
  fracao: number;
  /** Quadrantes acesos: um por fatia do tempo total. */
  acesos: number;
  completo: boolean;
}

/** Cálculo puro do quanto já foi segurado. Entradas inválidas valem zero. */
export function progressoDeSelar(decorridoMs: number, total = TEMPO_DE_SELAR_MS, quadrantes = QUADRANTES_DO_SELO): ProgressoDeSelar {
  const t = Number.isFinite(total) && total > 0 ? total : TEMPO_DE_SELAR_MS;
  const d = Number.isFinite(decorridoMs) && decorridoMs > 0 ? decorridoMs : 0;
  const fracao = Math.min(1, d / t);
  const completo = d >= t;
  return { fracao, acesos: completo ? quadrantes : Math.min(quadrantes, Math.floor(fracao * quadrantes)), completo };
}

/**
 * Estouro do selo: partículas do elemento e do ouro saltam do selo e a voz do Conselho diz uma frase curta.
 * Vive direto no corpo da página, porque a carta concluída sai da lista no mesmo instante.
 * Só transform e opacity; em movimento reduzido não há partículas, só a mensagem.
 */
export function estourarSelo(alvo: Element | null, elemento: ElementId, reduzido: boolean, texto: string = TEXTO_DE_SELO): void {
  if (typeof document === 'undefined') return;
  const caixa = alvo?.getBoundingClientRect();
  const x = caixa ? caixa.left + caixa.width / 2 : window.innerWidth / 2;
  const y = caixa ? caixa.top + caixa.height / 2 : window.innerHeight / 2;
  const raiz = document.createElement('div');
  raiz.className = 'rc-estouro';
  raiz.setAttribute('aria-hidden', 'true');
  raiz.style.left = `${x}px`;
  raiz.style.top = `${y}px`;
  if (!reduzido) {
    for (let i = 0; i < PARTICULAS; i += 1) {
      const angulo = (i / PARTICULAS) * Math.PI * 2 + (i % 2) * 0.3;
      const raio = 44 + (i % 3) * 18;
      const p = document.createElement('i');
      p.style.setProperty('--dx', `${Math.round(Math.cos(angulo) * raio)}px`);
      p.style.setProperty('--dy', `${Math.round(Math.sin(angulo) * raio)}px`);
      p.style.background = i % 2 === 0 ? `var(--element-${elemento})` : 'rgb(var(--el-gold))';
      p.style.animationDuration = `${VOO_DAS_PARTICULAS_MS}ms`;
      raiz.appendChild(p);
    }
  }
  const mensagem = document.createElement('div');
  mensagem.className = 'rc-mensagem';
  mensagem.setAttribute('role', 'status');
  mensagem.dataset.element = elemento;
  mensagem.textContent = texto;
  mensagem.style.top = `${Math.max(16, y - 64)}px`;
  mensagem.style.animationDuration = `${MENSAGEM_DE_SELO_MS}ms`;
  document.body.append(raiz, mensagem);
  window.setTimeout(() => { raiz.remove(); mensagem.remove(); }, MENSAGEM_DE_SELO_MS + 100);
}
