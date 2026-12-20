import { useId } from 'react';
import { Mini } from './Mini';

/** Cada miniatura é um desenho próprio, pequeno e decorativo, do mesmo objeto da peça do módulo (sem importar a peça: ela é um botão). */

// ---------------------------------------------------------------- Caldeirão
const CHAMAS = [[52, 60, 12], [76, 78, 13], [120, 96, 16], [164, 78, 13], [188, 60, 12]] as const;
const FRENTE = [[92, 40, 9], [120, 50, 10], [148, 40, 9]] as const;
const chama = (cx: number, h: number, w: number) => `M${cx - w} 210 C${cx - w} ${210 - h * .4} ${cx - w * .2} ${210 - h * .65} ${cx} ${210 - h} C${cx + w * .2} ${210 - h * .65} ${cx + w} ${210 - h * .4} ${cx + w} 210 Z`;
const CORPO = 'M72 76 C28 86 22 148 58 180 C84 200 156 200 182 180 C218 148 212 86 168 76 Z';

/** O caldeirão de ferro no fogo, na mesma forma da peça do módulo. O caldo aparece na boca: sobe até kcal ÷ meta, na cor do macro dominante. */
export function MiniCaldeirao({ nivel, caldo }: { nivel: number | null; caldo: 'proteina' | 'carbo' | 'gordura' | 'terra' }) {
  const id = useId().replace(/\W/g, '');
  const parte = nivel === null ? .6 : Math.max(0, Math.min(1, nivel));
  const desce = (1 - parte) ** 1.6 * 18;
  return <Mini nome="caldeirao" className="mi-caldeirao">
    <svg viewBox="0 0 240 226" data-caldo={caldo} focusable="false" style={{ '--vapor': .25 + parte * .6 } as React.CSSProperties}>
      <defs>
        <clipPath id={`${id}b`}><ellipse cx="120" cy="74" rx="46" ry="8" /></clipPath>
        <linearGradient id={`${id}f`} x1="0" x2="1"><stop offset="0" className="mc-f0" /><stop offset=".2" className="mc-f1" /><stop offset=".48" className="mc-f2" /><stop offset="1" className="mc-f3" /></linearGradient>
        <linearGradient id={`${id}g`} x1="0" x2="0" y1="1" y2="0"><stop offset="0" className="mc-g0" /><stop offset=".55" className="mc-g1" /><stop offset="1" className="mc-g2" /></linearGradient>
        <radialGradient id={`${id}r`}><stop offset="0" className="mc-b0" /><stop offset="1" className="mc-b1" /></radialGradient>
        <radialGradient id={`${id}e`}><stop offset="0" className="mc-e0" /><stop offset="1" className="mc-e1" /></radialGradient>
      </defs>
      <ellipse cx="120" cy="196" rx="96" ry="30" fill={`url(#${id}r)`} />
      <g className="mc-toras"><rect x="62" y="206" width="116" height="12" rx="6" transform="rotate(6 120 212)" /><rect x="62" y="206" width="116" height="12" rx="6" transform="rotate(-6 120 212)" /><rect x="76" y="214" width="88" height="10" rx="5" /></g>
      <g>{CHAMAS.map(([cx, h, w], i) => <g key={cx} className="mc-chama" style={{ '--i': i } as React.CSSProperties}>
        <path fill={`url(#${id}g)`} d={chama(cx, h, w)} /><path className="mc-miolo" d={chama(cx, h * .55, w * .45)} /></g>)}</g>
      <g transform="translate(0 -12)">
        <path className="mc-pe" d="M74 188 L68 206 Q68 210 73 210 L88 210 Q92 210 91 205 L88 192 Z" /><path className="mc-pe" d="M166 188 L172 206 Q172 210 167 210 L152 210 Q148 210 149 205 L152 192 Z" />
        <circle className="mc-asa" cx="40" cy="104" r="13" /><circle className="mc-asa" cx="200" cy="104" r="13" />
        <path className="mc-corpo" fill={`url(#${id}f)`} d={CORPO} />
        <path className="mc-reflexo" d="M50 118 C48 140 56 160 72 174" />
        <ellipse className="mc-boca" cx="120" cy="74" rx="50" ry="10" />
        <g clipPath={`url(#${id}b)`}><g style={{ transform: `translateY(${desce}px)` }}><ellipse className="mc-caldo" cx="120" cy="74" rx="52" ry="9" fill={`url(#${id}e)`} /><ellipse className="mc-brilho" cx="108" cy="73" rx="16" ry="2.2" /></g></g>
        <ellipse className="mc-borda" cx="120" cy="74" rx="50" ry="10" /><path className="mc-borda-luz" d="M82 70 C94 63 146 63 158 70" />
        <g className="mc-vapor"><path d="M104 62 C98 50 110 44 104 30" /><path d="M122 60 C116 46 128 38 122 22" /><path d="M140 62 C134 52 146 46 140 34" /></g>
      </g>
      <g>{FRENTE.map(([cx, h, w], i) => <g key={cx} className="mc-chama" style={{ '--i': i + 2 } as React.CSSProperties}><path fill={`url(#${id}g)`} d={chama(cx, h, w)} /><path className="mc-miolo" d={chama(cx, h * .55, w * .45)} /></g>)}</g>
    </svg>
  </Mini>;
}

// ------------------------------------------------------------------- Cofre
/** A caixa registradora de latão: visor, teclas e gaveta. Nunca mostra número: com "ocultar valores" o visor fica em traços. */
export function MiniCofre({ oculto }: { oculto: boolean }) {
  return <Mini nome="cofre" className="mi-cofre">
    <svg viewBox="0 0 72 72" focusable="false">
      <path className="mi-latao-escuro" d="M8 62 L12 50 H60 L64 62 Z" />
      <path className="mi-latao" d="M14 50 L18 36 H54 L58 50 Z" />
      <rect className="mi-latao-escuro" x="12" y="8" width="48" height="22" rx="4" />
      <rect className="mi-visor" x="16" y="12" width="40" height="14" rx="2.5" />
      {oculto
        ? <g className="mi-digitos" data-oculto=""><path d="M21 19 H27 M31 19 H37 M41 19 H47" /></g>
        : <g className="mi-digitos"><rect x="22" y="15.5" width="3.5" height="7" rx="1" /><rect x="29" y="15.5" width="3.5" height="7" rx="1" /><rect x="36" y="15.5" width="3.5" height="7" rx="1" /><rect className="mi-cursor" x="44" y="15.5" width="3.5" height="7" rx="1" /></g>}
      <path className="mi-latao-luz" d="M14 30 H58 L54 36 H18 Z" />
      <g className="mi-teclas">{[0, 1, 2].flatMap(l => [0, 1, 2, 3].map(c => <circle key={`${l}${c}`} cx={22 + c * 9.3 + l * -1.2} cy={41 + l * 3.4} r="2" />))}</g>
      <rect className="mi-gaveta" x="10" y="52" width="52" height="8" rx="2" /><rect className="mi-gaveta-luz" x="30" y="55" width="12" height="2.4" rx="1.2" />
    </svg>
  </Mini>;
}

// ------------------------------------------------------------------ Ofício
const marca = (i: number, r1: number, r2: number) => {
  const a = i * Math.PI / 6;
  return `M${36 + Math.sin(a) * r1} ${40 - Math.cos(a) * r1} L${36 + Math.sin(a) * r2} ${40 - Math.cos(a) * r2}`;
};
/** O relógio de bolso: o ponteiro dos minutos anda em turno; fora dele fica parado. O arco é o que já foi feito do dia. */
export function MiniRelogio({ aberto, fracao }: { aberto: boolean; fracao: number | null }) {
  const volta = 2 * Math.PI * 25;
  return <Mini nome="relogio" className="mi-relogio">
    <svg viewBox="0 0 72 72" data-aberto={aberto ? '' : undefined} focusable="false">
      <rect className="mi-latao" x="32" y="3" width="8" height="7" rx="2" />
      <circle className="mi-argola" cx="36" cy="8" r="6" />
      <circle className="mi-latao" cx="36" cy="40" r="30" />
      <circle className="mi-latao-luz-aro" cx="36" cy="40" r="28.5" />
      <circle className="mi-mostrador" cx="36" cy="40" r="25" />
      {fracao !== null && fracao > 0 && <circle className="mi-reserva" cx="36" cy="40" r="25" strokeDasharray={`${Math.min(1, fracao) * volta} ${volta}`} transform="rotate(-90 36 40)" />}
      <path className="mi-marcas" d={Array.from({ length: 12 }, (_, i) => marca(i, i % 3 === 0 ? 19 : 21, 23)).join(' ')} />
      <path className="mi-hora" d="M36 40 L36 40 L30 33" />
      <g className="mi-minuto"><path d="M36 40 L36 20" /></g>
      <circle className="mi-pino" cx="36" cy="40" r="2.2" />
    </svg>
  </Mini>;
}

// ------------------------------------------------------------------- Laços
/** O baralho de pessoas: três cartas abertas, a da frente com a silhueta de alguém. Não mostra nomes. */
export function MiniLeque() {
  const carta = (giro: number, cor: string, frente = false) => <g transform={`rotate(${giro} 36 62)`} className="mi-carta" data-frente={frente ? '' : undefined} style={{ '--cor': cor } as React.CSSProperties}>
    <rect x="22" y="12" width="28" height="42" rx="4" />
    {frente ? <g className="mi-pessoa"><circle cx="36" cy="27" r="6" /><path d="M25 47 C25 38 47 38 47 47 Z" /></g> : <circle className="mi-pessoa-pequena" cx="36" cy="26" r="4" />}
  </g>;
  return <Mini nome="lacos" className="mi-lacos">
    <svg viewBox="0 0 72 72" focusable="false"><g className="mi-balanco">
      {carta(-30, 'var(--element-agua)')}{carta(-15, 'var(--element-terra)')}{carta(15, 'var(--element-ar)')}{carta(30, 'var(--element-fogo)')}{carta(0, 'rgb(var(--el-gold))', true)}
    </g><circle className="mi-pino" cx="36" cy="62" r="3" /></svg>
  </Mini>;
}

// ------------------------------------------------------------------- Liceu
const LOMBADAS = [[7, 30, 'var(--element-agua)'], [8, 38, 'var(--element-fogo)'], [9, 33, 'var(--element-terra)'], [7, 40, 'var(--element-ar)'], [8, 28, 'rgb(var(--el-gold))'], [9, 36, 'var(--element-agua)']] as const;
/** A estante de cursos: lombadas em pé, uma delas sobe um pouco, como o livro puxado. A fita desce até onde o curso foi. */
export function MiniEstante({ parte }: { parte: number | null }) {
  const inicios = LOMBADAS.map((_, i) => 7 + LOMBADAS.slice(0, i).reduce((soma, [w]) => soma + w + 2, 0));
  return <Mini nome="liceu" className="mi-liceu">
    <svg viewBox="0 0 72 72" focusable="false">
      <rect className="mi-prateleira" x="3" y="56" width="66" height="6" rx="1.5" /><rect className="mi-prateleira-luz" x="3" y="56" width="66" height="1.6" />
      {LOMBADAS.map(([w, h, cor], i) => {
        const x0 = inicios[i];
        const fita = Math.max(.15, parte === null ? .4 : Math.min(1, parte / 100));
        return <g key={i} className="mi-lombada" data-puxada={i === 3 ? '' : undefined} style={{ '--cor': cor } as React.CSSProperties}>
          <rect x={x0} y={56 - h} width={w} height={h} rx="1.5" /><rect className="mi-lombada-luz" x={x0 + 1} y={56 - h} width="1.4" height={h} />
          <rect className="mi-lombada-faixa" x={x0} y={56 - h + 5} width={w} height="2" /><rect className="mi-lombada-faixa" x={x0} y={56 - h + 9} width={w} height="1.2" />
          <rect className="mi-fita" x={x0 + w / 2 - 1} y={56 - h} width="2" height={Math.round(h * fita)} />
        </g>;
      })}
    </svg>
  </Mini>;
}

// ------------------------------------------------------------------ Ateliê
const MUSAS: [string, string][] = [['var(--element-fogo)', 'rgb(var(--el-gold))'], ['var(--element-agua)', 'var(--element-ar)'], ['var(--element-ar)', 'var(--element-agua)'], ['var(--element-terra)', 'rgb(var(--el-gold))'], ['rgb(var(--el-gold))', 'var(--element-fogo)']];
/** O leque de artes: cartas presas numa dobradiça, cada uma com o medalhão de uma musa; a do meio sobe para fora do arco. */
export function MiniLequeDeArtes() {
  return <Mini nome="atelie" className="mi-atelie">
    <svg viewBox="0 0 72 72" focusable="false"><g className="mi-balanco">
      {MUSAS.map(([a, b], i) => {
        const giro = (i - 2) * 17, meio = i === 2;
        return <g key={i} transform={`rotate(${giro} 36 66)`} className="mi-carta" data-frente={meio ? '' : undefined} style={{ '--cor': a, '--cor2': b } as React.CSSProperties}>
          <g className={meio ? 'mi-sobe' : undefined}>
            <rect x="26" y={meio ? 7 : 11} width="20" height="40" rx="3.5" />
            <circle className="mi-medalhao" cx="36" cy={meio ? 22 : 24} r="6" /><circle className="mi-medalhao-miolo" cx="36" cy={meio ? 22 : 24} r="2.6" />
            <path className="mi-pena" d={`M31 ${meio ? 38 : 40} H41`} />
          </g>
        </g>;
      })}
    </g><circle className="mi-pino" cx="36" cy="66" r="3.2" /></svg>
  </Mini>;
}

// ------------------------------------------------------------------ Treinos
/** O relógio de dar corda sobre a fogueira: a chave gira devagar e a chama bruxuleia. */
export function MiniTreino({ feito }: { feito: boolean }) {
  return <Mini nome="treino" className="mi-treino">
    <svg viewBox="0 0 72 72" data-feito={feito ? '' : undefined} focusable="false">
      <ellipse className="mi-brasa" cx="36" cy="64" rx="28" ry="6" />
      <g className="mi-toras"><rect x="16" y="62" width="40" height="5" rx="2.5" transform="rotate(6 36 65)" /><rect x="16" y="62" width="40" height="5" rx="2.5" transform="rotate(-6 36 65)" /></g>
      <g className="mi-fogo"><path className="mi-chama" style={{ '--i': 0 } as React.CSSProperties} d="M24 64 C20 56 26 52 25 44 C31 50 33 56 31 64 Z" /><path className="mi-chama" style={{ '--i': 1 } as React.CSSProperties} d="M30 64 C28 52 36 48 36 36 C43 46 45 56 42 64 Z" /><path className="mi-chama" style={{ '--i': 2 } as React.CSSProperties} d="M41 64 C40 56 45 52 47 45 C52 52 52 58 49 64 Z" /><path className="mi-miolo" d="M33 64 C32 57 36 55 37 48 C41 54 41 60 39 64 Z" /></g>
      <g className="mi-chave"><path d="M56 30 H66" /><path d="M66 24 V36" /></g>
      <rect className="mi-latao" x="31" y="4" width="10" height="6" rx="2" />
      <path className="mi-sino" d="M18 20 C20 12 26 9 29 11 M54 20 C52 12 46 9 43 11" />
      <circle className="mi-latao" cx="36" cy="30" r="21" />
      <circle className="mi-mostrador" cx="36" cy="30" r="17.5" />
      <path className="mi-marcas" d={Array.from({ length: 12 }, (_, i) => `M${36 + Math.sin(i * Math.PI / 6) * 13.5} ${30 - Math.cos(i * Math.PI / 6) * 13.5} L${36 + Math.sin(i * Math.PI / 6) * 15.5} ${30 - Math.cos(i * Math.PI / 6) * 15.5}`).join(' ')} />
      <path className="mi-hora" d="M36 30 L36 20 M36 30 L42 33" />
      <circle className="mi-pino" cx="36" cy="30" r="2" />
    </svg>
  </Mini>;
}

// -------------------------------------------------------------- Enfermaria
/** O pergaminho enrolado com selo de cera. Não diz nada do corpo: só a forma. */
export function MiniPergaminho() {
  return <Mini nome="enfermaria" className="mi-enfermaria">
    <svg viewBox="0 0 72 72" focusable="false"><g className="mi-balanco">
      <g transform="rotate(-8 36 36)">
        <rect className="mi-papel" x="14" y="16" width="44" height="40" rx="2" />
        <path className="mi-linhas" d="M21 26 H51 M21 32 H46 M21 38 H50 M21 44 H40" />
        <rect className="mi-rolo-sombra" x="10" y="12" width="52" height="8" rx="4" />
        <rect className="mi-rolo" x="9" y="10" width="54" height="8" rx="4" /><circle className="mi-rolo-ponta" cx="9" cy="14" r="4.6" /><circle className="mi-rolo-ponta" cx="63" cy="14" r="4.6" />
        <rect className="mi-rolo" x="9" y="54" width="54" height="8" rx="4" /><circle className="mi-rolo-ponta" cx="9" cy="58" r="4.6" /><circle className="mi-rolo-ponta" cx="63" cy="58" r="4.6" />
        <path className="mi-fio" d="M36 56 C34 62 30 64 28 68 M36 56 C38 62 42 63 44 67" />
        <g className="mi-selo"><circle cx="36" cy="50" r="8" /><circle className="mi-selo-aro" cx="36" cy="50" r="5.6" /><path className="mi-selo-cruz" d="M36 46 V54 M32 50 H40" /></g>
      </g>
    </g></svg>
  </Mini>;
}
