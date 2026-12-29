import { useEffect, useId, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { duracao } from '@/lib/repouso/noites';
import { arco, lua, minutoNoMostrador, naVolta, ponto, relogioEm } from '@/lib/repouso/relogio';

const C = 120;
const emMinutos = (hora: string): number => { const [h, m] = hora.split(':').map(Number); return h * 60 + m; };
const HORAS = [[0, '0h'], [6, '6h'], [12, '12h'], [18, '18h']] as const;

type Pega = 'dorme' | 'acorda' | 'noite';

/** O pavio aceso: onde a noite começou (minuto do dia), quanto dura até a hora de acordar e a fração já queimada (0 a 1). */
export type Pavio = { inicio: number; minutos: number; queimado: number };

/** Viva só com o relógio na tela e a aba à vista: a faísca pulsa só então. */
function useViva(alvo: React.RefObject<Element | null>, ligado: boolean) {
  const [naTela, setNaTela] = useState(true), [aberta, setAberta] = useState(() => typeof document === 'undefined' || !document.hidden);
  useEffect(() => {
    const el = alvo.current;
    if (!ligado || !el) return;
    const olho = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((avisos) => setNaTela(avisos[avisos.length - 1].isIntersecting)) : null;
    olho?.observe(el);
    const aba = () => setAberta(!document.hidden);
    document.addEventListener('visibilitychange', aba);
    return () => { olho?.disconnect(); document.removeEventListener('visibilitychange', aba); };
  }, [alvo, ligado]);
  return naTela && aberta;
}

/**
 * O relógio de bolso da noite: mostrador de 24 h em latão, o arco do sono, a marca de onde a meta seria batida
 * e a lua que enche no centro. Com `aoAjustar`, vira o próprio controle: a lua marca a hora de dormir, o sol a de
 * acordar, e o arco arrasta os dois juntos. Sem noite, o mostrador fica à espera.
 */
export function RelogioDaNoite({ inicio, fim: acordar = null, minutos, meta, rotulo, legenda, aoAjustar, costume, semHoras = false, pavio }: {
  inicio: number | null; fim?: number | null; minutos: number; meta: number | null; rotulo: string; legenda: string;
  aoAjustar?: (dorme: string, acorda: string) => void;
  /** Onde as pegas esperam enquanto não há noite. */
  costume?: { dorme: string; acorda: string } | null;
  /** Quando os campos de hora já aparecem ao lado. */
  semHoras?: boolean;
  /** Enquanto se dorme: o arco da noite vira um pavio que queima, com a faísca no ponto de agora. */
  pavio?: Pavio | null;
}) {
  const id = useId().replace(/:/g, '');
  const desenho = useRef<SVGSVGElement>(null), arrasto = useRef<{ pega: Pega; folga: number } | null>(null);
  const [pegando, setPegando] = useState<Pega | null>(null);
  const bateu = meta !== null && minutos >= meta;
  const marca = inicio === null || meta === null ? null : [ponto(inicio + meta, 82, C), ponto(inicio + meta, 105, C)] as const;
  const dorme = inicio ?? emMinutos(costume?.dorme ?? '23:00');
  const acorda = inicio === null ? emMinutos(costume?.acorda ?? '07:00') : acordar ?? naVolta(inicio + minutos);
  const comprimento = acordar === null && inicio !== null ? minutos : naVolta(acorda - dorme);
  const controla = !!aoAjustar;
  const viva = useViva(desenho, !!pavio);
  const queima = pavio ? Math.max(0, Math.min(1, pavio.queimado)) : 0;
  const faisca = pavio ? ponto(pavio.inicio + pavio.minutos * queima, 92, C) : null;

  // No toque, segurar uma pega não pode rolar a página; fora delas a rolagem segue normal.
  useEffect(() => {
    const svg = desenho.current;
    if (!svg || !controla) return;
    const segurar = (evento: TouchEvent) => { if ((evento.target as Element).closest('[data-pega]')) evento.preventDefault(); };
    svg.addEventListener('touchstart', segurar, { passive: false });
    return () => svg.removeEventListener('touchstart', segurar);
  }, [controla]);

  const mudar = (novoDorme: number, novoAcorda: number) => {
    if (novoDorme === novoAcorda || (novoDorme === dorme && novoAcorda === acorda && inicio !== null)) return;
    navigator.vibrate?.(4);
    aoAjustar?.(relogioEm(novoDorme), relogioEm(novoAcorda));
  };
  const apontado = (evento: React.PointerEvent): number | null => {
    const svg = desenho.current, matriz = svg?.getScreenCTM();
    if (!matriz) return null;
    const p = new DOMPoint(evento.clientX, evento.clientY).matrixTransform(matriz.inverse());
    return minutoNoMostrador(p.x, p.y, C, C + 12);
  };
  const pegar = (pega: Pega) => (evento: React.PointerEvent) => {
    const em = apontado(evento);
    if (em === null) return;
    evento.preventDefault();
    desenho.current?.setPointerCapture(evento.pointerId);
    arrasto.current = { pega, folga: naVolta(em - (pega === 'acorda' ? acorda : dorme)) };
    setPegando(pega);
  };
  const arrastar = (evento: React.PointerEvent) => {
    const atual = arrasto.current, em = atual && apontado(evento);
    if (!atual || em === null) return;
    if (atual.pega === 'noite') { const novo = naVolta(em - atual.folga); mudar(novo, naVolta(novo + naVolta(acorda - dorme))); }
    else if (atual.pega === 'dorme') mudar(em, acorda);
    else mudar(dorme, em);
  };
  const soltar = () => { arrasto.current = null; setPegando(null); };
  const teclas = (pega: 'dorme' | 'acorda') => (evento: React.KeyboardEvent) => {
    const passo = ({ ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 60, PageDown: -60 } as Record<string, number>)[evento.key];
    if (!passo) return;
    evento.preventDefault();
    if (pega === 'dorme') mudar(naVolta(dorme + passo), acorda); else mudar(dorme, naVolta(acorda + passo));
  };

  const desenhado = <svg ref={desenho} className="repouso-relogio" data-estado={inicio === null ? 'vazio' : bateu ? 'meta' : 'curta'} data-controle={controla || undefined} data-pegando={pegando ?? undefined} data-pavio={pavio ? (queima >= 1 ? 'fim' : 'aceso') : undefined} data-viva={pavio && viva || undefined}
    viewBox="0 0 240 252" role={controla ? 'group' : 'img'} aria-label={`${controla ? rotulo : `${rotulo}. ${legenda}`}${pavio ? `. Pavio aceso, ${Math.round(queima * 100)}% queimado` : ''}`}
    onPointerMove={arrastar} onPointerUp={soltar} onPointerCancel={soltar}>
    <defs>
      <linearGradient id={`${id}-latao`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f3dc97" /><stop offset=".45" stopColor="#c59a46" /><stop offset=".7" stopColor="#8a6a2e" /><stop offset="1" stopColor="#dcbb6c" />
      </linearGradient>
      <radialGradient id={`${id}-ceu`} cx=".5" cy=".35" r=".75">
        <stop offset="0" stopColor="#24335f" /><stop offset=".6" stopColor="#141d3a" /><stop offset="1" stopColor="#0a1022" />
      </radialGradient>
    </defs>
    {/* Argola e coroa do relógio de bolso. */}
    <circle cx={C} cy="12" r="9" fill="none" stroke={`url(#${id}-latao)`} strokeWidth="4" />
    <rect x={C - 7} y="17" width="14" height="12" rx="3" fill={`url(#${id}-latao)`} />
    <g transform="translate(0 12)">
      <circle cx={C} cy={C} r="114" fill={`url(#${id}-latao)`} />
      <circle cx={C} cy={C} r="106" fill={`url(#${id}-ceu)`} stroke="#5c4720" strokeWidth="2" />
      <g className="repouso-relogio-estrelas" fill="#f4eacb">
        <circle cx="78" cy="72" r="1.2" /><circle cx="162" cy="64" r="1.6" /><circle cx="180" cy="128" r="1" />
        <circle cx="62" cy="140" r="1.5" /><circle cx="94" cy="182" r="1" /><circle cx="158" cy="176" r="1.3" />
      </g>
      {Array.from({ length: 24 }, (_, hora) => {
        const a = ponto(hora * 60, 103, C), b = ponto(hora * 60, hora % 6 === 0 ? 97 : 100, C);
        return <line key={hora} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#c59a46" strokeOpacity={hora % 6 === 0 ? .95 : .45} strokeWidth={hora % 6 === 0 ? 2 : 1} />;
      })}
      {HORAS.map(([hora, texto]) => { const p = ponto(hora * 60, 75, C); return <text key={hora} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize="12" fill="#b9a878">{texto}</text>; })}
      <circle cx={C} cy={C} r="92" fill="none" stroke="#f4eacb" strokeOpacity=".08" strokeWidth={controla ? 16 : 9} />
      {inicio === null && !controla ? null : <>
        <path className="repouso-relogio-arco" d={arco(dorme, comprimento, 92, C)} pathLength={controla ? undefined : 1} fill="none" strokeWidth={controla ? 16 : 9} strokeLinecap="round" />
        {!controla && <>
          {[ponto(dorme, 92, C), ponto(dorme + comprimento, 92, C)].map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="7" fill="#0f1730" stroke="#f3dc97" strokeWidth="1.5" />)}
          <circle cx={ponto(dorme, 92, C).x} cy={ponto(dorme, 92, C).y} r="2.5" fill="#f3dc97" />
          <circle cx={ponto(dorme + comprimento, 92, C).x} cy={ponto(dorme + comprimento, 92, C).y} r="3" fill="#f7b955" />
        </>}
        {/* Onde a meta se completa: um traço que atravessa o arco, por cima dos pontos. */}
        {marca && <line x1={marca[0].x} y1={marca[0].y} x2={marca[1].x} y2={marca[1].y} stroke="#f3dc97" strokeWidth="2.5" strokeLinecap="round" pointerEvents="none" />}
      </>}
      {pavio && faisca && <g className="repouso-pavio-grupo" pointerEvents="none">
        <path className="repouso-pavio-inteiro" d={arco(pavio.inicio, pavio.minutos, 92, C)} fill="none" strokeWidth="6" strokeLinecap="round" />
        {queima > 0 && <>
          <path className="repouso-pavio-cinza" d={arco(pavio.inicio, Math.max(1, pavio.minutos * queima), 92, C)} fill="none" strokeWidth="6" strokeLinecap="round" />
          <path className="repouso-pavio-brasa" d={arco(pavio.inicio + pavio.minutos * queima - Math.min(pavio.minutos * queima, 45), Math.max(1, Math.min(pavio.minutos * queima, 45)), 92, C)} fill="none" strokeWidth="6" strokeLinecap="round" />
        </>}
        <g transform={`translate(${faisca.x} ${faisca.y})`}>
          <g className="repouso-faisca">
            <circle r="17" className="repouso-faisca-halo" />
            {[0, 45, 90, 135].map(grau => <line key={grau} x1="-13" x2="13" transform={`rotate(${grau})`} className="repouso-faisca-raio" />)}
            <circle r="5" className="repouso-faisca-nucleo" />
          </g>
        </g>
      </g>}
      {controla && <>
        <path data-pega="noite" d={arco(dorme, comprimento, 92, C)} fill="none" stroke="transparent" strokeWidth="30" onPointerDown={pegar('noite')} />
        {([['dorme', dorme, Moon, 'Hora de dormir'], ['acorda', acorda, Sun, 'Hora de acordar']] as const).map(([pega, minuto, Icone, nome]) => {
          const p = ponto(minuto, 92, C), a = ponto(minuto, 60, C), b = ponto(minuto, 77, C);
          return <g key={pega} data-pega={pega} className="repouso-pega" role="slider" tabIndex={0} aria-label={nome} aria-valuemin={0} aria-valuemax={1439} aria-valuenow={minuto} aria-valuetext={relogioEm(minuto)}
            onPointerDown={pegar(pega)} onKeyDown={teclas(pega)}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#f3dc97" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx={p.x} cy={p.y} r="24" fill="transparent" />
            <circle className="repouso-pega-disco" cx={p.x} cy={p.y} r="15" fill="#0f1730" stroke="#f3dc97" strokeWidth="2" />
            <Icone x={p.x - 8} y={p.y - 8} width={16} height={16} color={pega === 'dorme' ? '#f4eacb' : '#f7b955'} aria-hidden="true" />
          </g>;
        })}
      </>}
      <circle cx={C} cy={C - 22} r="17" fill="#f4eacb" fillOpacity=".08" stroke="#f4eacb" strokeOpacity=".25" />
      {inicio !== null && <path d={lua(meta ? Math.min(1, minutos / meta) : 1, 17, 0)} transform={`translate(${C} ${C - 22})`} fill="#f4eacb" />}
      <text x={C} y={C + 20} textAnchor="middle" fontSize="28" fill="#f6efdc" style={{ fontFamily: 'var(--ds-font-body)', fontWeight: 600 }}>{inicio === null ? '–' : duracao(minutos)}</text>
      {meta !== null && <text x={C} y={C + 40} textAnchor="middle" fontSize="13" fill="#b9a878">meta {duracao(meta)}</text>}
    </g>
  </svg>;

  if (!controla) return desenhado;
  return <div className="repouso-controle">
    {desenhado}
    {!semHoras && <p className="repouso-controle-horas" data-vazio={inicio === null || undefined}>
      <span><Moon size={16} aria-hidden="true" />{inicio === null ? '--:--' : relogioEm(dorme)}</span>
      <span><Sun size={16} aria-hidden="true" />{inicio === null ? '--:--' : relogioEm(acorda)}</span>
    </p>}
    {!pavio && <p className="repouso-controle-guia">Arraste a lua e o sol. O arco move a noite inteira.</p>}
  </div>;
}
