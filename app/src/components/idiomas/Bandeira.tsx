/**
 * Bandeira e saudação de cada idioma do catálogo. Desenhadas aqui em SVG porque o Windows não mostra os emojis de
 * bandeira. A bandeira é só um sinal visual do idioma: o nome sempre vai ao lado.
 */
const estrela = (x: number, y: number, raio: number, cor: string) => {
  const pontos = Array.from({ length: 10 }, (_, i) => {
    const angulo = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? raio * .4 : raio;
    return `${(x + r * Math.cos(angulo)).toFixed(2)},${(y + r * Math.sin(angulo)).toFixed(2)}`;
  }).join(' ');
  return <polygon key={`${x}-${y}`} points={pontos} fill={cor} />;
};

const faixas = (cores: readonly string[], emPe: boolean) => cores.map((cor, i) =>
  <rect key={cor} x={emPe ? i * 20 : 0} y={emPe ? 0 : i * 40 / 3} width={emPe ? 20 : 60} height={emPe ? 40 : 40 / 3} fill={cor} />);

/** Um trigrama da bandeira coreana: três barras, inteiras ou partidas ao meio, viradas para o centro. */
const trigrama = (x: number, y: number, giro: number, partidas: readonly boolean[]) =>
  <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${giro})`} fill="#111">
    {partidas.map((partida, i) => partida
      ? <g key={i}><rect x={-4.5} y={-3.4 + i * 2.6} width={4} height={1.6} /><rect x={.5} y={-3.4 + i * 2.6} width={4} height={1.6} /></g>
      : <rect key={i} x={-4.5} y={-3.4 + i * 2.6} width={9} height={1.6} />)}
  </g>;

const BANDEIRAS: Record<string, React.ReactNode> = {
  en: <>
    <rect width="60" height="40" fill="#012169" />
    <path d="M0 0 60 40M60 0 0 40" stroke="#fff" strokeWidth="8" />
    <path d="M0 0 60 40M60 0 0 40" stroke="#c8102e" strokeWidth="3.5" />
    <path d="M30 0V40M0 20H60" stroke="#fff" strokeWidth="13" />
    <path d="M30 0V40M0 20H60" stroke="#c8102e" strokeWidth="8" />
  </>,
  es: <><rect width="60" height="40" fill="#aa151b" /><rect y="10" width="60" height="20" fill="#f1bf00" /></>,
  it: <>{faixas(['#009246', '#f5f5f5', '#ce2b37'], true)}</>,
  fr: <>{faixas(['#002395', '#f5f5f5', '#ed2939'], true)}</>,
  de: <>{faixas(['#111', '#d00', '#ffce00'], false)}</>,
  ja: <><rect width="60" height="40" fill="#f7f7f7" /><circle cx="30" cy="20" r="12" fill="#bc002d" /></>,
  ko: <>
    <rect width="60" height="40" fill="#f7f7f7" />
    <g transform="rotate(33.7 30 20)">
      <path d="M20 20a10 10 0 0 1 20 0Z" fill="#cd2e3a" />
      <path d="M20 20a10 10 0 0 0 20 0Z" fill="#0047a0" />
      <circle cx="25" cy="20" r="5" fill="#cd2e3a" />
      <circle cx="35" cy="20" r="5" fill="#0047a0" />
    </g>
    {trigrama(13, 9, -56, [false, false, false])}
    {trigrama(47, 9, 56, [true, false, true])}
    {trigrama(13, 31, 56, [false, true, false])}
    {trigrama(47, 31, -56, [true, true, true])}
  </>,
  zh: <>
    <rect width="60" height="40" fill="#de2910" />
    {estrela(11, 11, 6.5, '#ffde00')}
    {[[21, 4], [25, 9], [25, 16], [21, 21]].map(([x, y]) => estrela(x, y, 2.2, '#ffde00'))}
  </>,
};

/** Como cada idioma se chama e cumprimenta. */
const SAUDACOES: Record<string, { proprio: string; ola: string }> = {
  en: { proprio: 'English', ola: 'Hello' },
  es: { proprio: 'Español', ola: 'Hola' },
  it: { proprio: 'Italiano', ola: 'Ciao' },
  fr: { proprio: 'Français', ola: 'Bonjour' },
  de: { proprio: 'Deutsch', ola: 'Hallo' },
  ja: { proprio: '日本語', ola: 'こんにちは' },
  ko: { proprio: '한국어', ola: '안녕하세요' },
  zh: { proprio: '中文', ola: '你好' },
};
export const saudacaoDe = (codigo: string | null) => codigo ? SAUDACOES[codigo] ?? null : null;

/** Idioma fora do catálogo ganha as iniciais do nome que a pessoa deu. */
export function Bandeira({ codigo, nome }: { codigo: string | null; nome: string }) {
  const desenho = codigo ? BANDEIRAS[codigo] : null;
  return desenho
    ? <svg className="idiomas-bandeira" viewBox="0 0 60 40" aria-hidden="true" focusable="false">{desenho}</svg>
    : <span className="idiomas-bandeira idiomas-iniciais" aria-hidden="true">{Array.from(nome.trim()).slice(0, 2).join('').toUpperCase()}</span>;
}
