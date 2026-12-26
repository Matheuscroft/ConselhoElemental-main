import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ElementIcon } from '@/components/elemental/ArcaneIcon';
import { GlifoArea } from '@/components/elemental/GlifoArea';
import { FundoGrimorio } from '@/components/entry/FundoGrimorio';
import { useLuzDoToque, useParalaxe } from '@/components/sanctuary/useCenaViva';
import { ACENTO, AURA } from '@/lib/design/palette';
import { areasDoElemento, ORDEM_DO_FOCO, type ElementoDoFoco } from '@/lib/sanctuary/foco-inicial';
import './foco-inicial.css';

const NOME: Record<ElementoDoFoco, string> = { terra: 'Terra', fogo: 'Fogo', agua: 'Água', ar: 'Ar' };
const PAPEL: Record<ElementoDoFoco, string> = { terra: 'Sua base', fogo: 'Sua iniciativa', agua: 'Suas conexões', ar: 'Seu conhecimento' };

const pedeMenosMovimento = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The fourth and last step of the opening: what the person will look after. Four glass spheres, one per element;
 * touching one shows its areas. Nothing is chosen here (Matheus, 01/12/2026): every area belongs to everyone, so
 * this only presents them; what is the person's own is what they create later.
 */
export function FocoInicial({ despertou = false, aoConcluir, aoVoltar }: {
  despertou?: boolean;
  aoConcluir: () => void;
  aoVoltar: () => void;
}) {
  const [ativo, setAtivo] = useState<ElementoDoFoco>('terra');
  const raizRef = useRef<HTMLElement>(null);
  const abasRef = useRef<Array<HTMLButtonElement | null>>([]);
  useParalaxe(raizRef, !pedeMenosMovimento());
  useLuzDoToque(raizRef);

  const areas = areasDoElemento(ativo);

  const aoTeclar = (evento: KeyboardEvent<HTMLButtonElement>, indice: number) => {
    const salto = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[evento.key];
    if (!salto) return;
    evento.preventDefault();
    const alvo = (indice + salto + ORDEM_DO_FOCO.length) % ORDEM_DO_FOCO.length;
    setAtivo(ORDEM_DO_FOCO[alvo]);
    abasRef.current[alvo]?.focus();
  };

  const estilo = { '--pesq-cor': AURA[ativo], '--foco-acento': ACENTO[ativo] } as CSSProperties;

  return (
    <section ref={raizRef} className="pesquisa foco" aria-label="O que você quer cuidar" data-passo={3} data-signo="nao" style={estilo}>
      <FundoGrimorio opacidade={0.5} />
      <div className="pesquisa-palco foco-palco">
        <header className="pesquisa-topo">
          <p className="pesquisa-eyebrow">{despertou ? 'Os quatro responderam' : 'Antes de começar'}</p>
          <div className="pesquisa-progresso" aria-hidden="true">
            {[0, 1, 2, 3].map((indice) => (
              <span key={indice} className="pesquisa-pip" data-estado={indice === 3 ? 'atual' : 'feito'} style={{ '--pip': indice } as CSSProperties}><i /></span>
            ))}
          </div>
          <p className="pesquisa-contagem" role="status" aria-live="polite">Pergunta 4 de 4</p>
        </header>

        <div className="foco-titulo">
          <h1 className="pesquisa-pergunta">O que você vai cuidar</h1>
          <p className="pesquisa-ajuda">Cada elemento reúne áreas da sua vida, e todas já são suas. Toque num elemento para conhecê-las.</p>
        </div>

        <div className="foco-orbes" role="tablist" aria-label="Elementos">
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
              data-ativo={ativo === id}
              style={{ '--aba-cor': AURA[id], '--aba-i': indice } as CSSProperties}
              onClick={() => setAtivo(id)}
              onKeyDown={(evento) => aoTeclar(evento, indice)}
            >
              <span className="foco-esfera">
                <ElementIcon element={id} size={28} />
              </span>
              <strong>{NOME[id]}</strong>
            </button>
          ))}
        </div>

        <div className="pesquisa-vidro">
          <span className="pesquisa-luz" aria-hidden="true" />
          <div id="foco-painel" role="tabpanel" aria-labelledby={`foco-aba-${ativo}`} className="pesquisa-painel ds-glass-float foco-painel" data-luz="">
            <div className="foco-cabeca">
              <strong>{PAPEL[ativo]}</strong>
              <small>{areas.length} áreas</small>
            </div>
            <ul className="foco-areas" key={ativo} aria-label={`Áreas de ${NOME[ativo]}`}>
              {areas.map((area, indice) => (
                <li key={area.id} className="foco-area" data-apresenta="" style={{ '--i': indice } as CSSProperties}>
                  <GlifoArea areaId={area.id} style={{ marginInlineEnd: 8 }} />
                  <span>{area.nome}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pesquisa-acoes">
          <button type="button" className="ds-botao pesquisa-primaria" data-tipo="primario" onClick={aoConcluir}>
            <span>Continuar</span>
            <ArrowRight size={20} aria-hidden="true" />
          </button>
          <div className="pesquisa-extra">
            <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoVoltar}><ArrowLeft size={16} aria-hidden="true" />Voltar</button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default FocoInicial;
