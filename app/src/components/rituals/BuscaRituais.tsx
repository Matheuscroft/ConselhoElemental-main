import type { CSSProperties } from 'react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { Input } from '@/components/ui/input';
import { ELEMENTS } from '@/constants';
import type { ElementId } from '@/types';

interface BuscaRituaisProps {
  busca: string;
  aoBuscar: (texto: string) => void;
  filtro: ElementId | null;
  aoFiltrar: (elemento: ElementId | null) => void;
}

const ELEMENTOS = Object.values(ELEMENTS);

/**
 * Busca e filtro como uma só superfície de vidro (a única desta tela). Os quatro selos filtram direto;
 * ao escolher um, a cor do elemento "despeja" da etiqueta para o campo (só transform e opacity) e o
 * filtro ativo aparece dentro do campo, na ponta direita.
 */
export function BuscaRituais({ busca, aoBuscar, filtro, aoFiltrar }: BuscaRituaisProps) {
  const indice = filtro ? ELEMENTOS.findIndex((elemento) => elemento.id === filtro) + 1 : 0;
  const estilo = { '--pour-i': indice, '--pour-x': `${((indice + 0.5) / (ELEMENTOS.length + 1)) * 100}%` } as CSSProperties;
  return <div className="rit-busca" data-luz data-element={filtro ?? undefined} data-filtro={filtro ? '' : undefined} style={estilo}>
    <span className="rit-pour" aria-hidden="true" />
    {filtro && <span key={filtro} className="rit-pour-onda" aria-hidden="true" />}
    <div className="rit-campo">
      <label className="ds-campo" data-tipo="busca">
        <span className="sr-only">Buscar encargo</span>
        <ArcaneIcon name="buscar" size={18} />
        <Input
          aria-label="Buscar encargo"
          placeholder="Buscar encargo..."
          value={busca}
          onChange={(evento) => aoBuscar(evento.target.value)}
        />
      </label>
      {filtro && <button type="button" className="rit-filtro-ativo" onClick={() => aoFiltrar(null)} aria-label={`Remover filtro de ${ELEMENTS[filtro].name}`} title="Limpar filtro">
        <SeloElemental element={filtro} size="filtro" ativo decorativo sobreElevada />
      </button>}
    </div>
    <div className="rit-tags" role="group" aria-label="Filtrar encargos por elemento">
      <span className="rit-tags-pilula" aria-hidden="true" />
      <button type="button" className="rit-tag" aria-pressed={!filtro} onClick={() => aoFiltrar(null)}>Todos</button>
      {ELEMENTOS.map((elemento) => (
        <button
          key={elemento.id}
          type="button"
          className="rit-tag"
          data-element={elemento.id}
          aria-pressed={filtro === elemento.id}
          aria-label={`Filtrar por ${elemento.name}`}
          title={elemento.name}
          onClick={() => aoFiltrar(filtro === elemento.id ? null : elemento.id)}
        >
          <SeloElemental element={elemento.id} size="filtro" ativo={filtro === elemento.id} sobreElevada decorativo />
        </button>
      ))}
    </div>
  </div>;
}
