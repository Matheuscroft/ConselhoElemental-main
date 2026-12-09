import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { DEGRAUS, degrauDe } from '@/lib/mare/registros';

const centro = 100, raio = 56, passos = 144;
const hex = (cor: string) => [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16));
/** A cor da água para um valor que pode estar entre dois degraus (a figura acompanha o dedo). */
export function corDaAgua(valor: number, campo: 'cor' | 'brilho' = 'cor'): string {
  const x = Math.max(-3, Math.min(3, valor)), baixo = Math.floor(x), alto = Math.min(3, baixo + 1), t = x - baixo;
  const a = hex(degrauDe(baixo)[campo]), b = hex(degrauDe(alto)[campo]);
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(' ')})`;
}

/** Os parâmetros da forma em cada degrau: quantas pontas ou pétalas, quão fundas, e se são pontudas (tempestade) ou redondas (flor). */
const FORMAS = [
  { k: 9, fundo: .24, ponta: 1 }, { k: 7, fundo: .15, ponta: .8 }, { k: 5, fundo: .06, ponta: .3 }, { k: 5, fundo: 0, ponta: 0 },
  { k: 5, fundo: .08, ponta: -.2 }, { k: 6, fundo: .17, ponta: -.6 }, { k: 8, fundo: .26, ponta: -1 },
] as const;
const entre = (a: number, b: number, t: number) => a + (b - a) * t;

/** O contorno da água: círculo liso no neutro, pontas e picos para baixo, pétalas redondas para cima. */
export function contornoDaAgua(valor: number): string {
  const x = Math.max(-3, Math.min(3, valor)) + 3, i = Math.min(5, Math.floor(x)), t = x - i;
  const k = Math.round(entre(FORMAS[i].k, FORMAS[i + 1].k, t)), fundo = entre(FORMAS[i].fundo, FORMAS[i + 1].fundo, t), ponta = entre(FORMAS[i].ponta, FORMAS[i + 1].ponta, t);
  const pontos: string[] = [];
  for (let n = 0; n < passos; n += 1) {
    const ang = (n / passos) * Math.PI * 2 - Math.PI / 2;
    const ciclo = ((ang * k) / (Math.PI * 2)) % 1;
    const triangulo = 1 - 4 * Math.abs((ciclo < 0 ? ciclo + 1 : ciclo) - .5);
    const onda = Math.cos(ang * k);
    const petala = 2 * Math.abs(Math.cos((ang * k) / 2)) ** .8 - 1;
    // Ponta positiva = picos; negativa = pétalas; perto de zero = ondas suaves.
    const forma = ponta >= 0 ? entre(onda, triangulo, ponta) : entre(onda, petala, -ponta);
    const r = raio * (1 + fundo * forma);
    pontos.push(`${(centro + r * Math.cos(ang)).toFixed(2)},${(centro + r * Math.sin(ang)).toFixed(2)}`);
  }
  return `M${pontos.join('L')}Z`;
}

export const usaMovimentoReduzido = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** O valor que se mexe devagar até o alvo; com movimento reduzido, vai direto. */
function useValorSuave(alvo: number): number {
  const [valor, setValor] = useState(alvo), atual = useRef(alvo);
  useEffect(() => {
    if (usaMovimentoReduzido()) return;
    let quadro = 0;
    const passo = () => {
      const falta = alvo - atual.current;
      atual.current = Math.abs(falta) < .01 ? alvo : atual.current + falta * .22;
      setValor(atual.current);
      if (atual.current !== alvo) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [alvo]);
  // Com movimento reduzido a figura vai direto ao alvo.
  return usaMovimentoReduzido() ? alvo : valor;
}

/**
 * A água do humor: muda de cor e de forma em sete degraus, da tempestade (violeta-escuro, pontiaguda, gotas) ao lago parado
 * (azul-acinzentado, liso) e à flor d'água (dourado-turquesa, pétalas, brilho). Sem vermelho. Com movimento reduzido só a cor muda.
 * `valor` nulo é a água em repouso, sem registro.
 */
export function AguaDoHumor({ valor, tamanho = 180, titulo, energia = null }: { valor: number | null; tamanho?: number; titulo?: string; energia?: number | null }) {
  const id = useId().replace(/:/g, '');
  const alvo = valor ?? 0, suave = useValorSuave(alvo), energiaSuave = useValorSuave(energia ?? 0);
  const reduzido = usaMovimentoReduzido();
  const forma = reduzido ? 0 : suave;
  const cor = valor === null ? 'rgb(93 131 153)' : corDaAgua(suave), brilho = corDaAgua(suave, 'brilho');
  const tempestade = reduzido ? 0 : Math.max(0, -suave - 1) / 2, flor = reduzido ? 0 : Math.max(0, suave - 1) / 2;
  // A energia muda o tamanho e a luz da água (baixa: menor e mais apagada; alta: maior e com halo). Com movimento reduzido, nada disso.
  const e = reduzido || energia === null ? 0 : energiaSuave;
  const escala = 1 + e * .05, apagada = 1 + Math.min(0, e) * .1, halo = Math.max(0, e) / 3;
  const gotas = [[34, 52, 7], [168, 44, 5], [158, 150, 6], [44, 156, 4]] as const;
  return <svg className="mare-agua" viewBox="0 0 200 200" width={tamanho} height={tamanho} role="img" aria-label={titulo ?? (valor === null ? 'Água em repouso, sem registro' : `Água: ${degrauDe(valor).nome}`)}>
    <defs>
      <radialGradient id={`${id}-g`} cx="40%" cy="32%" r="78%"><stop offset="0" stopColor={brilho} /><stop offset="1" stopColor={cor} /></radialGradient>
      <radialGradient id={`${id}-b`}><stop offset="0" stopColor={brilho} stopOpacity=".55" /><stop offset="1" stopColor={brilho} stopOpacity="0" /></radialGradient>
    </defs>
    {flor > 0 && <circle cx={centro} cy={centro} r={92} fill={`url(#${id}-b)`} opacity={flor} />}
    {halo > 0 && <circle cx={centro} cy={centro} r={raio * 1.5} fill={`url(#${id}-b)`} opacity={halo * .8} />}
    <g transform={`translate(${centro} ${centro}) scale(${escala}) translate(${-centro} ${-centro})`} opacity={apagada}>
      <path d={contornoDaAgua(forma)} fill={`url(#${id}-g)`} stroke={brilho} strokeOpacity=".5" strokeWidth="1.5" />
    </g>
    {flor > 0 && <circle cx={centro} cy={centro} r={raio * .34} fill={brilho} opacity={flor * .55} />}
    {gotas.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={brilho} opacity={tempestade * .75} />)}
  </svg>;
}

/**
 * A régua de sete degraus (−3 a +3): arrasta-se para o lado, o celular vibra a cada degrau e o teclado funciona
 * (setas, Home, End). `aria-valuetext` diz o nome do degrau.
 */
export function ReguaDoHumor({ valor, aoMudar, rotulo = 'Humor', nomeDe = (v: number) => degrauDe(v).nome, cores = DEGRAUS.map(item => item.cor), pontas = ['Muito desagradável', 'Muito agradável'] }: {
  valor: number; aoMudar: (valor: number) => void; rotulo?: string; nomeDe?: (valor: number) => string; cores?: readonly string[]; pontas?: readonly [string, string];
}) {
  const trilho = useRef<HTMLDivElement>(null), arrastando = useRef(false);
  const mudar = (novo: number) => {
    const limitado = Math.max(-3, Math.min(3, novo));
    if (limitado === valor) return;
    try { navigator.vibrate?.(8); } catch { /* sem vibração */ }
    aoMudar(limitado);
  };
  const doPonteiro = (evento: PointerEvent) => {
    const caixa = trilho.current?.getBoundingClientRect();
    if (!caixa?.width) return;
    mudar(Math.round(((evento.clientX - caixa.left) / caixa.width) * 6) - 3);
  };
  const teclas = (evento: KeyboardEvent) => {
    const passo = evento.key === 'ArrowRight' || evento.key === 'ArrowUp' ? 1 : evento.key === 'ArrowLeft' || evento.key === 'ArrowDown' ? -1 : 0;
    if (passo) { evento.preventDefault(); mudar(valor + passo); }
    else if (evento.key === 'Home') { evento.preventDefault(); mudar(-3); }
    else if (evento.key === 'End') { evento.preventDefault(); mudar(3); }
  };
  const posicao = ((valor + 3) / 6) * 100;
  return <div className="mare-regua">
    <div ref={trilho} className="mare-regua-trilho" role="slider" tabIndex={0} aria-label={rotulo} aria-orientation="horizontal"
      aria-valuemin={-3} aria-valuemax={3} aria-valuenow={valor} aria-valuetext={nomeDe(valor)} onKeyDown={teclas}
      onPointerDown={evento => { arrastando.current = true; evento.currentTarget.setPointerCapture(evento.pointerId); doPonteiro(evento); }}
      onPointerMove={evento => { if (arrastando.current) doPonteiro(evento); }}
      onPointerUp={() => { arrastando.current = false; }} onPointerCancel={() => { arrastando.current = false; }}>
      <span className="mare-regua-linha" style={{ background: `linear-gradient(90deg, ${cores.join(', ')})` }} />
      {DEGRAUS.map(item => <span key={item.valor} className="mare-regua-marca" data-ativa={item.valor === valor ? '' : undefined} style={{ left: `${((item.valor + 3) / 6) * 100}%` }} />)}
      <span className="mare-regua-pino" style={{ left: `${posicao}%`, background: cores[valor + 3] }} />
    </div>
    <div className="mare-regua-pontas" aria-hidden="true"><span>{pontas[0]}</span><span>{pontas[1]}</span></div>
  </div>;
}
