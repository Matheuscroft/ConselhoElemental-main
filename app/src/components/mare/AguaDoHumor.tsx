import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { tocarPonto, vibrarDeLeve } from '@/lib/audio';
import { DEGRAUS, degrauDe } from '@/lib/mare/registros';

const hex = (cor: string) => [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16));
const entre = (valor: number, cores: (degrau: number) => string): string => {
  const x = Math.max(-3, Math.min(3, valor)), baixo = Math.floor(x), alto = Math.min(3, baixo + 1), t = x - baixo, a = hex(cores(baixo)), b = hex(cores(alto));
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(' ')})`;
};
/** A cor da água para um valor que pode estar entre dois degraus (a figura acompanha o dedo). */
export function corDaAgua(valor: number, campo: 'cor' | 'brilho' = 'cor'): string {
  return entre(valor, degrau => degrauDe(degrau)[campo]);
}
/** A cor clara dos controles e das linhas: o brilho de cada degrau e, no mais alto, o ouro do miolo do lótus. */
export const CORES_VIVAS: readonly string[] = DEGRAUS.map(item => item.valor === 3 ? '#f0cf72' : item.brilho);
export const corViva = (valor: number): string => entre(valor, degrau => CORES_VIVAS[degrau + 3]);

export const usaMovimentoReduzido = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * A água do humor em miniatura: do redemoinho violeta ao lótus dourado, em sete figuras, sem vermelho. As imagens saem da
 * mesma cena da flor viva (`flor-cena.ts`). `valor` nulo é a água em repouso, sem registro; `titulo` vazio esconde do leitor de tela.
 */
export function AguaDoHumor({ valor, tamanho, titulo }: { valor: number | null; tamanho?: number; titulo?: string }) {
  const nome = titulo ?? (valor === null ? 'Água em repouso, sem registro' : `Água: ${degrauDe(valor).nome}`);
  return <img className="mare-agua" src={`/mare/flor-${valor === null ? 'repouso' : valor + 3}.webp`} width={tamanho} height={tamanho} alt={nome} draggable={false} decoding="async" />;
}

/** O sinal de que um degrau passou debaixo do dedo: um toque no aparelho e uma nota d'água, mais alta a cada degrau. */
export const passarDegrau = (valor: number) => { vibrarDeLeve(); tocarPonto('agua', valor + 3); };

/**
 * A régua de sete degraus (−3 a +3). O pino corre solto com o dedo (`aoArrastar`, com casas decimais) e assenta no degrau
 * mais próximo ao soltar (`aoMudar`). No teclado: setas, Home e End. `aria-valuetext` diz o nome do degrau.
 */
export function ReguaDoHumor({ valor, solto = null, aoArrastar, aoMudar, rotulo = 'Humor', nomeDe = (v: number) => degrauDe(v).nome, cores = CORES_VIVAS, pontas = ['Muito desagradável', 'Muito agradável'] }: {
  valor: number; solto?: number | null; aoArrastar: (valor: number | null) => void; aoMudar: (valor: number) => void;
  rotulo?: string; nomeDe?: (valor: number) => string; cores?: readonly string[]; pontas?: readonly [string, string];
}) {
  const trilho = useRef<HTMLDivElement>(null), arrastando = useRef(false);
  const mudar = (novo: number) => { const limitado = Math.max(-3, Math.min(3, novo)); if (limitado !== valor) { passarDegrau(limitado); aoMudar(limitado); } };
  const doPonteiro = (evento: PointerEvent) => {
    const caixa = trilho.current?.getBoundingClientRect();
    if (!caixa?.width) return;
    const livre = Math.max(-3, Math.min(3, ((evento.clientX - caixa.left) / caixa.width) * 6 - 3));
    aoArrastar(livre); mudar(Math.round(livre));
  };
  const soltar = () => { if (arrastando.current) { arrastando.current = false; aoArrastar(null); } };
  const teclas = (evento: KeyboardEvent) => {
    const passo = evento.key === 'ArrowRight' || evento.key === 'ArrowUp' ? 1 : evento.key === 'ArrowLeft' || evento.key === 'ArrowDown' ? -1 : 0;
    if (passo) { evento.preventDefault(); mudar(valor + passo); }
    else if (evento.key === 'Home') { evento.preventDefault(); mudar(-3); }
    else if (evento.key === 'End') { evento.preventDefault(); mudar(3); }
  };
  return <div className="mare-regua">
    <div className="mare-regua-trilho" role="slider" tabIndex={0} aria-label={rotulo} aria-orientation="horizontal" data-arrastando={solto === null ? undefined : ''}
      aria-valuemin={-3} aria-valuemax={3} aria-valuenow={valor} aria-valuetext={nomeDe(valor)} onKeyDown={teclas}
      onPointerDown={evento => { arrastando.current = true; evento.currentTarget.setPointerCapture(evento.pointerId); doPonteiro(evento); }}
      onPointerMove={evento => { if (arrastando.current) doPonteiro(evento); }} onPointerUp={soltar} onPointerCancel={soltar}>
      <span className="mare-regua-linha" style={{ background: `linear-gradient(90deg, ${cores.join(', ')})` }} />
      <div ref={trilho} className="mare-regua-curso">
        {DEGRAUS.map(item => <span key={item.valor} className="mare-regua-marca" data-ativa={item.valor === valor ? '' : undefined} style={{ left: `${((item.valor + 3) / 6) * 100}%` }} />)}
        <span className="mare-regua-pino" style={{ left: `${(((solto ?? valor) + 3) / 6) * 100}%`, '--pino': cores[valor + 3] } as CSSProperties} />
      </div>
    </div>
    <div className="mare-regua-pontas" aria-hidden="true"><span>{pontas[0]}</span><span>{pontas[1]}</span></div>
  </div>;
}
