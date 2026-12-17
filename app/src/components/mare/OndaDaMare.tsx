import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { AguaDoHumor, CORES_VIVAS } from './AguaDoHumor';
import { vibrarDeLeve } from '@/lib/audio';
import type { PontoDaMare } from '@/lib/mare/leituras';
import { DEGRAUS, dataDaChave, degrauDe } from '@/lib/mare/registros';

const ALTURA = 190, TOPO = 14, BASE = 14;
const distancia = (a: string, b: string) => Math.round((dataDaChave(b).getTime() - dataDaChave(a).getTime()) / 86_400_000);
const curto = (dia: string) => dataDaChave(dia).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');

/** Curva que passa por todos os pontos sem inventar picos entre eles (Hermite monótona). */
function curva(p: ReadonlyArray<readonly [number, number]>): string {
  if (p.length < 2) return '';
  const d = p.slice(1).map((b, i) => (b[1] - p[i][1]) / Math.max(1e-6, b[0] - p[i][0]));
  const m = p.map((_, i) => i === 0 ? d[0] : i === p.length - 1 ? d[i - 1] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return `M${p[0].map(n => n.toFixed(1)).join(',')}${p.slice(1).map((b, i) => { const a = p[i], h = (b[0] - a[0]) / 3; return `C${[a[0] + h, a[1] + m[i] * h, b[0] - h, b[1] - m[i + 1] * h, b[0], b[1]].map(n => n.toFixed(1)).join(',')}`; }).join('')}`;
}

/**
 * A maré do período: uma linha por dias, alta no agradável e baixa no desagradável, com a faixa do dia quando houve mais de um registro.
 * O dedo corre por ela e a leitura embaixo acompanha; `destaque` acende só os dias em que algo apareceu.
 */
export function OndaDaMare({ pontos, inicio, fim, destaque, aoAbrir }: { pontos: readonly PontoDaMare[]; inicio: string; fim: string; destaque?: ReadonlySet<string>; aoAbrir: (dia: string) => void }) {
  const id = useId().replace(/:/g, ''), caixa = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(320), [dia, setDia] = useState<string | null>(null);
  useEffect(() => { const no = caixa.current; if (!no) return; const olho = new ResizeObserver(() => setLargura(no.clientWidth)); olho.observe(no); return () => olho.disconnect(); }, []);
  const total = Math.max(1, distancia(inicio, fim));
  const x = (chave: string) => 8 + distancia(inicio, chave) / total * (largura - 16), y = (valor: number) => TOPO + (3 - valor) / 6 * (ALTURA - TOPO - BASE);
  const posicoes = pontos.map(item => [x(item.dia), y(item.valor)] as const), linha = curva(posicoes);
  const atual = useMemo(() => pontos.find(item => item.dia === dia) ?? pontos[pontos.length - 1], [pontos, dia]);
  if (!atual) return null;
  const escolher = (novo: PontoDaMare) => { if (novo.dia !== atual.dia) vibrarDeLeve(); setDia(novo.dia); };
  const correr = (evento: PointerEvent) => {
    const base = evento.currentTarget.getBoundingClientRect(), px = evento.clientX - base.left;
    let perto = 0; posicoes.forEach(([px2], i) => { if (Math.abs(px2 - px) < Math.abs(posicoes[perto][0] - px)) perto = i; });
    escolher(pontos[perto]);
  };
  const teclas = (evento: KeyboardEvent) => {
    const passo = evento.key === 'ArrowRight' ? 1 : evento.key === 'ArrowLeft' ? -1 : 0, novo = pontos[pontos.indexOf(atual) + passo];
    if (passo && novo) { evento.preventDefault(); escolher(novo); } else if (evento.key === 'Enter') aoAbrir(atual.dia);
  };
  const folgado = pontos.length <= 45;
  return <div className="mare-onda">
    <div ref={caixa} className="mare-onda-area" role="slider" tabIndex={0} aria-label="A maré do período, dia a dia" aria-valuemin={0} aria-valuemax={pontos.length - 1} aria-valuenow={pontos.indexOf(atual)}
      aria-valuetext={`${curto(atual.dia)}, ${degrauDe(atual.valor).nome}`} onKeyDown={teclas} onPointerDown={correr} onPointerMove={evento => { if (evento.buttons || evento.pointerType === 'mouse') correr(evento); }}>
      <svg width={largura} height={ALTURA} aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-l`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y(3)} y2={y(-3)}>{[...DEGRAUS].reverse().map((item, i) => <stop key={item.valor} offset={i / 6} stopColor={CORES_VIVAS[item.valor + 3]} />)}</linearGradient>
          <linearGradient id={`${id}-a`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={TOPO} y2={ALTURA}><stop offset="0" stopColor="#8fd8de" stopOpacity=".26" /><stop offset="1" stopColor="#7a5fc2" stopOpacity=".02" /></linearGradient>
        </defs>
        {[3, 0, -3].map(valor => <line key={valor} x1="0" x2={largura} y1={y(valor)} y2={y(valor)} className="mare-onda-guia" />)}
        {linha && <g className="mare-onda-linha" data-apagada={destaque ? '' : undefined}>
          <path d={`${linha}L${posicoes[posicoes.length - 1][0]},${ALTURA}L${posicoes[0][0]},${ALTURA}Z`} fill={`url(#${id}-a)`} />
          <path d={linha} fill="none" stroke={`url(#${id}-l)`} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></g>}
        <line x1={x(atual.dia)} x2={x(atual.dia)} y1={TOPO - 8} y2={ALTURA} className="mare-onda-mira" />
        {pontos.map(item => { const aceso = destaque ? destaque.has(item.dia) : folgado, escolhido = item.dia === atual.dia;
          return <g key={item.dia} style={{ color: CORES_VIVAS[item.valor + 3] }}>
            {folgado && item.maximo !== item.minimo && <line x1={x(item.dia)} x2={x(item.dia)} y1={y(item.maximo)} y2={y(item.minimo)} stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity={destaque && !aceso ? .12 : .4} />}
            {(aceso || escolhido) && <circle cx={x(item.dia)} cy={y(item.valor)} r={escolhido ? 6 : 4} fill="currentColor" className="mare-onda-ponto" />}</g>; })}
      </svg>
      <span className="mare-onda-nome" style={{ top: 0 }} aria-hidden="true">Agradável</span><span className="mare-onda-nome" style={{ top: ALTURA - 22 }} aria-hidden="true">Desagradável</span>
    </div>
    <p className="mare-onda-datas" aria-hidden="true"><span>{curto(inicio)}</span><span>{curto(fim)}</span></p>
    <button type="button" className="mare-leitura" onClick={() => aoAbrir(atual.dia)}>
      <AguaDoHumor valor={atual.valor} tamanho={48} titulo="" />
      <span><strong>{degrauDe(atual.valor).nome}</strong><small>{dataDaChave(atual.dia).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}{atual.registros > 1 && `, ${atual.registros} registros`}</small></span>
      <em>Abrir</em></button>
  </div>;
}
