import { Drama, Feather, Hammer, Laugh, MicVocal, Music, ScrollText, Footprints, type LucideIcon } from 'lucide-react';
import { MUSAS, musaDe, type Arte } from '@/lib/atelie/tipos';
import '@/pages/atelie.css';

/**
 * O emblema de cada musa (ADR-022, fase 5). É um medalhão de latão com um símbolo: a ilustração própria de cada musa ainda
 * vai passar por Fábio, e quando vier entra aqui sem mudar quem usa.
 */
const EMBLEMAS: Record<string, LucideIcon> = {
  euterpe: Music, polimnia: MicVocal, terpsicore: Footprints, melpomene: Drama, talia: Laugh, caliope: ScrollText, erato: Feather, 'atena-ergane': Hammer,
};

export function MedalhaoDaMusa({ musa, tamanho = 'medio', apagada = false }: { musa: string | undefined; tamanho?: 'pequeno' | 'medio' | 'grande'; apagada?: boolean }) {
  const Emblema = (musa && EMBLEMAS[musa]) || Music;
  return <span className="atelie-medalhao" data-tamanho={tamanho} data-apagada={apagada || undefined} aria-hidden="true"><Emblema /></span>;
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
