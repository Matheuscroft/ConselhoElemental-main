import { useId, type ReactNode } from 'react';
import { aparenciaDe, corPorId } from '@/lib/botica/aparencia';
import type { FormaBotica } from '@/lib/botica/itens';

/** Traço comum a todos os desenhos: contorno escuro e fino, para a cor clara não sumir no fundo. */
const TRACO = 'rgb(0 0 0 / .42)';
const BRILHO = 'rgb(255 255 255 / .6)';
const ETQ = 'rgb(255 255 255 / .62)';

/** Mistura o hex com branco (k > 0) ou preto (k < 0): a luz e a sombra do degradê de cada cor. */
const tom = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16), alvo = k >= 0 ? 255 : 0, f = Math.abs(k);
  const canal = (v: number) => Math.round(v + (alvo - v) * f).toString(16).padStart(2, '0');
  return `#${canal(n >> 16 & 255)}${canal(n >> 8 & 255)}${canal(n & 255)}`;
};

function desenho(forma: FormaBotica, c1: string, c2: string, formato?: string, inicial?: string): ReactNode {
  const base = { stroke: TRACO, strokeWidth: 1, strokeLinejoin: 'round' as const };
  const luz = (d: string, largura = 1.6) => <path d={d} stroke={BRILHO} strokeWidth={largura} strokeLinecap="round" fill="none" />;
  /** A inicial do nome do item no rótulo do frasco: é o que torna cada ícone único. */
  const rotulo = (x: number, y: number, tam = 7.4) => inicial ? <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={tam} fontWeight="700" fill="rgb(20 28 38 / .82)" style={{ fontFamily: 'var(--ds-font-heading, serif)' }}>{inicial}</text> : null;
  const risco = { stroke: TRACO, strokeWidth: 1.2, strokeLinecap: 'round' as const, fill: 'none' };
  switch (forma) {
    case 'comprimido':
      if (formato === 'oval') return <><ellipse cx="16" cy="16" rx="12.5" ry="8" fill={c1} {...base} /><path d="M16 8.5v15" {...risco} />{luz('M7.5 13.5a9.5 5.5 0 0 1 6-3.6')}</>;
      if (formato === 'alongado') return <><rect x="3" y="10" width="26" height="12" rx="6" fill={c1} {...base} /><path d="M16 10.5v11" {...risco} />{luz('M7 13.2h6.5')}</>;
      return <><circle cx="16" cy="16" r="11" fill={c1} {...base} /><path d="M7 16h18" {...risco} />{luz('M8.4 11.5a8.5 8.5 0 0 1 6-4.2')}</>;
    case 'capsula':
      return <g transform="rotate(-35 16 16)"><path d="M16 10.5H9a5.5 5.5 0 0 0 0 11h7z" fill={c1} {...base} /><path d="M16 10.5h7a5.5 5.5 0 0 1 0 11h-7z" fill={c2} {...base} />{luz('M8.5 12.6h5.5M18 12.6h4.5', 1.4)}</g>;
    case 'liquido':
      return <><rect x="12" y="4.5" width="8" height="6" rx="1.5" fill={c2} {...base} /><rect x="8" y="10" width="16" height="18" rx="3.5" fill={c1} {...base} /><rect x="11" y="16" width="10" height="7" rx="1.5" fill="rgb(255 255 255 / .62)" />{rotulo(16, 19.7)}{luz('M10.6 13v13', 1.4)}</>;
    case 'gotas':
      return <><rect x="12.5" y="2.5" width="7" height="8" rx="3.5" fill={c2} {...base} /><rect x="10.5" y="10" width="11" height="3" rx="1" fill={c2} {...base} /><path d="M13.5 13h5v11l-2.5 4-2.5-4z" fill={c1} {...base} />{luz('M14.6 14.5v8.5', 1.2)}</>;
    case 'spray':
      return <><rect x="12" y="3.5" width="9" height="3.5" rx="1.2" fill={c2} {...base} /><rect x="14" y="7" width="5" height="5" fill={c2} {...base} /><rect x="9.5" y="12" width="13" height="16" rx="3.5" fill={c1} {...base} /><path d="M8 5.5h-3M8 8.5H5.5" {...risco} /><rect x="12" y="16" width="8" height="8" rx="1.8" fill={ETQ} />{rotulo(16, 20.2, 6)}{luz('M11.2 14v12', 1.3)}</>;
    case 'inalador':
      return <><rect x="11" y="3.5" width="11" height="17" rx="3.5" fill={c1} {...base} /><rect x="11" y="18" width="17" height="9" rx="3.5" fill={c2} {...base} /><rect x="12.6" y="8.5" width="7.8" height="7.8" rx="1.8" fill={ETQ} />{rotulo(16.5, 12.6, 6)}</>;
    case 'po':
      return <><rect x="6" y="6.5" width="20" height="6" rx="2" fill={c2} {...base} /><rect x="7.5" y="12" width="17" height="16" rx="3" fill={c1} {...base} /><rect x="11" y="16" width="10" height="7" rx="1.5" fill="rgb(255 255 255 / .62)" />{rotulo(16, 19.7)}{luz('M9.6 14.5v12', 1.4)}</>;
    case 'sache':
      return <><path d="M7 5h18v22H7z" fill={c1} {...base} /><path d="M7 7.5l1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5" {...risco} /><rect x="11" y="13" width="10" height="7" rx="1.5" fill={c2} {...base} /><rect x="11" y="13" width="10" height="7" rx="1.5" fill={ETQ} />{rotulo(16, 16.6, 6.4)}</>;
    case 'creme':
    case 'gel':
      return <><path d="M10.5 4h11l1 18h-13z" fill={c1} {...base} /><rect x="9.5" y="22" width="13" height="5" rx="1" fill={c2} {...base} /><path d="M12 8.5h8" {...risco} /><circle cx="16" cy="15" r="4" fill={ETQ} />{rotulo(16, 15.3, 6)}</>;
    case 'shampoo':
      return <><rect x="13.5" y="2.5" width="5" height="3" rx="1" fill={c2} {...base} /><path d="M14 5.5v3h-4" {...risco} /><rect x="8" y="9" width="16" height="19" rx="4.5" fill={c1} {...base} /><rect x="11" y="15" width="10" height="8" rx="2" fill="rgb(255 255 255 / .62)" />{rotulo(16, 19.3)}{luz('M10 11.5v15', 1.4)}</>;
    case 'colirio':
      return <><rect x="12.5" y="2.5" width="7" height="5" rx="1.5" fill={c2} {...base} /><path d="M14 7.5h4v4h-4z" fill={c1} {...base} /><rect x="10" y="11" width="12" height="17" rx="3.5" fill={c1} {...base} /><circle cx="16" cy="19.5" r="3.4" fill="rgb(255 255 255 / .62)" />{rotulo(16, 19.8, 4.8)}{luz('M11.8 13.5v12', 1.3)}</>;
    case 'adesivo':
      return <><rect x="4.5" y="4.5" width="23" height="23" rx="7" fill={c1} {...base} /><rect x="10.5" y="10.5" width="11" height="11" rx="2.5" fill={c2} {...base} /><rect x="10.5" y="10.5" width="11" height="11" rx="2.5" fill={ETQ} />{rotulo(16, 16.2, 7)}</>;
    case 'injecao':
      return <g transform="rotate(-35 16 16)"><path d="M23 16h7.5" {...risco} /><rect x="6.5" y="11" width="17" height="10" rx="2" fill={c1} {...base} /><rect x="13" y="11" width="4" height="10" fill={c2} {...base} /><path d="M6.5 16H1.5" {...risco} /><path d="M1.5 12.5v7" {...risco} strokeWidth={2.2} /></g>;
    case 'capsula_gel':
      return <g transform="rotate(-35 16 16)"><ellipse cx="16" cy="16" rx="12" ry="7" fill={c1} {...base} /><path d="M9.5 13.2c2.2-1.6 5-2 8-1.4" {...risco} stroke="rgb(255 255 255 / .85)" strokeWidth={1.8} /></g>;
    case 'topico':
      return <><rect x="6" y="6" width="20" height="6" rx="2" fill={c2} {...base} /><rect x="5" y="12" width="22" height="16" rx="4" fill={c1} {...base} /><rect x="9" y="15.5" width="14" height="9" rx="2" fill={ETQ} />{rotulo(16, 20.2)}{luz('M7.4 14.5v10', 1.3)}</>;
    case 'aparelho':
      return <><rect x="6" y="4.5" width="20" height="23" rx="5" fill={c1} {...base} /><rect x="10" y="9" width="12" height="7" rx="2" fill={c2} {...base} /><circle cx="16" cy="22" r="2.6" fill={c2} {...base} /></>;
    case 'espuma':
      return <><circle cx="11" cy="7" r="3.6" fill={c2} {...base} /><circle cx="17" cy="5" r="3.6" fill={c2} {...base} /><circle cx="22" cy="8" r="3.2" fill={c2} {...base} /><rect x="9.5" y="11" width="13" height="17" rx="3.5" fill={c1} {...base} /><rect x="11.5" y="16" width="9" height="8" rx="1.8" fill={ETQ} />{rotulo(16, 20.2, 6.4)}{luz('M10.8 13v13', 1.3)}</>;
    case 'goma':
      return <><circle cx="10" cy="7" r="3" fill={c1} {...base} /><circle cx="22" cy="7" r="3" fill={c1} {...base} /><circle cx="16" cy="11" r="6" fill={c1} {...base} /><rect x="9" y="15.5" width="14" height="12" rx="5" fill={c1} {...base} /><ellipse cx="16" cy="22" rx="3.5" ry="3" fill={c2} opacity=".55" /></>;
    case 'locao':
      return <><path d="M14 2.5h6v3h-4" {...risco} /><rect x="12.5" y="5" width="7" height="4" rx="1.2" fill={c2} {...base} /><rect x="8.5" y="9" width="15" height="19" rx="4" fill={c1} {...base} /><rect x="11.5" y="15" width="9" height="7" rx="1.5" fill="rgb(255 255 255 / .62)" />{rotulo(16, 18.7)}{luz('M10.4 11.5v15', 1.4)}</>;
    case 'pomada':
      return <g transform="rotate(-20 16 16)"><rect x="3" y="11" width="6" height="10" rx="1.5" fill={c2} {...base} /><path d="M9 11.5h17.5l2 2.5v4l-2 2.5H9z" fill={c1} {...base} /><path d="M11.5 16h12" {...risco} /></g>;
    case 'supositorio':
      return <g transform="rotate(-35 16 16)"><path d="M4 11.5h13c5.5 0 10.5 2.2 10.5 4.5s-5 4.5-10.5 4.5H4a4.5 4.5 0 0 1 0-9z" fill={c1} {...base} /><path d="M9.5 14.5v3" {...risco} /></g>;
    case 'outro':
      return <><rect x="4" y="8" width="24" height="16" rx="4" fill={c1} {...base} /><circle cx="11" cy="16" r="3.2" fill={c2} {...base} /><circle cx="21" cy="16" r="3.2" fill={c2} {...base} /></>;
    default:
      return <circle cx="16" cy="16" r="11" fill={c1} {...base} />;
  }
}

/**
 * O desenho do item na cor que a pessoa escolheu (ou o padrão da forma). Decorativo: o nome do item sempre aparece
 * ao lado, então o ícone fica fora da leitura de tela, a menos que receba `rotulo`.
 */
export function PilulaIcone({ forma, aparencia, tamanho = 28, rotulo, nome }: { forma: FormaBotica; aparencia?: unknown; tamanho?: number; rotulo?: string; nome?: string }) {
  const { cor, cor2, formato } = aparenciaDe(forma, aparencia);
  const c1 = corPorId(cor)?.hex ?? '#f4f1ea', c2 = corPorId(cor2)?.hex ?? '#9aa3ad';
  const id = `pil${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const inicial = nome?.trim().charAt(0).toLocaleUpperCase('pt-BR') || undefined;
  /** Cada cor vira um degradê de luz para sombra: o desenho ganha volume em vez de ficar chapado. */
  const degrade = (letra: string, hex: string) => <linearGradient id={`${id}${letra}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={tom(hex, .42)} /><stop offset=".5" stopColor={hex} /><stop offset="1" stopColor={tom(hex, -.3)} /></linearGradient>;
  return <svg className="botica-pilula" width={tamanho} height={tamanho} viewBox="0 0 32 32" role={rotulo ? 'img' : undefined} aria-label={rotulo} aria-hidden={rotulo ? undefined : true} focusable="false">
    <defs>{degrade('a', c1)}{degrade('b', c2)}
      {/* Relevo: a luz de cima à esquerda desenha o brilho nas bordas de qualquer forma, sem um desenho de brilho por forma. */}
      <filter id={`${id}f`} x="-12%" y="-12%" width="124%" height="124%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation="1.3" result="b" />
        <feSpecularLighting in="b" surfaceScale="3.2" specularConstant=".75" specularExponent="26" lightingColor="#ffffff" result="s"><fePointLight x="5" y="2" z="20" /></feSpecularLighting>
        <feComposite in="s" in2="SourceAlpha" operator="in" result="s2" />
        <feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".6" k4="0" />
      </filter></defs>
    <g filter={`url(#${id}f)`}>{desenho(forma, `url(#${id}a)`, `url(#${id}b)`, formato, inicial)}</g>
  </svg>;
}
