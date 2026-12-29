import { useEffect, useId, useRef, useState } from 'react';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import type { Refeicao, Totais } from '@/lib/alimentacao/dia';
import type { Meta } from '@/lib/alimentacao/metas';

const n = (valor: number) => valor.toLocaleString('pt-BR');
/** A superfície do caldo vista de cima, dentro da boca: sobe de 16 unidades abaixo (interior escuro) até cobrir a boca. */
const CURSO = 18;
const NIVEL_SEM_META = 0.6;
/** Chamas: [centro, altura, meia-largura]; a ponta é fina e a altura varia. */
const CHAMAS = [[78, 30, 12], [99, 44, 15], [121, 54, 16], [142, 40, 14], [162, 28, 11]] as const;
const FOGO_Y = 210;
const chama = (cx: number, h: number, w: number) => `M${cx - w} ${FOGO_Y} C${cx - w} ${FOGO_Y - h * .4} ${cx - w * .2} ${FOGO_Y - h * .65} ${cx} ${FOGO_Y - h} C${cx + w * .2} ${FOGO_Y - h * .65} ${cx + w} ${FOGO_Y - h * .4} ${cx + w} ${FOGO_Y} Z`;
const BOLHAS = [[-22, 0], [4, 2], [26, 4], [-6, 5]] as const;

/** A cor do caldo é a do macro que mais deu calorias no dia, a mesma das barras. Sem macros, a terra do módulo. */
function corDoCaldo(totais: Totais) {
  const partes = [['proteina', totais.proteina * 4], ['carbo', totais.carbo * 4], ['gordura', totais.gordura * 9]] as const;
  const [campo, valor] = partes.reduce((maior, atual) => atual[1] > maior[1] ? atual : maior);
  return valor > 0 ? campo : 'terra';
}

/** A refeição do momento: a pela hora entre as que a página tem; se a pessoa mudou a lista, a que cai na mesma fatia do dia. */
export function refeicaoDoMomento(refeicoes: readonly Refeicao[], agora: Date): Refeicao | null {
  if (!refeicoes.length) return null;
  const hora = agora.getHours();
  const preferida = hora < 10 ? 'cafe' : hora < 15 ? 'almoco' : hora < 18 ? 'lanche' : hora < 22 ? 'jantar' : 'ceia';
  return refeicoes.find(item => item.id === preferida) ?? refeicoes[Math.min(refeicoes.length - 1, Math.floor(hora / 24 * refeicoes.length))];
}

/** Viva só quando a peça está na tela e a aba está à vista. */
function useViva(alvo: React.RefObject<HTMLElement | null>) {
  const [naTela, setNaTela] = useState(true), [aberta, setAberta] = useState(() => typeof document === 'undefined' || !document.hidden);
  useEffect(() => {
    const el = alvo.current;
    const olho = el && typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((avisos) => setNaTela(avisos[avisos.length - 1].isIntersecting)) : null;
    if (el) olho?.observe(el);
    const aba = () => setAberta(!document.hidden);
    document.addEventListener('visibilitychange', aba);
    return () => { olho?.disconnect(); document.removeEventListener('visibilitychange', aba); };
  }, [alvo]);
  return naTela && aberta;
}

interface Props {
  totais: Totais;
  meta: Meta | null;
  /** A refeição que o toque abre. */
  refeicao: Refeicao | null;
  /** O dia não aceita mais lançamentos. */
  bloqueado?: boolean;
  /** O dia mostrado: trocar de dia não conta como alimento lançado. */
  dia: string;
  onLancar: () => void;
}

/**
 * O caldeirão do dia: o nível do caldo é kcal ÷ meta, a cor é a do macro dominante, e lançar um alimento despeja um fio no caldo.
 * É também o controle que abre o "Adicionar" da refeição do momento.
 */
export function PecaCaldeirao({ totais, meta, refeicao, bloqueado = false, dia, onLancar }: Props) {
  const idCorte = useId();
  const caixa = useRef<HTMLButtonElement>(null);
  const reduzido = useMotionPreference();
  const viva = useViva(caixa) && !reduzido;
  const [visto, setVisto] = useState({ dia, kcal: totais.kcal });
  const [despejo, setDespejo] = useState(0);
  // O aumento do total é a única pista de que algo foi lançado; derivado no render, sem mexer no store.
  if (visto.dia !== dia || visto.kcal !== totais.kcal) {
    setVisto({ dia, kcal: totais.kcal });
    if (visto.dia === dia && totais.kcal > visto.kcal) setDespejo(atual => atual + 1);
  }

  const razao = meta && meta.kcal > 0 ? totais.kcal / meta.kcal : null;
  const nivel = razao === null ? NIVEL_SEM_META : Math.min(1, razao);
  const transborda = razao !== null && razao > 1;
  const desce = (1 - nivel) ** 1.6 * CURSO;
  const nome = refeicao?.nome ?? 'refeição';
  const rotulo = `Caldeirão: ${n(totais.kcal)} kcal${meta ? ` de ${n(meta.kcal)}` : ''}.${bloqueado ? '' : ` Toque para lançar no ${nome}`}`;

  return <button ref={caixa} type="button" className="caldeirao-peca" disabled={bloqueado || !refeicao} aria-label={rotulo}
    data-caldo={corDoCaldo(totais)} data-viva={viva ? '' : undefined} data-transborda={transborda ? '' : undefined} onClick={onLancar}>
    <svg viewBox="0 0 240 226" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={idCorte}><ellipse cx="120" cy="74" rx="46" ry="8" /></clipPath>
        <linearGradient id={`${idCorte}-ferro`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" className="caldeirao-peca-f0" /><stop offset=".2" className="caldeirao-peca-f1" /><stop offset=".48" className="caldeirao-peca-f2" /><stop offset="1" className="caldeirao-peca-f3" />
        </linearGradient>
        <linearGradient id={`${idCorte}-fogo`} x1="0" x2="0" y1="1" y2="0"><stop offset="0" className="caldeirao-peca-g0" /><stop offset="1" className="caldeirao-peca-g1" /></linearGradient>
        <linearGradient id={`${idCorte}-quente`} x1="0" x2="0" y1="0" y2="1"><stop offset=".5" className="caldeirao-peca-q0" /><stop offset="1" className="caldeirao-peca-q1" /></linearGradient>
        <radialGradient id={`${idCorte}-espelho`}><stop offset="0" className="caldeirao-peca-e0" /><stop offset="1" className="caldeirao-peca-e1" /></radialGradient>
        <radialGradient id={`${idCorte}-halo`}><stop offset="0" className="caldeirao-peca-h0" /><stop offset="1" className="caldeirao-peca-h1" /></radialGradient>
        <radialGradient id={`${idCorte}-brasa`}><stop offset="0" className="caldeirao-peca-b0" /><stop offset="1" className="caldeirao-peca-b1" /></radialGradient>
      </defs>
      <ellipse className="caldeirao-peca-brasa" cx="120" cy="196" rx="96" ry="30" fill={`url(#${idCorte}-brasa)`} />
      <g className="caldeirao-peca-toras">
        <rect x="66" y="206" width="108" height="10" rx="5" transform="rotate(6 120 211)" />
        <rect x="66" y="206" width="108" height="10" rx="5" transform="rotate(-6 120 211)" />
        <rect x="78" y="213" width="84" height="8" rx="4" />
      </g>
      <g className="caldeirao-peca-fogo">
        {CHAMAS.map(([cx, h, w]) => <g key={cx} className="caldeirao-peca-chama">
          <path fill={`url(#${idCorte}-fogo)`} d={chama(cx, h, w)} />
          <path className="caldeirao-peca-miolo" d={chama(cx, h * .55, w * .45)} />
        </g>)}
      </g>
      <g transform="translate(0 -12)">
      <path className="caldeirao-peca-pe" d="M74 188 L68 206 Q68 210 73 210 L88 210 Q92 210 91 205 L88 192 Z" />
      <path className="caldeirao-peca-pe" d="M166 188 L172 206 Q172 210 167 210 L152 210 Q148 210 149 205 L152 192 Z" />
      <circle className="caldeirao-peca-asa" cx="40" cy="104" r="13" />
      <circle className="caldeirao-peca-asa" cx="200" cy="104" r="13" />
      <path className="caldeirao-peca-corpo" fill={`url(#${idCorte}-ferro)`} d="M72 76 C28 86 22 148 58 180 C84 200 156 200 182 180 C218 148 212 86 168 76 Z" />
      <path className="caldeirao-peca-quente" fill={`url(#${idCorte}-quente)`} d="M72 76 C28 86 22 148 58 180 C84 200 156 200 182 180 C218 148 212 86 168 76 Z" />
      <path className="caldeirao-peca-reflexo" d="M50 118 C48 140 56 160 72 174" />
      <ellipse className="caldeirao-peca-boca" cx="120" cy="74" rx="50" ry="10" />
      <g clipPath={`url(#${idCorte})`}>
        <g className="caldeirao-peca-nivel" style={{ transform: `translateY(${desce}px)` }}>
          <g key={despejo} className="caldeirao-peca-ondula">
            <ellipse className="caldeirao-peca-caldo" cx="120" cy="74" rx="52" ry="9" fill={`url(#${idCorte}-espelho)`} />
            <ellipse className="caldeirao-peca-brilho" cx="108" cy="73" rx="16" ry="2.2" />
            {despejo > 0 && <ellipse className="caldeirao-peca-anel-onda" cx="120" cy="74" rx="22" ry="3.5" />}
          </g>
          {nivel > 0.3 && BOLHAS.map(([x, atraso], i) => <circle key={i} className="caldeirao-peca-bolha" cx={120 + x} cy="74" r={1.6 + (i % 2)} style={{ '--atraso': atraso } as React.CSSProperties} />)}
        </g>
      </g>
      <ellipse className="caldeirao-peca-borda" cx="120" cy="74" rx="50" ry="10" />
      <ellipse className="caldeirao-peca-halo" cx="120" cy="60" rx="58" ry="28" fill={`url(#${idCorte}-halo)`} />
      <path className="caldeirao-peca-borda-luz" d="M82 70 C94 63 146 63 158 70" />
      {transborda && <g className="caldeirao-peca-escorre">
        <path d="M74 80 C72 92 72 102 75 112 C79 102 79 92 74 80 Z" />
        <path d="M166 80 C168 94 168 106 165 118 C161 106 161 92 166 80 Z" />
      </g>}
      <g className="caldeirao-peca-vapor">
        <path d="M104 62 C98 50 110 44 104 30" /><path d="M122 60 C116 46 128 38 122 22" /><path d="M140 62 C134 52 146 46 140 34" />
      </g>
      {despejo > 0 && <g key={`fio-${despejo}`} className="caldeirao-peca-fio">
        <rect x="117" y="0" width="6" height="72" />
        <circle cx="120" cy="72" r="5" />
      </g>}
      </g>
    </svg>
    <span className="caldeirao-peca-num"><b>{n(totais.kcal)}</b><small>{meta ? `de ${n(meta.kcal)} kcal` : 'kcal'}</small></span>
  </button>;
}
