import { memo, type CSSProperties } from 'react';
import { CHAKRAS, type ChakraId } from '@/lib/chakras/chakras';
import { ESTADOS, type LeituraDosChakras } from '@/lib/chakras/leitura';
import { CENA } from './desenho';
import { Rosacea } from './Rosacea';

/** Do alto para a raiz, como no corpo. */
const DO_ALTO = [...CHAKRAS].reverse();
const { largura, altura, eixo, alturas } = CENA;
const ARCO = 'M16 430V158C16 92 58 42 116 12C174 42 216 92 216 158V430Z';
const BORDA = 'M23 423V159C23 97 62 51 116 21C170 51 209 97 209 159V423Z';
const CHUMBO = { stroke: '#05080f', strokeWidth: 2.4, strokeLinejoin: 'round' } as const;

/** Losangos de vidro azul com tons sorteados sempre do mesmo jeito. */
const LOSANGOS = (() => {
  const tons = ['#101c33', '#15284a', '#1a3158', '#0f1b31', '#1c375f', '#13233f'];
  let semente = 7;
  const sorteio = () => (semente = semente * 16807 % 2147483647) / 2147483647;
  const grupos = tons.map(() => '');
  for (let linha = 0; linha < 27; linha += 1) for (let coluna = -1; coluna < 9; coluna += 1) {
    const x = coluna * 28 + (linha % 2 ? 14 : 0) + 4, y = linha * 18 - 6;
    grupos[Math.floor(sorteio() * tons.length)] += `M${x} ${y - 18}L${x + 14} ${y}L${x} ${y + 18}L${x - 14} ${y}Z`;
  }
  return tons.map((tom, i) => ({ tom, d: grupos[i] }));
})();

/** Metade do manto; a outra é a mesma espelhada, com tons mais fechados, porque a luz vem do alto à esquerda. */
function Metade({ tons, espelho }: { tons: readonly [string, string, string, string]; espelho?: boolean }) {
  const [claro, medio, fundo, mao] = tons;
  return <g transform={espelho ? 'translate(232 0) scale(-1 1)' : undefined}>
    <path d="M116 352C92 344 58 344 38 362C24 375 26 396 46 402C70 408 96 406 116 402Z" fill={medio} {...CHUMBO} />
    <path d="M116 352C92 352 66 362 48 382C66 396 92 398 116 390Z" fill={claro} {...CHUMBO} />
    <path d="M100 166L90 170C80 206 78 262 82 346L116 356V166Z" fill={fundo} {...CHUMBO} />
    <path d="M92 168C72 174 60 184 55 204L38 300C35 322 38 340 46 352L78 350C86 320 88 250 92 168Z" fill={medio} {...CHUMBO} />
    <path d="M92 168C74 176 64 188 60 208L50 268C62 262 74 250 80 236C86 214 90 192 92 168Z" fill={claro} {...CHUMBO} />
    <path d="M50 268C46 298 46 326 56 350M80 236C74 270 68 310 68 350" fill="none" {...CHUMBO} strokeWidth={1.6} />
    <path d="M66 372C82 366 100 366 116 372M40 372C34 380 36 392 48 398" fill="none" {...CHUMBO} strokeWidth={1.4} />
    <path d="M51 349C57 345 70 345 75 349C77 356 71 362 63 362C54 362 49 356 51 349Z" fill={mao} {...CHUMBO} strokeWidth={1.8} />
    <path d="M44 341C54 334 70 334 81 340L79 351C70 345 56 345 47 352Z" fill="#8c7440" {...CHUMBO} strokeWidth={1.8} />
    <path d="M88.5 178C82 220 80 280 80 334" fill="none" stroke="#b8985a" strokeWidth="1.5" />
    <path d="M116 84C92 86 80 106 79 130C78 148 82 160 90 171L116 182V158C102 156 92 146 91 128C91 110 102 98 116 97Z" fill={claro} {...CHUMBO} />
    <path d="M86 107C82 130 86 150 100 163" fill="none" {...CHUMBO} strokeWidth={1.4} />
  </g>;
}

const Janela = memo(function Janela() {
  return <svg className="chak-janela" viewBox={`0 0 ${largura} ${altura}`} aria-hidden="true" focusable="false">
    <defs>
      <clipPath id="chak-arco"><path d={ARCO} /></clipPath>
      <radialGradient id="chak-lua" cx=".26" cy=".14" r=".95"><stop stopColor="#e4edff" stopOpacity=".34" /><stop offset=".45" stopColor="#7fa0d8" stopOpacity=".08" /><stop offset="1" stopColor="#04060c" stopOpacity=".58" /></radialGradient>
      <linearGradient id="chak-some" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" stopOpacity="0" /><stop offset=".16" stopColor="#fff" /><stop offset=".86" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <linearGradient id="chak-pedra" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#1d273a" /><stop offset="1" stopColor="#0a0f19" /></linearGradient>
      <linearGradient id="chak-peitoril" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#36435b" /><stop offset=".18" stopColor="#202b3e" /><stop offset="1" stopColor="#0d131f" /></linearGradient>
      <mask id="chak-parede"><rect width={largura} height={altura} fill="url(#chak-some)" /></mask>
    </defs>
    <g mask="url(#chak-parede)">
      <rect width={largura} height={altura} fill="url(#chak-pedra)" />
      <path d="M0 49H390M0 100H390M0 152H390M0 203H390M0 254H390M0 305H390M0 356H390M0 407H390M356 49v51M372 100v52M350 152v51M376 203v51M360 254v51M374 305v51M352 356v51M300 407v30" stroke="#04070d" strokeOpacity=".55" fill="none" />
      <path d="M0 50.3H390M0 101.3H390M0 153.3H390M0 204.3H390M0 255.3H390M0 306.3H390M0 357.3H390M0 408.3H390M357.3 49v51M373.3 100v52M351.3 152v51M377.3 203v51M361.3 254v51M375.3 305v51M353.3 356v51" stroke="#fff" strokeOpacity=".04" fill="none" />
    </g>
    <path d={ARCO} fill="#05080f" stroke="#05080f" strokeWidth="22" />
    <path d={ARCO} fill="none" stroke="#29354c" strokeWidth="17" />
    <path d={ARCO} fill="none" stroke="#4a5a78" strokeWidth="1.2" transform="translate(-7 -6)" opacity=".7" />
    <path d={ARCO} fill="none" stroke="#111827" strokeWidth="6" />
    <g clipPath="url(#chak-arco)">
      {LOSANGOS.map(({ tom, d }) => <path key={tom} d={d} fill={tom} stroke="#05080f" strokeWidth="1.6" />)}
      <path d={BORDA} fill="none" stroke="#05080f" strokeWidth="15" />
      <path d={BORDA} fill="none" stroke="#254a7c" strokeWidth="10.5" strokeDasharray="19 3" />
      <path d={BORDA} fill="none" stroke="#7d6a3c" strokeWidth="10.5" strokeDasharray="19 47" strokeDashoffset="-22" />
      <circle cx={eixo} cy="126" r="47" fill="#05080f" /><circle cx={eixo} cy="126" r="41" fill="none" stroke="#8c7440" strokeWidth="9" strokeDasharray="13.6 2.5" /><circle cx={eixo} cy="126" r="35" fill="#1b2c4a" />
      <path d="M34 398C70 388 162 388 198 398C202 408 194 416 182 417C140 422 92 422 50 417C38 416 30 408 34 398Z" fill="#6f5c33" {...CHUMBO} />
      <Metade tons={['#849dc6', '#5b78a8', '#2c456e', '#b9c8e0']} /><Metade espelho tons={['#56719f', '#3a5481', '#21365a', '#7f96bb']} />
      <path d="M102 180H130V352L116 364L102 352Z" fill="#18294a" {...CHUMBO} /><path d="M105.5 182V350M126.5 182V350" stroke="#b8985a" strokeWidth="1.4" />
      <ellipse cx={eixo} cy="127" rx="24" ry="30" fill="#0a1222" {...CHUMBO} />
      <rect width="232" height="440" fill="url(#chak-lua)" />
    </g>
    <path d={ARCO} fill="none" stroke="url(#chak-latao)" strokeWidth="3" />
    <path d="M0 433H390V445H0Z" fill="url(#chak-peitoril)" mask="url(#chak-parede)" />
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
    {leitura && <Reflexos leitura={leitura} />}
    <ul>
      {DO_ALTO.map((chakra, i) => {
        const estado = leitura?.estados[chakra.id], foco = leitura?.foco === chakra.id;
        return <li key={chakra.id} style={{ '--y': `${alturas[chakra.id] / altura * 100}%`, '--i': DO_ALTO.length - 1 - i } as CSSProperties}>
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
