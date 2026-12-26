import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { ElementIcon } from '@/components/elemental/ArcaneIcon';
import { GlifoArea } from '@/components/elemental/GlifoArea';
import { ACENTO, AURA } from '@/lib/design/palette';
import { areasDoElemento, ORDEM_DO_FOCO, type ElementoDoFoco } from '@/lib/sanctuary/foco-inicial';

const NOME: Record<ElementoDoFoco, string> = { terra: 'Terra', fogo: 'Fogo', agua: 'Água', ar: 'Ar' };
const PAPEL: Record<ElementoDoFoco, string> = { terra: 'Sua base', fogo: 'Sua iniciativa', agua: 'Suas conexões', ar: 'Seu conhecimento' };

/**
 * The last question of the opening: what the person will look after. Touching an element lights its quarter of the Seal
 * and names its areas. Nothing is chosen here (Matheus, 01/12/2026): every area belongs to everyone, so this only
 * presents them; what is the person's own is what they create later.
 */
export function FocoInicial({ aoDestacar }: { readonly aoDestacar?: (elemento: ElementoDoFoco | null) => void }) {
  const [ativo, setAtivo] = useState<ElementoDoFoco>('terra');
  const abasRef = useRef<Array<HTMLButtonElement | null>>([]);
  const areas = areasDoElemento(ativo);

  useEffect(() => { aoDestacar?.(ativo); }, [aoDestacar, ativo]);
  useEffect(() => () => aoDestacar?.(null), [aoDestacar]);

  const aoTeclar = (evento: KeyboardEvent<HTMLButtonElement>, indice: number) => {
    const salto = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[evento.key];
    if (!salto) return;
    evento.preventDefault();
    const alvo = (indice + salto + ORDEM_DO_FOCO.length) % ORDEM_DO_FOCO.length;
    setAtivo(ORDEM_DO_FOCO[alvo]);
    abasRef.current[alvo]?.focus();
  };

  return (
    <div className="foco" style={{ '--foco-luz': AURA[ativo], '--foco-acento': ACENTO[ativo] } as CSSProperties}>
      <p className="perguntas-ajuda">Cada elemento reúne áreas da sua vida, e todas já são suas.</p>
      <div className="foco-abas" role="tablist" aria-label="Elementos">
        {ORDEM_DO_FOCO.map((id, indice) => (
          <button
            key={id}
            ref={(no) => { abasRef.current[indice] = no; }}
            id={`foco-aba-${id}`}
            type="button"
            role="tab"
            aria-selected={ativo === id}
            aria-controls="foco-painel"
            tabIndex={ativo === id ? 0 : -1}
            className="foco-aba"
            style={{ '--aba-luz': AURA[id] } as CSSProperties}
            onClick={() => setAtivo(id)}
            onKeyDown={(evento) => aoTeclar(evento, indice)}
          >
            <ElementIcon element={id} size={34} />
            <span>{NOME[id]}</span>
          </button>
        ))}
      </div>
      <div id="foco-painel" role="tabpanel" aria-labelledby={`foco-aba-${ativo}`} className="foco-painel" key={ativo}>
        <p className="foco-papel">{PAPEL[ativo]}</p>
        <ul aria-label={`Áreas de ${NOME[ativo]}`}>
          {areas.map((area) => <li key={area.id}><GlifoArea areaId={area.id} /><span>{area.nome}</span></li>)}
        </ul>
      </div>
    </div>
  );
}

export default FocoInicial;
