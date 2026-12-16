import { useId, type ReactNode } from 'react';
import { aparenciaDe, corPorId } from '@/lib/botica/aparencia';
import type { FormaBotica } from '@/lib/botica/itens';

/** Materiais do boticário: o ouro das tampas, o pergaminho dos rótulos, a rolha e o vidro. */
const OURO = '#d4a84a', OURO_ESCURO = '#8f6d34', PERGAMINHO = '#f3e6c4', ROLHA = '#b98a56';
const VIDRO = 'rgb(205 232 255 / .2)', BORDA_VIDRO = 'rgb(214 236 255 / .6)';
const BRILHO = 'rgb(255 255 255 / .62)';

/** Mistura o hex com branco (k > 0) ou preto (k < 0): a luz e a sombra do degradê de cada cor. */
const tom = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16), alvo = k >= 0 ? 255 : 0, f = Math.abs(k);
  const canal = (v: number) => Math.round(v + (alvo - v) * f).toString(16).padStart(2, '0');
  return `#${canal(n >> 16 & 255)}${canal(n >> 8 & 255)}${canal(n & 255)}`;
};
/** Claridade de 0 a 1: cor escura pede contorno claro para não sumir no medalhão escuro. */
const claridade = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16 & 255) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114) / 255; };

function desenho(forma: FormaBotica, c1: string, c2: string, traco: string, formato?: string, inicial?: string): ReactNode {
  const base = { stroke: traco, strokeWidth: 1, strokeLinejoin: 'round' as const };
  const risco = { stroke: traco, strokeWidth: 1.2, strokeLinecap: 'round' as const, fill: 'none' };
  const vidro = { fill: VIDRO, stroke: BORDA_VIDRO, strokeWidth: 1.1, strokeLinejoin: 'round' as const };
  const luz = (d: string, largura = 1.6) => <path d={d} stroke={BRILHO} strokeWidth={largura} strokeLinecap="round" fill="none" />;
  /** A inicial do nome do item: é o que torna cada ícone único. */
  const letra = (x: number, y: number, tam: number) => inicial ? <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={tam} fontWeight="700" fill="rgb(40 28 12 / .9)" style={{ fontFamily: 'var(--ds-font-heading, serif)' }}>{inicial}</text> : null;
  /** Rótulo de pergaminho com filete de ouro e a inicial do item. */
  const etiqueta = (x: number, y: number, w: number, h: number, tam = 5.6) => <>
    <rect x={x} y={y} width={w} height={h} rx={1.3} fill={PERGAMINHO} stroke={OURO_ESCURO} strokeWidth={.6} />{letra(x + w / 2, y + h / 2 + .2, tam)}</>;
  const rolha = (x: number, y: number, w: number, h: number) => <><rect x={x} y={y} width={w} height={h} rx={1.3} fill={ROLHA} {...base} /><path d={`M${x + 1} ${y + h * .38}h${w - 2}`} stroke="rgb(60 30 5 / .3)" strokeWidth={.7} /></>;
  const colar = (x: number, y: number, w: number, h = 2.3) => <rect x={x} y={y} width={w} height={h} rx={.8} fill={OURO} stroke={OURO_ESCURO} strokeWidth={.7} />;

  switch (forma) {
    case 'comprimido':
      if (formato === 'oval') return <><ellipse cx="16" cy="16" rx="12.5" ry="8" fill={c1} {...base} /><ellipse cx="16" cy="16" rx="10" ry="5.6" fill="none" stroke="rgb(255 255 255 / .28)" strokeWidth=".8" /><path d="M16 8.5v15" {...risco} />{luz('M7.5 13.5a9.5 5.5 0 0 1 6-3.6')}</>;
      if (formato === 'alongado') return <><rect x="3" y="10" width="26" height="12" rx="6" fill={c1} {...base} /><rect x="5" y="12" width="22" height="8" rx="4" fill="none" stroke="rgb(255 255 255 / .28)" strokeWidth=".8" /><path d="M16 10.5v11" {...risco} />{luz('M7 13.2h6.5')}</>;
      return <><circle cx="16" cy="16" r="11" fill={c1} {...base} /><circle cx="16" cy="16" r="8.6" fill="none" stroke="rgb(255 255 255 / .28)" strokeWidth=".8" /><path d="M7 16h18" {...risco} />{luz('M8.4 11.5a8.5 8.5 0 0 1 6-4.2')}</>;
    case 'capsula':
      return <g transform="rotate(-35 16 16)"><path d="M16 10.5H9a5.5 5.5 0 0 0 0 11h7z" fill={c1} {...base} /><path d="M16 10.5h7a5.5 5.5 0 0 1 0 11h-7z" fill={c2} {...base} /><rect x="14.8" y="10.5" width="2.4" height="11" fill={OURO} stroke={OURO_ESCURO} strokeWidth=".6" />{luz('M8.5 12.6h4.6M18.6 12.6h4', 1.4)}</g>;
    case 'capsula_gel':
      return <g transform="rotate(-35 16 16)"><ellipse cx="16" cy="16" rx="12" ry="7" fill={c1} {...base} /><ellipse cx="16" cy="17.4" rx="9" ry="3.6" fill="rgb(255 255 255 / .14)" />{luz('M9.5 13.2c2.2-1.6 5-2 8-1.4', 1.8)}<circle cx="21" cy="17.4" r="1.1" fill="rgb(255 255 255 / .55)" /><circle cx="18.4" cy="19" r=".7" fill="rgb(255 255 255 / .55)" /></g>;
    case 'liquido':
      // O frasco redondo de poção: rolha, gargalo, vidro e o líquido na barriga.
      return <>{rolha(13.2, 2.4, 5.6, 4.4)}<rect x="13.8" y="6.8" width="4.4" height="5.2" {...vidro} />
        <path d="M13.8 11.8C6 14.5 4.8 27.8 16 28.7C27.2 27.8 26 14.5 18.2 11.8Z" {...vidro} />
        <path d="M6.9 19.3C10 17.7 12.5 20.7 16 19.3C19.5 17.9 22 20.5 25.1 19.1C25.6 24.8 21.6 28.4 16 28.4C10.4 28.4 6.4 24.8 6.9 19.3Z" fill={c1} />
        {etiqueta(11.2, 20.6, 9.6, 5.4)}{luz('M9.2 16.4c-1.5 2.3-2 5-1.4 7.2', 1.2)}</>;
    case 'gotas':
      // O conta-gotas: bulbo de borracha, colar de ouro e o frasco com o líquido.
      return <><ellipse cx="16" cy="5.6" rx="3.3" ry="4.4" fill={c2} {...base} />{colar(12.2, 9.4, 7.6, 2.4)}
        <rect x="10" y="11.8" width="12" height="16.6" rx="3.2" {...vidro} /><rect x="10.9" y="16.6" width="10.2" height="11" rx="2.6" fill={c1} />
        {etiqueta(12, 19.4, 8, 6, 5)}{luz('M11.8 14v9.4', 1.2)}</>;
    case 'spray':
      return <><rect x="7.4" y="3.8" width="5" height="2" rx=".9" fill={c2} {...base} /><rect x="11.8" y="2.6" width="8" height="4" rx="1.2" fill={c2} {...base} /><rect x="14" y="6.6" width="4" height="3" fill={c2} {...base} />
        {colar(11, 9.4, 10, 2.4)}<rect x="9.6" y="11.8" width="12.8" height="16.6" rx="3.6" {...vidro} /><rect x="10.5" y="16.8" width="11" height="10.8" rx="3" fill={c1} />
        {etiqueta(12, 18.6, 8, 6.6)}{luz('M5.6 3.4H3.4M5.6 6.2H3.4', 1)}{luz('M11.2 14v9', 1.2)}</>;
    case 'inalador':
      return <><rect x="11" y="3.5" width="11" height="17" rx="3.5" fill={c1} {...base} />{colar(10.4, 17.4, 12.2, 2)}<path d="M11 19.4h14a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3z" fill={c2} {...base} />{etiqueta(12.6, 7.4, 7.8, 7.2, 5.6)}{luz('M13 5.4h5', 1.2)}</>;
    case 'po':
      // O pote do boticário: tampa, vidro, o pó e o rótulo.
      return <><rect x="7.6" y="5.2" width="16.8" height="5.4" rx="1.8" fill={c2} {...base} /><path d="M9.6 7.9h12.8" stroke="rgb(0 0 0 / .22)" strokeWidth=".8" />
        <rect x="7" y="10.4" width="18" height="18" rx="4" {...vidro} /><path d="M7.4 16.4C11 14.8 14 17.8 16 16.4S21 15.2 24.6 16.6V24c0 2.6-2 4.2-4.6 4.2h-8C9.4 28.2 7.4 26.6 7.4 24z" fill={c1} />
        {etiqueta(11, 18, 10, 7, 6.2)}{luz('M9.4 13.2v12.6', 1.2)}</>;
    case 'sache':
      return <><path d="M7 5h18v22H7z" fill={c1} {...base} /><path d="M7 7.5l1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5" {...risco} /><path d="M7 25.5l1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5 1.5 1.5 1.5-1.5" {...risco} />{etiqueta(10.6, 12, 10.8, 8.4, 6.4)}{luz('M9 10v14', 1.2)}</>;
    case 'creme':
    case 'gel':
      // O tubo: tampa, ombro, corpo e a ponta amassada com as nervuras.
      return <><rect x="12.4" y="2" width="7.2" height="5" rx="1.2" fill={c2} {...base} /><path d="M11 7h10l1.3 18.4H9.7z" fill={c1} {...base} /><rect x="9.4" y="25.2" width="13.2" height="4" rx=".8" fill={c1} {...base} />
        <path d="M11.4 26.2v2M13.6 26.2v2M15.8 26.2v2M18 26.2v2M20.2 26.2v2" stroke="rgb(0 0 0 / .32)" strokeWidth=".7" />
        <circle cx="16" cy="15" r="4.4" fill={PERGAMINHO} stroke={OURO_ESCURO} strokeWidth=".6" />{letra(16, 15.3, 6)}{luz('M12.8 9.4l.5 9', 1.2)}</>;
    case 'shampoo':
    case 'locao': {
      // O frasco com bomba: cabeça, bico, colar de ouro e o líquido.
      const largo = forma === 'shampoo';
      const x = largo ? 7.6 : 9, w = largo ? 16.8 : 14;
      return <><path d="M12.6 2.6h7.2a1.2 1.2 0 0 1 1.2 1.2V5.2h-9.6V3.8a1.2 1.2 0 0 1 1.2-1.2z" fill={c2} {...base} /><path d="M21 3.4h3" {...risco} />{colar(13, 5.2, 6, 2.2)}
        <rect x={x} y="8.6" width={w} height="19.8" rx="4.6" {...vidro} /><rect x={x + .9} y="13.4" width={w - 1.8} height="14.2" rx="4" fill={c1} />
        {etiqueta(x + 2.4, 15.6, w - 4.8, 8.4, 6.2)}{luz(`M${x + 1.6} 12v13`, 1.2)}</>;
    }
    case 'colirio':
      return <><path d="M14.6 2.2h2.8l.7 3.2h-4.2z" fill={c2} {...base} /><rect x="12.4" y="5.2" width="7.2" height="4.6" rx="1.3" fill={c2} {...base} />{colar(11.4, 9.6, 9.2, 2)}
        <rect x="10" y="11.6" width="12" height="16.8" rx="3.4" {...vidro} /><rect x="10.9" y="17" width="10.2" height="10.6" rx="2.8" fill={c1} />{etiqueta(12.2, 18.6, 7.6, 6.6, 5)}{luz('M11.8 13.6v9', 1.2)}</>;
    case 'adesivo':
      return <><rect x="3.5" y="3.5" width="25" height="25" rx="8" fill={c1} {...base} /><rect x="5.6" y="5.6" width="20.8" height="20.8" rx="6.4" fill="none" stroke="rgb(255 255 255 / .5)" strokeWidth=".9" strokeDasharray="1.4 1.6" />
        <rect x="9.4" y="9.4" width="13.2" height="13.2" rx="3.4" fill={PERGAMINHO} stroke={OURO_ESCURO} strokeWidth=".7" />{letra(16, 16.2, 7)}{luz('M7 9.4a7 7 0 0 1 3-3', 1.4)}</>;
    case 'injecao':
      return <g transform="rotate(-35 16 16) translate(-2.4 -2.4) scale(1.15)"><path d="M1.5 16h4.6" stroke="#d9dde3" strokeWidth="1.3" strokeLinecap="round" />{colar(5.6, 13.4, 2.8, 5.2)}
        <rect x="8.4" y="11.4" width="13.6" height="9.2" rx="1.6" {...vidro} /><rect x="9.2" y="12.2" width="7.6" height="7.6" rx="1" fill={c1} /><path d="M12 11.4v2M14.6 11.4v1.4M17.2 11.4v2M19.8 11.4v1.4" stroke="rgb(255 255 255 / .75)" strokeWidth=".7" />
        <path d="M22 16h4.6" {...risco} /><rect x="20.8" y="10.2" width="1.8" height="11.6" rx=".6" fill={c2} {...base} /><rect x="26.4" y="12.2" width="2.4" height="7.6" rx="1" fill={c2} {...base} /></g>;
    case 'topico':
      return <><rect x="5.6" y="6" width="20.8" height="6.4" rx="2" fill={c2} {...base} /><path d="M8.6 7.4v3.6M11.6 7.4v3.6M14.6 7.4v3.6M17.6 7.4v3.6M20.6 7.4v3.6M23.4 7.4v3.6" stroke="rgb(0 0 0 / .2)" strokeWidth=".7" />
        <rect x="6.4" y="12" width="19.2" height="16" rx="4" fill={c1} {...base} />{etiqueta(9.4, 15.2, 13.2, 9, 6.4)}{luz('M7.8 14.6v10', 1.3)}</>;
    case 'aparelho':
      return <><rect x="6" y="4.5" width="20" height="23" rx="5" fill={c1} {...base} /><rect x="10" y="9" width="12" height="7" rx="2" fill="#9fe6c8" {...base} /><path d="M11.5 11h4M11.5 13.4h7" stroke="rgb(0 60 40 / .55)" strokeWidth=".9" strokeLinecap="round" /><circle cx="16" cy="22" r="2.6" fill={c2} {...base} />{luz('M8 7.4v15', 1.2)}</>;
    case 'espuma':
      return <><circle cx="11" cy="6.6" r="3.4" fill="#f7f4ee" {...base} /><circle cx="17" cy="4.8" r="3.4" fill="#f7f4ee" {...base} /><circle cx="22" cy="7.6" r="3" fill="#f7f4ee" {...base} />
        <rect x="11" y="9.8" width="10" height="3.2" rx="1" fill={c2} {...base} /><rect x="9.5" y="12.6" width="13" height="16" rx="3.6" fill={c1} {...base} />{colar(9.1, 14, 13.8, 1.8)}{etiqueta(11.6, 17.6, 8.8, 7.6, 6)}{luz('M10.8 17v10', 1.2)}</>;
    case 'goma':
      return <><circle cx="10" cy="7" r="3" fill={c1} {...base} /><circle cx="22" cy="7" r="3" fill={c1} {...base} /><circle cx="16" cy="11" r="6" fill={c1} {...base} /><rect x="9" y="15.5" width="14" height="12" rx="5" fill={c1} {...base} /><ellipse cx="16" cy="22" rx="3.5" ry="3" fill={c2} opacity=".55" /><circle cx="14" cy="10.4" r=".9" fill="rgb(20 10 5 / .7)" /><circle cx="18" cy="10.4" r=".9" fill="rgb(20 10 5 / .7)" />{luz('M12 8.4a4 4 0 0 1 3-1.4', 1.2)}</>;
    case 'pomada':
      return <g transform="rotate(-20 16 16)"><rect x="3" y="11" width="6" height="10" rx="1.5" fill={c2} {...base} /><path d="M9 11.5h17.5l2 2.5v4l-2 2.5H9z" fill={c1} {...base} /><path d="M25 11.8v8.4M23 11.8v8.4M21 11.8v8.4" stroke="rgb(0 0 0 / .3)" strokeWidth=".7" />{etiqueta(11, 13.2, 7.6, 5.6, 5)}{luz('M10.4 12.6h10', 1.2)}</g>;
    case 'supositorio':
      return <g transform="rotate(-35 16 16)"><path d="M4 11.5h13c5.5 0 10.5 2.2 10.5 4.5s-5 4.5-10.5 4.5H4a4.5 4.5 0 0 1 0-9z" fill={c1} {...base} /><path d="M9.5 14.5v3" {...risco} /><path d="M20 12.2c3 .5 5.6 1.8 5.6 3.8s-2.6 3.3-5.6 3.8" fill="none" stroke={OURO} strokeWidth="1.2" strokeLinecap="round" />{luz('M6.5 13.2h9', 1.4)}</g>;
    case 'outro':
      // O frasco de alquimia com uma estrela: o que não coube nos outros tipos.
      return <><path d="M13 2.8h6v1.6h-1.3v6.4L26 25.2a2.2 2.2 0 0 1-1.9 3.2H7.9A2.2 2.2 0 0 1 6 25.2l8.3-14.4V4.4H13z" {...vidro} /><path d="M9.6 21.2c2-1.2 4 1 6.4 0s4.2-1.2 6.4 0L24.6 25a1.3 1.3 0 0 1-1.2 1.9H8.6A1.3 1.3 0 0 1 7.4 25z" fill={c1} />
        <path d="M16 13.4l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9z" fill={c2} stroke={OURO_ESCURO} strokeWidth=".5" />{luz('M14.6 8v3', 1.2)}</>;
    default:
      return <circle cx="16" cy="16" r="11" fill={c1} {...base} />;
  }
}

/**
 * O desenho do item na cor que a pessoa escolheu (ou o padrão da forma), no tema do boticário: vidro, ouro e pergaminho.
 * Decorativo: o nome do item sempre aparece ao lado, então o ícone fica fora da leitura de tela, a menos que receba `rotulo`.
 */
export function PilulaIcone({ forma, aparencia, tamanho = 28, rotulo, nome }: { forma: FormaBotica; aparencia?: unknown; tamanho?: number; rotulo?: string; nome?: string }) {
  const { cor, cor2, formato } = aparenciaDe(forma, aparencia);
  const c1 = corPorId(cor)?.hex ?? '#f4f1ea', c2 = corPorId(cor2)?.hex ?? '#9aa3ad';
  const id = `pil${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const inicial = nome?.trim().charAt(0).toLocaleUpperCase('pt-BR') || undefined;
  // Cor escura (preto, bordô, marinho) ganha contorno claro: o escuro sumiria no medalhão.
  const traco = claridade(c1) < .3 ? 'rgb(255 255 255 / .42)' : 'rgb(0 0 0 / .42)';
  /** Cada cor vira um degradê de luz para sombra: o desenho ganha volume em vez de ficar chapado. */
  const degrade = (letra: string, hex: string) => <linearGradient id={`${id}${letra}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={tom(hex, claridade(hex) < .3 ? .3 : .42)} /><stop offset=".5" stopColor={hex} /><stop offset="1" stopColor={tom(hex, -.3)} /></linearGradient>;
  return <svg className="botica-pilula" width={tamanho} height={tamanho} viewBox="0 0 32 32" role={rotulo ? 'img' : undefined} aria-label={rotulo} aria-hidden={rotulo ? undefined : true} focusable="false">
    <defs>{degrade('a', c1)}{degrade('b', c2)}
      {/* Relevo: a luz de cima à esquerda desenha o brilho nas bordas de qualquer forma. */}
      <filter id={`${id}f`} x="-12%" y="-12%" width="124%" height="124%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation="1.3" result="b" />
        <feSpecularLighting in="b" surfaceScale="3.2" specularConstant=".75" specularExponent="26" lightingColor="#ffffff" result="s"><fePointLight x="5" y="2" z="20" /></feSpecularLighting>
        <feComposite in="s" in2="SourceAlpha" operator="in" result="s2" />
        <feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".6" k4="0" />
      </filter></defs>
    <g filter={`url(#${id}f)`}>{desenho(forma, `url(#${id}a)`, `url(#${id}b)`, traco, formato, inicial)}</g>
    {/* Faíscas de magia: só nos ícones grandes, onde há espaço para elas. */}
    {tamanho >= 36 && <><path d="M27.4 2.6l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#fff1b8" opacity=".95" /><path d="M4.2 24.4l.55 1.3 1.3.55-1.3.55-.55 1.3-.55-1.3-1.3-.55 1.3-.55z" fill="#fff1b8" opacity=".8" /></>}
  </svg>;
}
