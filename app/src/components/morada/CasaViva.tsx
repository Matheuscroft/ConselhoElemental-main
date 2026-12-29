import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import type { TipoDeComodo } from '@/lib/morada/casa';
import { Cena } from './Cena';
import './casa-viva.css';

export interface ComodoDaCasa { id: string; nome: string; tipo: TipoDeComodo; luz: number; legenda: string; emAndamento?: boolean }

/**
 * A casa viva: a casa em corte, com um cômodo para cada lista. A luz de cada um mostra o quanto está em dia e vai baixando com os
 * dias. Tocar num cômodo escolhe a lista dele; a janela do sótão abre um cômodo novo. Sem listas, a casa é a planta dos modelos.
 */
export function CasaViva({ comodos, escolhido, planta, aoEscolher, aoNovo }: { comodos: ComodoDaCasa[]; escolhido?: string; planta?: boolean; aoEscolher: (id: string) => void; aoNovo: () => void }) {
  const casa = useRef<HTMLDivElement>(null), [parada, setParada] = useState(false);
  // Fora da tela, a fumaça e a poeira param.
  useEffect(() => {
    if (!casa.current || !('IntersectionObserver' in window)) return;
    const olho = new IntersectionObserver((avisos) => setParada(!avisos[avisos.length - 1].isIntersecting));
    olho.observe(casa.current);
    return () => olho.disconnect();
  }, []);
  const acesa = !planta && comodos.some(comodo => comodo.luz >= 0.6);
  return <div ref={casa} className="mv-casa" data-parada={parada || undefined}>
    <div className="mv-telhado">
      <span className="mv-chamine" data-acesa={acesa || undefined} aria-hidden="true"><i /><i /><i /></span>
      <svg viewBox="0 0 320 96" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M160 4 320 92H0Z" fill="#26365a" /><path d="M135 18h50M110 32h100M84 46h152M59 60h202M33 74h254" stroke="#0d1630" strokeOpacity=".6" strokeWidth="1.500" />
        <path d="M160 4 320 92M160 4 0 92" stroke="rgb(214 176 98)" strokeWidth="2.500" vectorEffect="non-scaling-stroke" /><path d="M0 92h320v4H0Z" fill="#8a6a35" />
      </svg>
      <button type="button" className="mv-sotao" onClick={aoNovo}><span aria-hidden="true"><Plus size={20} /></span>Novo cômodo</button>
    </div>
    <ul className="mv-andares" aria-label={planta ? 'Cômodos para começar' : 'Cômodos da casa'}>
      {comodos.map(comodo => <li key={comodo.id}>
        <button type="button" className="mv-comodo" data-planta={planta || undefined} data-andamento={comodo.emAndamento || undefined} aria-pressed={planta ? undefined : comodo.id === escolhido}
          aria-label={planta ? `Montar a lista: ${comodo.nome}` : `${comodo.nome}. ${comodo.legenda}. Luz em ${Math.round(comodo.luz * 100)}%`} onClick={() => aoEscolher(comodo.id)}>
          <Cena tipo={comodo.tipo} luz={comodo.luz} />
          <span className="mv-placa"><strong>{comodo.nome}</strong><small>{comodo.legenda}</small></span>
        </button>
      </li>)}
    </ul>
    <div className="mv-terreno" aria-hidden="true" />
  </div>;
}
