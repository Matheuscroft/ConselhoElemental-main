import { useId } from 'react';
import { duracao } from '@/lib/repouso/noites';
import { arco, lua, ponto } from '@/lib/repouso/relogio';

const C = 120;
const HORAS = [[0, '0h'], [6, '6h'], [12, '12h'], [18, '18h']] as const;

/**
 * O relógio de bolso da noite: mostrador de 24 h em latão, o arco do sono, a marca de onde a meta seria batida
 * e a lua que enche no centro. Sem noite, o mostrador fica à espera.
 */
export function RelogioDaNoite({ inicio, minutos, meta, rotulo, legenda }: {
  inicio: number | null; minutos: number; meta: number; rotulo: string; legenda: string;
}) {
  const id = useId().replace(/:/g, '');
  const bateu = minutos >= meta;
  const fim = inicio === null ? null : ponto(inicio + minutos, 92, C), marca = inicio === null ? null : [ponto(inicio + meta, 82, C), ponto(inicio + meta, 105, C)] as const;
  return <svg className="repouso-relogio" data-estado={inicio === null ? 'vazio' : bateu ? 'meta' : 'curta'} viewBox="0 0 240 252" role="img" aria-label={`${rotulo}. ${legenda}`}>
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
      <circle cx={C} cy={C} r="92" fill="none" stroke="#f4eacb" strokeOpacity=".08" strokeWidth="9" />
      {inicio === null ? null : <>
        <path className="repouso-relogio-arco" d={arco(inicio, minutos, 92, C)} pathLength={1} fill="none" strokeWidth="9" strokeLinecap="round" />
        {[ponto(inicio, 92, C), fim!].map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="7" fill="#0f1730" stroke="#f3dc97" strokeWidth="1.5" />)}
        <circle cx={ponto(inicio, 92, C).x} cy={ponto(inicio, 92, C).y} r="2.5" fill="#f3dc97" />
        <circle cx={fim!.x} cy={fim!.y} r="3" fill="#f7b955" />
        {/* Onde a meta se completa: um traço que atravessa o arco, por cima dos pontos. */}
        <line x1={marca![0].x} y1={marca![0].y} x2={marca![1].x} y2={marca![1].y} stroke="#f3dc97" strokeWidth="2.5" strokeLinecap="round" />
      </>}
      <circle cx={C} cy={C - 22} r="17" fill="#f4eacb" fillOpacity=".08" stroke="#f4eacb" strokeOpacity=".25" />
      {inicio !== null && <path d={lua(Math.min(1, minutos / meta), 17, 0)} transform={`translate(${C} ${C - 22})`} fill="#f4eacb" />}
      <text x={C} y={C + 20} textAnchor="middle" fontSize="28" fill="#f6efdc" style={{ fontFamily: 'var(--ds-font-body)', fontWeight: 600 }}>{inicio === null ? '–' : duracao(minutos)}</text>
      <text x={C} y={C + 40} textAnchor="middle" fontSize="13" fill="#b9a878">meta {duracao(meta)}</text>
    </g>
  </svg>;
}
