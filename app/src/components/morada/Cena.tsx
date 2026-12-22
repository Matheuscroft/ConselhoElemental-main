import type { CSSProperties, ReactElement } from 'react';
import type { TipoDeComodo } from '@/lib/morada/casa';

/* Os móveis de cada cômodo, vistos de frente. O chão fica em y = 86; a parede sobra para os lados e para cima. */
const MOVEIS: Record<TipoDeComodo, ReactElement> = {
  banheiro: <>
    <path d="M-200 34H360M-200 46H360M-200 58H360M-200 70H360" stroke="#fff" strokeOpacity=".07" /><path d="M6 22v64M26 22v64M46 22v64M66 22v64M86 22v64M106 22v64M126 22v64M146 22v64" stroke="#fff" strokeOpacity=".05" />
    <path d="M10 16h62" stroke="#c9a765" strokeWidth="1.6" /><path d="M12 16c4 18-2 34 1 52h11c-2-18 3-34 0-52z" fill="#7fa3b8" /><path d="M16 17c2 18-2 33 0 51M20 17c2 18-1 33 1 51" stroke="#4f7389" strokeWidth=".9" fill="none" />
    <path d="M12 62h60c0 12-5 19-13 19H25c-8 0-13-7-13-19z" fill="#e9e4d6" /><path d="M12 62h60v4H12.4z" fill="#fff9ea" /><path d="M22 81l-2 5h5l2-5zM60 81l2 5h-5l-2-5z" fill="#b38b45" /><path d="M66 62v-9h-5" stroke="#c9a765" strokeWidth="2" fill="none" />
    <ellipse cx="104" cy="34" rx="10" ry="13" fill="#9fc0cf" stroke="#c9a765" strokeWidth="2" /><path d="M99 31l7-7M100 38l10-10" stroke="#e7f4f8" strokeOpacity=".7" strokeWidth="1.2" />
    <path d="M91 55h26c0 7-4 10-9 10h-8c-5 0-9-3-9-10z" fill="#f1ecdd" /><path d="M101 65h6l2 21h-10z" fill="#d6cfbb" /><path d="M104 55v-5h4" stroke="#c9a765" strokeWidth="1.8" fill="none" />
    <path d="M128 46h20v18h-20z" fill="#e2dccb" /><path d="M126 64h24v4h-24z" fill="#fff9ea" /><path d="M128 68h20c0 8-4 11-6 12v6h-9v-6c-2-1-5-4-5-12z" fill="#ece6d6" />
  </>,
  cozinha: <>
    <path d="M52 26h50" stroke="#7b5433" strokeWidth="3" /><path d="M57 25v-7h8v7zM70 25v-9h6v9zM81 25v-6h10v6z" fill="#b9793f" /><path d="M57 19h8M70 17h6M81 20h10" stroke="#e8c27a" strokeWidth="1.2" />
    <path d="M8 28h30v58H8z" fill="#cfd9dc" /><path d="M8 28h30v3H8zM8 50h30v1.6H8z" fill="#9db0b6" /><path d="M33 36v9M33 56v14" stroke="#6f858c" strokeWidth="2" strokeLinecap="round" />
    <path d="M46 56h62v30H46z" fill="#8a5a34" /><path d="M44 53h66v5H44z" fill="#e6dcc4" /><path d="M50 62h16v19H50zM70 62h16v19H70zM90 62h14v19H90z" fill="#a56e40" /><path d="M63 71h1.5M73 71h1.5M93 71h1.5" stroke="#f0cf8a" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M56 53c0-5 3-8 7-8s7 3 7 8z" fill="#5d86a0" /><path d="M59 45c1-4 7-4 8 0M70 48l5-3" stroke="#5d86a0" strokeWidth="1.8" fill="none" /><path d="M88 53v-7h8v7z" fill="#e0b15a" /><path d="M92 46c-3-5-5-5-6-8M92 46c0-5 1-7 3-10M92 46c3-3 5-4 7-5" stroke="#6fa06a" strokeWidth="1.8" fill="none" />
    <path d="M118 14h26l6 18h-38z" fill="#8f9ea6" /><path d="M112 32h38v3h-38z" fill="#c3ced3" /><path d="M114 53h34v33h-34z" fill="#39424c" /><path d="M112 51h38v4h-38z" fill="#5b6771" /><path d="M119 65h24v15h-24z" fill="#1d232b" /><path className="mv-fogo" d="M122 80c0-5 4-5 4-10 4 3 3 5 5 6 1-3 4-4 4-7 4 4 4 7 4 11z" fill="#e88a3c" /><path d="M119 60h24" stroke="#aebac1" strokeWidth="1.8" /><path d="M122 51v-7h15v7z" fill="#b4532f" /><path d="M119 45h21" stroke="#d98256" strokeWidth="1.8" />
  </>,
  quarto: <>
    <path d="M16 20h34v32H16z" fill="#16233f" /><path d="M16 20h34v32H16zM33 20v32M16 36h34" stroke="#8a5f38" strokeWidth="2.6" fill="none" /><circle cx="42" cy="28" r="3.6" fill="#f3e7bd" /><path d="M12 17h42" stroke="#c9a765" strokeWidth="1.8" /><path d="M13 18c4 14 1 26 0 38h8c2-14 1-27 0-38zM53 18c-4 14-1 26 0 38h-8c-2-14-1-27 0-38z" fill="#7c5a86" />
    <path d="M134 40c0-8 16-8 16 0v46h-16z" fill="#7b4f2d" /><path d="M58 62c0-5 5-5 5-5h74v24H58z" fill="#efe7d6" /><path d="M58 64c10-6 22 2 34-2 8-3 13-2 18 0v19H58z" fill="#4f6fa3" /><path d="M58 70c12-5 24 2 52-1" stroke="#7f9bc8" strokeWidth="1.6" fill="none" /><path d="M112 58c0-7 22-8 24 0v5h-24z" fill="#fff9ea" /><path d="M56 60h4v26h-4z" fill="#7b4f2d" /><path d="M58 80h78v4H58z" fill="#5e3b20" />
    <path d="M24 66h24v20H24z" fill="#8a5a34" /><path d="M24 74h24" stroke="#5e3b20" strokeWidth="1.4" /><path d="M34 70h4M34 79h4" stroke="#f0cf8a" strokeWidth="1.8" /><path d="M35 66v-6h2v6z" fill="#c9a765" /><path d="M30 60l3-9h6l3 9z" fill="#f0cf8a" />
    <path d="M84 24h26v18H84z" fill="#c9a765" /><path d="M86 26h22v14H86z" fill="#2f4d63" /><path d="M86 40l7-8 5 5 4-4 6 7z" fill="#6fa06a" />
  </>,
  sala: <>
    <path d="M50 18h26v20H50zM82 22h18v16H82z" fill="#c9a765" /><path d="M52 20h22v16H52z" fill="#35577a" /><path d="M52 36l8-9 6 6 3-3 5 6z" fill="#8fb27c" /><circle cx="68" cy="25" r="2.4" fill="#f3e7bd" /><path d="M84 24h14v12H84z" fill="#7a3f4d" /><circle cx="91" cy="30" r="3.6" fill="#e0b15a" />
    <ellipse cx="78" cy="90" rx="62" ry="5" fill="#7a3f4d" /><ellipse cx="78" cy="90" rx="50" ry="3.4" fill="none" stroke="#e0b15a" strokeOpacity=".7" />
    <path d="M42 56c0-8 6-10 12-10h48c6 0 12 2 12 10v18H42z" fill="#3f7a70" /><path d="M36 60c0-7 11-7 11 0v13h62V60c0-7 11-7 11 0v21H36z" fill="#4d9084" /><path d="M47 66h31v8H47zM79 66h30v8H79z" fill="#64a89a" /><path d="M40 81v5M116 81v5" stroke="#5e3b20" strokeWidth="3" /><path d="M55 54l9-3 4 12-10 3z" fill="#e0b15a" />
    <path d="M22 86V38" stroke="#c9a765" strokeWidth="2" /><path d="M14 86h16" stroke="#c9a765" strokeWidth="2.6" strokeLinecap="round" /><path d="M12 38l5-14h10l5 14z" fill="#f0cf8a" />
    <path d="M130 72h18l-3 14h-12z" fill="#b9793f" /><path d="M139 72c-10-6-12-16-10-24 7 4 10 12 10 24zM139 72c0-14 4-22 12-26 2 10-3 20-12 26zM139 72c-2-14 0-24 2-32 4 10 3 22-2 32z" fill="#5d9560" />
  </>,
  servico: <>
    <path d="M8 22c40 8 100 8 144 0" stroke="#d6cfbb" strokeWidth="1.2" fill="none" /><path d="M22 25l-6 5 3 4 2-1v13h14V33l2 1 3-4-6-5c-3 3-9 3-12 0z" fill="#7fa3b8" /><path d="M54 28h16v20H54z" fill="#e0b15a" /><path d="M54 33h16M54 43h16" stroke="#b07f33" strokeWidth="1.2" /><path d="M86 28h14l2 22h-6l-3-14-3 14h-6z" fill="#7a3f4d" /><path d="M24 24v4M34 25v4M56 26v4M68 26v4M88 26v4M98 26v4" stroke="#f1ecdd" strokeWidth="1.6" />
    <path d="M20 52h36v34H20z" fill="#e7ebea" /><path d="M20 52h36v7H20z" fill="#c3ced3" /><path d="M24 55.5h8" stroke="#6f858c" strokeWidth="1.8" /><circle cx="50" cy="55.5" r="1.8" fill="#e0b15a" /><circle cx="38" cy="72" r="10.5" fill="#8fa3aa" /><circle cx="38" cy="72" r="8" fill="#24405a" /><path d="M30.5 74c4-3 7 2 15-1a8 8 0 0 1-15 1z" fill="#79b4cc" />
    <path d="M70 58h38v10H70z" fill="#d6cfbb" /><path d="M68 55h42v5H68z" fill="#f1ecdd" /><path d="M73 68h5v18h-5zM100 68h5v18h-5z" fill="#b3aa93" /><path d="M89 55v-8h7v3" stroke="#c9a765" strokeWidth="2" fill="none" />
    <path d="M120 66h28l-4 20h-20z" fill="#b9793f" /><path d="M121 72h26M123 79h22" stroke="#7b5433" strokeWidth="1.4" /><path d="M122 66c1-7 8-4 10-7 3-4 13-1 14 7z" fill="#e9e4d6" /><path d="M116 86V48" stroke="#a56e40" strokeWidth="2" /><path d="M112 80h8l2 6h-12z" fill="#e0b15a" />
  </>,
  escritorio: <>
    <path d="M10 18h40v68H10z" fill="#6b4426" /><path d="M13 21h34v18H13zM13 42h34v18H13zM13 63h34v20H13z" fill="#3d2514" />
    <path d="M15 25h4v14h-4zM31 24h4v15h-4zM17 47h4v13h-4zM37 45h5v15h-5z" fill="#7a3f4d" /><path d="M20 22h5v17h-5zM36 27h4v12h-4zM22 44h4v16h-4zM15 68h18v4H15z" fill="#35577a" /><path d="M26 26h4v13h-4zM28 48h7v12h-7zM15 73h20v4H15zM15 78h16v5H15z" fill="#b38b45" /><path d="M41 82c-2-8 0-12 1-14 3 4 3 10 1 14z" fill="#5d9560" />
    <path d="M74 18h44v26H74z" fill="#c9a765" /><path d="M76 20h40v22H76z" fill="#1f3350" /><path d="M82 36l8-9 7 6 10-8" stroke="#f0cf8a" strokeWidth="1.3" fill="none" /><g fill="#f3e7bd"><circle cx="82" cy="36" r="1.6" /><circle cx="90" cy="27" r="1.6" /><circle cx="97" cy="33" r="1.6" /><circle cx="107" cy="25" r="1.6" /></g>
    <path d="M62 62h86v5H62z" fill="#a56e40" /><path d="M66 67h5v19h-5zM124 67h20v19h-20z" fill="#7b5433" /><path d="M124 76h20" stroke="#4a2f1c" strokeWidth="1.4" /><path d="M132 71.500h4M132 81h4" stroke="#f0cf8a" strokeWidth="1.8" />
    <path d="M78 62c5-4 10-4 14 0 4-4 9-4 14 0v-9c-5-4-10-4-14 0-4-4-9-4-14 0z" fill="#fff9ea" /><path d="M92 53v9" stroke="#b3aa93" strokeWidth="1.2" /><path d="M138 62h-12M132 62l-4-12 8-7" stroke="#c9a765" strokeWidth="2" fill="none" /><path d="M136 38l8 9-10 4z" fill="#f0cf8a" />
    <path d="M86 68h20v5H86z" fill="#7a3f4d" /><path d="M89 73v13M103 73v13" stroke="#5e3b20" strokeWidth="2.4" />
  </>,
  varanda: <>
    <path d="M-200-500h560V60h-560z" fill="#1a2b4d" /><g fill="#f3e7bd"><circle cx="36" cy="20" r="1" /><circle cx="64" cy="12" r="1.2" /><circle cx="104" cy="22" r="1" /><circle cx="148" cy="14" r="1.2" /><circle cx="122" cy="34" r=".9" /></g><path d="M-200 60c40-16 90-8 130-14 40 8 60-6 100 2 50-12 80 6 330-6v18z" fill="#24405a" />
    <path d="M-200 52h560" stroke="#d6cfbb" strokeWidth="3" /><path d="M-190 54v32M-160 54v32M-130 54v32M-100 54v32M-70 54v32M-40 54v32M-10 54v32M8 54v32M26 54v32M44 54v32M62 54v32M80 54v32M98 54v32M116 54v32M134 54v32M152 54v32M170 54v32M200 54v32M230 54v32M260 54v32M290 54v32M320 54v32" stroke="#a79f8a" strokeWidth="2" />
    <path d="M28-500V18" stroke="#a79f8a" /><path d="M18 18h20l-3 10H21z" fill="#b9793f" /><path d="M20 18c-8 8-6 18-10 24M26 20c-3 12 2 18-2 28M34 18c6 8 4 20 9 26M28 18c-2-6-8-8-12-6M30 18c2-6 8-8 12-5" stroke="#6fa06a" strokeWidth="2.600" fill="none" strokeLinecap="round" />
    <path d="M58 70h34v3H58z" fill="#a56e40" /><path d="M74 73l-9 13M76 73l9 13" stroke="#7b5433" strokeWidth="2.4" /><path d="M69 70v-6h8v6z" fill="#f1ecdd" /><path d="M77 66h3" stroke="#f1ecdd" strokeWidth="1.8" /><path d="M42 58h3v16h12v12M45 74v12" stroke="#a56e40" strokeWidth="2.600" fill="none" />
    <path d="M108 70h18l-3 16h-12z" fill="#b4532f" /><path d="M117 70c-10-4-14-14-11-22 7 3 11 11 11 22zM117 70c0-13 5-20 13-22 0 10-5 19-13 22z" fill="#5d9560" /><path d="M134 74h16l-2 12h-12z" fill="#5d86a0" /><path d="M142 74V58" stroke="#5d9560" strokeWidth="1.8" /><g fill="#d9738a"><circle cx="142" cy="55" r="3" /><circle cx="137.500" cy="59" r="3" /><circle cx="146.500" cy="59" r="3" /></g><circle cx="142" cy="58" r="1.800" fill="#f0cf8a" />
  </>,
  outro: <>
    <path d="M22 26h34v60H22z" fill="#5e3b20" /><path d="M25 29h28v57H25z" fill="#8a5a34" /><path d="M29 34h20v18H29zM29 58h20v22H29z" fill="#a56e40" /><circle cx="48" cy="56" r="2" fill="#f0cf8a" />
    <path d="M70 34h30" stroke="#7b5433" strokeWidth="4" strokeLinecap="round" /><path d="M75 34v5M85 34v5M95 34v5" stroke="#c9a765" strokeWidth="2.200" strokeLinecap="round" /><path d="M71 40h9l3 24H69z" fill="#35577a" /><path d="M92 40c4-3 8 0 6 4l-2 12h-5z" fill="#7a3f4d" />
    <path d="M68 74h36v4H68z" fill="#a56e40" /><path d="M71 78v8M101 78v8" stroke="#7b5433" strokeWidth="2.600" /><path d="M74 74c0-3 9-3 9 0zM86 74c0-3 9-3 9 0z" fill="#b38b45" />
    <path d="M116 58h34v28h-34z" fill="#b9793f" /><path d="M116 58h34v6h-34z" fill="#d39a5c" /><path d="M130 58h6v12h-6z" fill="#e9dcc0" /><path d="M121 40h22v18h-22z" fill="#a56e40" /><path d="M121 40h22v4h-22z" fill="#c98d50" />
  </>,
};

/**
 * O cômodo desenhado, com a luz que ele tem (0 a 1). É decoração: quem usa a cena dá o nome e o estado em texto.
 * Com a luz baixa, a noite cobre os móveis; com a luz alta, a lâmpada acende e o calor desce do teto.
 */
export function Cena({ tipo, luz, className = '' }: { tipo: TipoDeComodo; luz: number; className?: string }) {
  return <span className={`mv-cena ${className}`} data-tipo={tipo} data-luz={luz >= 0.85 ? 'cheia' : luz < 0.2 ? 'baixa' : undefined} style={{ '--luz': luz.toFixed(3) } as CSSProperties} aria-hidden="true">
    <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMax meet" focusable="false">
      <rect className="mv-parede" x="-200" y="-500" width="560" height="586" />
      {MOVEIS[tipo]}
      <rect className="mv-chao" x="-200" y="86" width="560" height="14" /><path d="M-200 86.500h560" stroke="#000" strokeOpacity=".3" /><path d="M-200 93h560" stroke="#000" strokeOpacity=".16" />
      <rect className="mv-noite" x="-200" y="-500" width="560" height="600" />
      {tipo !== 'varanda' && <><path d="M80-500V6" stroke="#c9a765" strokeWidth="1" /><path d="M71 13c0-9 18-9 18 0z" fill="#b38b45" /><circle className="mv-lampada" cx="80" cy="14" r="4" /></>}
    </svg>
    <i className="mv-calor" /><i className="mv-poeira" /><i className="mv-faiscas" />
  </span>;
}
