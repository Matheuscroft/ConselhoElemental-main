import type { CSSProperties } from 'react';
import { CHAKRAS, type ChakraId } from '@/lib/chakras/chakras';
import { ESTADOS, type LeituraDosChakras } from '@/lib/chakras/leitura';

/** Do alto para a raiz, como no corpo. */
const DO_ALTO = [...CHAKRAS].reverse();

/**
 * A figura, sem gênero, com os sete pontos. Cada linha é um botão só (ponto, nome e estado), para o toque e o teclado.
 * O estado vem escrito; a forma do ponto e a cor só o acompanham. Sem leitura, os pontos ficam neutros.
 */
export function Figura({ leitura, aoAbrir }: { leitura?: LeituraDosChakras; aoAbrir: (id: ChakraId) => void }) {
  return <div className="chak-figura">
    <svg className="chak-corpo" viewBox="0 0 150 364" aria-hidden="true" focusable="false">
      <circle cx="75" cy="72" r="32" />
      <path d="M64 102C65 117 62 128 54 135C36 142 28 154 26 176C23 208 19 236 12 268C8 284 18 300 34 306C20 312 4 324 6 338C8 352 40 358 75 358C110 358 142 352 144 338C146 324 130 312 116 306C132 300 142 284 138 268C131 236 127 208 124 176C122 154 114 142 96 135C88 128 85 117 86 102" />
      <path className="chak-corpo-fio" d="M39 176C37 214 36 240 30 268C34 290 52 298 66 296M111 176C113 214 114 240 120 268C116 290 98 298 84 296M34 306C56 320 94 320 116 306" />
      <path className="chak-eixo" d="M75 26V338" />
    </svg>
    <ul>
      {DO_ALTO.map(chakra => {
        const estado = leitura?.estados[chakra.id], foco = leitura?.foco === chakra.id;
        return <li key={chakra.id}>
          <button type="button" onClick={() => aoAbrir(chakra.id)} style={{ '--chak-cor': chakra.cor } as CSSProperties}>
            <span className="chak-ponto" data-estado={estado} data-foco={foco || undefined} aria-hidden="true" />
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
