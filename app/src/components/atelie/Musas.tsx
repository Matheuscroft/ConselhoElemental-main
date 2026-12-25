import { Music } from 'lucide-react';
import { MUSAS, musaDe, type Arte } from '@/lib/atelie/tipos';
import '@/pages/atelie.css';

/**
 * O camafeu de cada musa (ADR-022): o rosto dela num medalhão de latão. Os desenhos são nossos e saem de
 * `scripts/desenhos/desenhar-musas.mjs`. Arte sem musa fica com uma nota musical.
 */
export function MedalhaoDaMusa({ musa, tamanho = 'medio', apagada = false }: { musa: string | undefined; tamanho?: 'pequeno' | 'medio' | 'grande'; apagada?: boolean }) {
  return <span className="atelie-medalhao" data-tamanho={tamanho} data-apagada={apagada || undefined} aria-hidden="true">
    {musaDe(musa) ? <img src={`/atelie/musas/${musa}.svg`} alt="" width={200} height={200} decoding="async" draggable={false} /> : <Music />}</span>;
}

/** A musa de corpo inteiro, como figura de vaso grego. Arte sem musa não mostra nada. */
export function MusaInteira({ musa }: { musa: string | undefined }) {
  return musaDe(musa) ? <img className="atelie-musa-inteira" src={`/atelie/musas/${musa}-inteira.svg`} alt="" width={200} height={250} decoding="async" draggable={false} /> : null;
}

/**
 * As oito musas numa fila: acesas as das artes da pessoa, apagadas as outras. Tocar numa acesa abre a arte dela; numa apagada,
 * começa uma arte daquele grupo. Sem nenhuma arte, a fila é a própria porta de entrada.
 */
export function FrisoDasMusas({ artes, aoAbrir, aoComecar, aoMirar }: { artes: readonly Arte[]; aoAbrir: (arte: Arte) => void; aoComecar: (musa: string) => void; aoMirar?: (musa: string | null) => void }) {
  return <ul className="atelie-friso" aria-label="As musas do Ateliê">{MUSAS.map(musa => {
    const dela = artes.find(arte => arte.musa === musa.id);
    return <li key={musa.id}>
      <button type="button" className="atelie-friso-musa" data-acesa={dela ? true : undefined} onClick={() => dela ? aoAbrir(dela) : aoComecar(musa.id)}
        onPointerEnter={() => aoMirar?.(musa.id)} onPointerLeave={() => aoMirar?.(null)} onFocus={() => aoMirar?.(musa.id)} onBlur={() => aoMirar?.(null)}
        aria-label={dela ? `${musa.nome}: abrir ${dela.nome}` : `${musa.nome}, ${musa.de}: começar uma arte`}>
        <MedalhaoDaMusa musa={musa.id} tamanho="pequeno" apagada={!dela} />
        <span>{musa.nome}</span>
      </button>
    </li>;
  })}</ul>;
}

/** "Polímnia protege o canto." Vazio sem musa. */
export const fraseDaMusa = (id: string | undefined) => { const musa = musaDe(id); return musa ? `${musa.nome} protege ${musa.de}.` : ''; };
