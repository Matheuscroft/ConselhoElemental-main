import type { ElementId } from '@/types';

/**
 * Quanto se segura o selo para concluir. Mude aqui: o resto (quadrantes, anel, sons) acompanha.
 * 1,5 s: o hold medido no vídeo do Bonfire (Scrolltide), de 0,68 s a 2,15 s (BONFIRE-ANALISE.md).
 */
export const TEMPO_DE_SELAR_MS = 1500;
export const QUADRANTES_DO_SELO = 4;
/** Por quanto tempo a mensagem de conclusão fica na tela. */
export const MENSAGEM_DE_SELO_MS = 1600;
export const TEXTO_DE_SELO = 'Encargo selado.';
/** Dica "Segure para selar": some para sempre depois do primeiro selar completo (só este aparelho). */
export const CHAVE_DICA_SELAR = 'ce:dica-selar-vista';
export const TEXTO_DA_DICA_DE_SELAR = 'Segure para selar';
type ArmazemMinimo = Pick<Storage, 'getItem' | 'setItem'>;
const armazemPadrao = (): ArmazemMinimo | null => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } };
/** A pessoa já selou uma vez? Sem armazenamento ou com erro, vale "não": a dica aparece, nada quebra. */
export function dicaDeSelarJaVista(armazem: ArmazemMinimo | null = armazemPadrao()): boolean {
  try { return armazem?.getItem(CHAVE_DICA_SELAR) === '1'; } catch { return false; }
}
/** Registra o primeiro selar completo. Falha em silêncio. */
export function marcarDicaDeSelarVista(armazem: ArmazemMinimo | null = armazemPadrao()): void {
  try { armazem?.setItem(CHAVE_DICA_SELAR, '1'); } catch { /* sem armazenamento */ }
}
const PARTICULAS = 14;
/** Pontos do contorno irregular das camadas de chama. */
const PONTOS_DO_CONTORNO = 28;
/** Rótulos do hold e onde trocam (fração do hold): "Keep holding / Getting warm / Point of no return" do original, em 35% e 72%. */
export const ROTULOS_DO_SELO: readonly { ate: number; texto: string }[] = [
  { ate: 0.35, texto: 'Segure…' },
  { ate: 0.72, texto: 'Esquentando…' },
  { ate: 1.01, texto: 'Sem volta…' },
];
/** Último trecho do hold em que o selo treme, crescendo até o fim. */
export const TREMIDA_FINAL_MS = 1000;
/** Quanto o selo cresce, no máximo, ao chegar ao fim do hold (escala 1 vira 1.16). */
export const CRESCIMENTO_DO_SELO = 0.16;
/** Tremida: amplitude máxima em px e em graus, atingida no instante em que o hold fecha. */
export const TREMIDA_MAX_PX = 3.5;
export const TREMIDA_MAX_GRAUS = 3;
/** Soltar antes do fim: o selo recua em no máximo este tempo (proporcional ao que já tinha avançado). */
export const RECUO_MAX_MS = 240;
/** Vibração curta ao concluir, só onde existe navigator.vibrate. */
export const VIBRACAO_DO_SELO_MS = 18;
/** Duração das partículas: o beat "conjure" (720 ms). */
const VOO_DAS_PARTICULAS_MS = 720;
/** Atraso entre brasas do estouro (o --ds-stagger, 60 ms, pela metade). */
const ATRASO_DA_BRASA_MS = 36;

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

/** Rótulo do hold para a fração segurada. */
export function rotuloDoSelo(fracao: number): string {
  const f = Number.isFinite(fracao) ? Math.max(0, fracao) : 0;
  return (ROTULOS_DO_SELO.find((r) => f < r.ate) ?? ROTULOS_DO_SELO[ROTULOS_DO_SELO.length - 1]).texto;
}

/**
 * Contorno irregular e estável de uma camada de chama, como polygon() em %: raio 50% modulado por três senos
 * (o ruído de baixa, média e alta frequência da borda queimada). A mesma semente dá sempre o mesmo contorno.
 */
export function contornoDeChama(semente: number, pontos = PONTOS_DO_CONTORNO): string {
  const s = Number.isFinite(semente) ? semente : 0;
  const n = Math.max(8, Math.floor(pontos));
  const fases = [s * 1.7 + 0.3, s * 2.9 + 1.1, s * 4.3 + 2.2];
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const r = 1 + 0.07 * Math.sin(3 * a + fases[0]) + 0.05 * Math.sin(5 * a + fases[1]) + 0.035 * Math.sin(11 * a + fases[2]);
    const raio = Math.min(50, 45 * r);
    return `${(50 + raio * Math.cos(a)).toFixed(1)}% ${(50 + raio * Math.sin(a)).toFixed(1)}%`;
  }).join(', ');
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
    // O fogo: halo de carvão, borda com a luz do elemento e núcleo escuro, cada um com contorno próprio. Só transform e opacity.
    const fogo = document.createElement('div');
    fogo.className = 'rc-fogo';
    fogo.dataset.element = elemento;
    fogo.style.setProperty('--contorno-a', contornoDeChama(1));
    fogo.style.setProperty('--contorno-b', contornoDeChama(4.7));
    for (const camada of ['halo', 'borda', 'nucleo']) {
      const c = document.createElement('i');
      c.className = `rc-fogo-${camada}`;
      fogo.appendChild(c);
    }
    raiz.appendChild(fogo);
    for (let i = 0; i < PARTICULAS; i += 1) {
      // Brasas sobem em leque (como as centelhas do original) e as cinzas escuras caem menos.
      const angulo = -Math.PI / 2 + ((i / (PARTICULAS - 1)) - 0.5) * Math.PI * 1.15;
      const raio = 52 + (i % 4) * 22;
      const p = document.createElement('i');
      p.style.setProperty('--dx', `${Math.round(Math.cos(angulo) * raio)}px`);
      p.style.setProperty('--dy', `${Math.round(Math.sin(angulo) * raio)}px`);
      p.style.background = i % 3 === 2 ? 'color-mix(in srgb, rgb(var(--el-gold)) 30%, black)' : i % 3 === 0 ? `var(--element-${elemento})` : 'rgb(var(--el-gold))';
      p.style.animationDelay = `${(i % 5) * ATRASO_DA_BRASA_MS}ms`;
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

/** Preenchimento de cada bloco, de 0 a 1, contínuo: o bloco n enche durante a fatia n do hold. O último fecha junto com o hold. */
export function blocosDoSelo(fracao: number, quadrantes = QUADRANTES_DO_SELO): number[] {
  const f = Number.isFinite(fracao) ? Math.min(1, Math.max(0, fracao)) : 0;
  return Array.from({ length: quadrantes }, (_, n) => Math.min(1, Math.max(0, f * quadrantes - n)));
}

/** Escala do selo: 1 no começo e 1 + CRESCIMENTO_DO_SELO no fim, com suavização (smoothstep) só na apresentação. */
export function escalaDoSelo(fracao: number): number {
  const f = Number.isFinite(fracao) ? Math.min(1, Math.max(0, fracao)) : 0;
  return 1 + CRESCIMENTO_DO_SELO * f * f * (3 - 2 * f);
}

export interface TremidaDoSelo {
  /** 0 a 1: quanto da tremida vale agora (0 fora do último segundo). */
  intensidade: number;
  x: number;
  giro: number;
}

/** Tremida do último segundo do hold: pequena, deterministica no tempo, crescente, e zero quando o hold fecha. */
export function tremidaDoSelo(decorridoMs: number, total = TEMPO_DE_SELAR_MS, janela = TREMIDA_FINAL_MS): TremidaDoSelo {
  const d = Number.isFinite(decorridoMs) ? decorridoMs : 0;
  const j = Math.min(janela, total);
  if (d <= total - j || d >= total) return { intensidade: 0, x: 0, giro: 0 };
  const intensidade = (d - (total - j)) / j;
  const fase = d * 0.12;
  return { intensidade, x: Math.sin(fase) * TREMIDA_MAX_PX * intensidade, giro: Math.sin(fase * 0.83 + 1) * TREMIDA_MAX_GRAUS * intensidade };
}

/** Duração do recuo ao soltar: proporcional ao progresso que havia. */
export const duracaoDoRecuo = (fracao: number): number => RECUO_MAX_MS * Math.min(1, Math.max(0, Number.isFinite(fracao) ? fracao : 0));

/** Progresso durante o recuo: desce de `de` a 0 em curva quadrática, sem salto no começo. */
export function fracaoNoRecuo(de: number, desdeSoltarMs: number): number {
  const dur = duracaoDoRecuo(de);
  if (dur <= 0 || desdeSoltarMs >= dur) return 0;
  const u = Math.max(0, desdeSoltarMs) / dur;
  return de * (1 - u) * (1 - u);
}
