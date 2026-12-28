import type { CSSProperties } from 'react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { ELEMENTS } from '@/constants';
import { ELEMENTOS_DO_MAGO, type Linhagem } from '@/lib/personagem/personagem';
import { LUZ_DA_LINHAGEM, TECIDOS } from '@/lib/personagem3d/opcoes';

const AMPULHETA = 'M6.500 3h11 M6.500 21h11 M8 3v3.200c0 2.600 4 3.700 4 5.800s-4 3.200-4 5.800V21 M16 3v3.200c0 2.600-4 3.700-4 5.800s4 3.200 4 5.800V21 M10 19.300c.500-1.500 1.200-2 2-2.300.800.300 1.500.800 2 2.300';
export const nomeDaLinhagem = (e: Linhagem) => (e === 'tempo' ? 'Tempo' : ELEMENTS[e].name);

/** O emblema da linhagem: o mesmo sigilo que o elemento tem no resto do app; o Tempo leva a ampulheta. */
export function Emblema({ linhagem, tamanho }: { linhagem: Linhagem; tamanho: number }) {
  if (linhagem !== 'tempo') return <ArcaneIcon name={linhagem} size={tamanho} semOrnamento />;
  return <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={AMPULHETA} /></svg>;
}

/**
 * Os cinco estandartes, pendurados na mesma vara de latão: cada um é o veludo do próprio traje, com o fio e o emblema
 * do elemento. O escolhido desce, balança uma vez e acende.
 */
export function Estandartes({ valor, onEscolher }: { valor: Linhagem; onEscolher: (e: Linhagem) => void }) {
  return (
    <div className="cp3-estandartes" role="radiogroup" aria-label="Elemento">
      {ELEMENTOS_DO_MAGO.map((e) => {
        const t = TECIDOS.calice[e];
        return (
          <label key={e} style={{ '--pano': t.capa, '--fio': t.fio, '--pedra': LUZ_DA_LINHAGEM[e] } as CSSProperties}>
            <input type="radio" name="elemento" checked={valor === e} onChange={() => onEscolher(e)} aria-label={nomeDaLinhagem(e)} />
            <span className="cp3-pano" aria-hidden="true">
              <svg viewBox="0 0 64 132" preserveAspectRatio="none"><path d="M2 0H62V110L32 130 2 110Z" /><path d="M6.500 0V107L32 124 57.500 107V0" /></svg>
              <Emblema linhagem={e} tamanho={30} />
              <b>{nomeDaLinhagem(e)}</b>
            </span>
          </label>
        );
      })}
    </div>
  );
}
