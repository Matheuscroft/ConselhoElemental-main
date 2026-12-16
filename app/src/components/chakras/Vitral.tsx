import { memo, type CSSProperties } from 'react';
import { CHAKRAS, type ChakraId } from '@/lib/chakras/chakras';
import { ESTADOS, type LeituraDosChakras } from '@/lib/chakras/leitura';
import { CENA, fatia, mistura } from './desenho';
import { Rosacea } from './Rosacea';

/** Do alto para a raiz, como no corpo. */
const DO_ALTO = [...CHAKRAS].reverse();
const { largura, altura, eixo, alturas } = CENA;
const ARCO = 'M16 410V150C16 88 58 40 116 12C174 40 216 88 216 150V410Z';
const BORDA = 'M23 403V151C23 93 62 49 116 21C170 49 209 93 209 151V403Z';
const CHUMBO = { stroke: '#05080f', strokeWidth: 2.2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

/** A noite em volta da figura: vidros em raios que saem da cabeça, mais fechados quanto mais longe. */
const NOITE = (() => {
  const aneis = [40, 78, 122, 176, 330], raios = 26;
  const tons = [['#34568f', '#2b4a80', '#3c619c'], ['#24427a', '#1d376a', '#2a4b85'], ['#19305c', '#14284f', '#1f3a6b'], ['#101f3f', '#0d1933', '#15284c']];
  let semente = 11;
  const sorteio = () => (semente = semente * 16807 % 2147483647) / 2147483647;
  const vidros = new Map<string, string>();
  aneis.slice(0, -1).forEach((dentro, anel) => {
    for (let i = 0; i < raios; i += 1) {
      const passo = 2 * Math.PI / raios, de = (i + (anel % 2 ? .5 : 0)) * passo, tom = tons[anel][Math.floor(sorteio() * 3)];
      vidros.set(tom, (vidros.get(tom) ?? '') + fatia(dentro, aneis[anel + 1], de, de + passo));
    }
  });
  return [...vidros];
})();

/** Estrelas de quatro pontas, pequenas, nos vidros da noite. */
const ESTRELAS = ([[60, 96, 4.5], [176, 104, 3.5], [42, 168, 3], [190, 176, 4], [58, 66, 2.6], [166, 62, 2.6]] as const)
  .map(([x, y, r]) => `M${x} ${y - r * 1.5}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r * 1.5}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r * 1.5}Z`).join('');

/** Os tons do manto, do mais claro ao mais fechado. O lado direito fica na sombra, porque a luz vem do alto à esquerda. */
const MANTO = { luz: ['#b4c1e6', '#8fa1d4', '#6d82bd', '#4c61a0', '#34477f', '#1e2d58'], sombra: ['#8293c6', '#6678b0', '#4d6099', '#384a80', '#263764', '#172346'] } as const;

/** Metade da figura; a outra é a mesma, espelhada. As mangas largas se encontram no colo, e as mãos amparam a luz. */
function Metade({ lado }: { lado: keyof typeof MANTO }) {
  const tom = (i: number) => `url(#chak-m-${lado}-${i})`, pele = lado === 'luz' ? '#d9deee' : '#a9b3d0', latao = lado === 'luz' ? '#c9a962' : '#8c7440';
  return <g transform={lado === 'sombra' ? 'translate(232 0) scale(-1 1)' : undefined}>
    <path d="M72 176C55 184 48 200 45 222C40 262 34 316 28 358C27 372 32 381 42 382L58 382C59 330 62 250 72 176Z" fill={tom(3)} {...CHUMBO} />
    <path d="M72 176C62 250 59 330 58 382L88 386C86 320 86 250 91 188Z" fill={tom(4)} {...CHUMBO} />
    <path d="M91 188C86 250 86 320 88 386L116 388V192Z" fill={tom(5)} {...CHUMBO} />
    <path d="M46 357C33 363 26 371 29 378C31 384 38 386 46 386L116 390V373C90 376 62 370 46 357Z" fill={tom(3)} {...CHUMBO} />
    <path d="M116 350C96 344 66 346 46 357C62 370 90 376 116 374Z" fill={tom(1)} {...CHUMBO} />
    <path d="M60 361C76 354 94 352 108 354M42 372C58 380 84 383 104 382" fill="none" {...CHUMBO} strokeWidth={1.3} />
    <path d="M73 177C57 186 50 204 47 230C58 239 74 241 86 236C86 218 88 203 91 188Z" fill={tom(0)} {...CHUMBO} />
    <path d="M47 230C43 250 40 266 40 281C40 294 47 303 58 308C66 299 78 293 89 291C85 273 85 252 86 236C74 241 58 239 47 230Z" fill={tom(2)} {...CHUMBO} />
    <path d="M62 238C58 260 56 282 60 304M75 240C71 258 71 276 75 294" fill="none" {...CHUMBO} strokeWidth={1.3} />
    <path d="M58 308C66 298 81 290 101 290C103 306 100 322 95 333C89 345 80 351 68 350C56 345 51 325 58 308Z" fill={tom(0)} {...CHUMBO} />
    <path d="M58 322C70 331 84 333 96 330C90 345 80 351 68 350C60 346 57 335 58 322Z" fill={tom(2)} {...CHUMBO} strokeWidth={1.6} />
    <path d="M62 311C74 304 88 301 101 302" fill="none" {...CHUMBO} strokeWidth={1.3} />
    <path d="M104 298C110 299 114 301 116 303V343C106 342 99 335 100 322Z" fill={pele} {...CHUMBO} strokeWidth={1.8} />
    <path d="M101 289L107 290C109 306 106 323 100 335C93 348 83 355 69 355L67 350C80 350 89 344 95 333C100 322 103 306 101 289Z" fill={latao} {...CHUMBO} strokeWidth={1.6} />
    <path d="M92 162C83 165 76 170 72 176C86 189 102 193 116 193V174Z" fill={tom(1)} {...CHUMBO} />
    <path d="M116 75C93 78 78 96 77 122C76 141 82 154 92 163L116 175V151C100 148 90 137 90 119C90 103 100 90 116 88Z" fill={tom(0)} {...CHUMBO} />
    <path d="M100 79C84 88 77 104 77 122C76 141 82 154 92 163L100 167C86 152 81 138 82 121C83 103 89 89 100 79Z" fill={tom(2)} {...CHUMBO} strokeWidth={1.6} />
    <path d="M73.5 179C87 190.5 102 195 116 195" fill="none" stroke={latao} strokeWidth="2.2" />
  </g>;
}

const Janela = memo(function Janela() {
  return <svg className="chak-janela" viewBox={`0 0 ${largura} ${altura}`} aria-hidden="true" focusable="false">
    <defs>
      <clipPath id="chak-arco"><path d={ARCO} /></clipPath>
      <radialGradient id="chak-lua" cx=".22" cy=".1" r="1"><stop stopColor="#eef3ff" stopOpacity=".3" /><stop offset=".42" stopColor="#8fabdd" stopOpacity=".05" /><stop offset="1" stopColor="#04060c" stopOpacity=".5" /></radialGradient>
      <linearGradient id="chak-some" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" stopOpacity="0" /><stop offset=".16" stopColor="#fff" /><stop offset=".86" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <linearGradient id="chak-pedra" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#1d273a" /><stop offset="1" stopColor="#0a0f19" /></linearGradient>
      <linearGradient id="chak-cantaria" gradientUnits="userSpaceOnUse" x1="10" y1="20" x2="225" y2="400"><stop stopColor="#586a8a" /><stop offset=".45" stopColor="#33415b" /><stop offset="1" stopColor="#1a2334" /></linearGradient>
      <linearGradient id="chak-peitoril" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#46556f" /><stop offset=".2" stopColor="#243047" /><stop offset="1" stopColor="#0d131f" /></linearGradient>
      <linearGradient id="chak-feixe" x1="0" y1="0" x2="1" y2=".9"><stop stopColor="#fff" stopOpacity=".16" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      {(['luz', 'sombra'] as const).map(lado => MANTO[lado].map((tom, i) => <linearGradient key={tom} id={`chak-m-${lado}-${i}`} x1="0" y1="0" x2=".7" y2="1">
        <stop stopColor={mistura(tom, '#ffffff', .14)} /><stop offset=".5" stopColor={tom} /><stop offset="1" stopColor={mistura(tom, '#0a1230', .32)} />
      </linearGradient>))}
      <mask id="chak-parede"><rect width={largura} height={altura} fill="url(#chak-some)" /></mask>
    </defs>
    <g mask="url(#chak-parede)">
      <rect width={largura} height={altura} fill="url(#chak-pedra)" />
      <path d="M0 44H390M0 93H390M0 142H390M0 190H390M0 238H390M0 286H390M0 334H390M0 383H390M372 93v49M350 142v48M376 190v48M360 238v48M374 286v48M352 334v49" stroke="#04070d" strokeOpacity=".55" fill="none" />
      <path d="M0 45.3H390M0 94.3H390M0 143.3H390M0 191.3H390M0 239.3H390M0 287.3H390M0 335.3H390M0 384.3H390M373.3 93v49M351.3 142v48M377.3 190v48M361.3 238v48M375.3 286v48M353.3 334v49" stroke="#fff" strokeOpacity=".04" fill="none" />
    </g>
    <path d={ARCO} fill="#05080f" stroke="#05080f" strokeWidth="24" />
    <path d={ARCO} fill="none" stroke="url(#chak-cantaria)" strokeWidth="20" />
    <path d={ARCO} fill="none" stroke="#05080f" strokeWidth="20" strokeDasharray="1.4 40" strokeDashoffset="-18" opacity=".6" />
    <path d={ARCO} fill="none" stroke="#0b111d" strokeWidth="8" />
    <g clipPath="url(#chak-arco)">
      <rect width="232" height="412" fill="#0d1933" />
      <g transform="translate(116 118)">{NOITE.map(([tom, d]) => <path key={tom} d={d} fill={tom} stroke="#05080f" strokeWidth="1.7" />)}</g>
      <path d={ESTRELAS} fill="#f3e3b4" opacity=".85" />
      <path d={BORDA} fill="none" stroke="#05080f" strokeWidth="15" />
      <path d={BORDA} fill="none" stroke="#2a5288" strokeWidth="10.5" strokeDasharray="20 2.6" />
      <path d={BORDA} fill="none" stroke="#a88a4c" strokeWidth="10.5" strokeDasharray="8 82.4" strokeDashoffset="-28.6" />
      <circle cx={eixo} cy="118" r="48" fill="#05080f" /><circle cx={eixo} cy="118" r="42" fill="none" stroke="#b0914f" strokeWidth="9" strokeDasharray="14.1 2.4" /><circle cx={eixo} cy="118" r="36" fill="#22406f" />
      <path d="M28 384C70 375 162 375 204 384C209 391 202 399 190 400C140 404 92 404 42 400C30 399 23 391 28 384Z" fill="#7c6538" {...CHUMBO} /><path d="M62 380V402M96 378V403M136 378V403M170 380V402" {...CHUMBO} strokeWidth={1.5} />
      <Metade lado="sombra" /><Metade lado="luz" />
      <path d="M103 192H129V300L116 310L103 300Z" fill="#1a2a55" {...CHUMBO} /><path d="M106.5 194V298M125.5 194V298" stroke="#c9a962" strokeWidth="1.4" />
      <ellipse cx={eixo} cy="119" rx="25.5" ry="31" fill="#080e1d" {...CHUMBO} strokeWidth={4.6} /><ellipse cx={eixo} cy="119" rx="25.5" ry="31" fill="none" stroke="#c9a962" strokeWidth="1.8" />
      <rect width="232" height="412" fill="url(#chak-lua)" />
      <path d="M0 40L90 0H150L0 250ZM0 300L190 0H214L0 350Z" fill="url(#chak-feixe)" />
    </g>
    <path d={ARCO} fill="none" stroke="url(#chak-latao)" strokeWidth="3" />
    <path d="M0 413H390V426H0Z" fill="url(#chak-peitoril)" mask="url(#chak-parede)" />
  </svg>;
});

/** As cores que a luz deixa no peitoril: só de quem está aceso. */
function Reflexos({ leitura }: { leitura: LeituraDosChakras }) {
  return <div className="chak-reflexos" aria-hidden="true">
    {CHAKRAS.map((chakra, i) => {
      const estado = leitura.estados[chakra.id];
      return estado !== 'sem-sinal' && <i key={chakra.id} data-estado={estado} style={{ '--chak-cor': chakra.cor, '--i': i } as CSSProperties} />;
    })}
  </div>;
}

/**
 * O vitral com a figura de manto, sem gênero e sem rosto, e as sete rosáceas. Cada linha é um botão só (rosácea, nome e
 * estado), para o toque e o teclado. O estado vem escrito; a luz e a cor só o acompanham.
 */
export function Vitral({ leitura, ativo, aoTocar }: { leitura?: LeituraDosChakras; ativo: ChakraId | null; aoTocar: (id: ChakraId) => void }) {
  return <div className="chak-vitral">
    <Janela />
    {leitura && <><Reflexos leitura={leitura} /><span className="chak-feixe" aria-hidden="true" /></>}
    <ul>
      {DO_ALTO.map((chakra, i) => {
        const estado = leitura?.estados[chakra.id], foco = leitura?.foco === chakra.id;
        return <li key={chakra.id} style={{ '--y': `${alturas[chakra.id] / altura * 100}%`, '--i': DO_ALTO.length - 1 - i, '--chak-cor': chakra.cor } as CSSProperties} data-estado={estado}>
          <button type="button" aria-pressed={ativo === chakra.id} data-foco={foco || undefined} onClick={() => aoTocar(chakra.id)}>
            <span className="chak-engaste"><Rosacea chakra={chakra.id} estado={estado} /></span>
            <span className="chak-rotulo">
              <strong>{chakra.nome}</strong>
              <small>{estado ? ESTADOS[estado] : chakra.tema}{foco && <em>, seu foco</em>}</small>
            </span>
          </button>
        </li>;
      })}
    </ul>
  </div>;
}
