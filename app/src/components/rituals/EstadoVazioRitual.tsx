import { useId, type CSSProperties } from 'react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { LequeDeCartas } from '@/components/criacao/LequeDeCartas';
import type { Carta } from '@/components/criacao/CartasDeFeitico';
import { SUGESTOES_DE_RITUAL } from './RitualCreateSheet';
import type { ElementId } from '@/types';

export type SugestaoDeRitual = (typeof SUGESTOES_DE_RITUAL)[number];

const NOMES: Record<ElementId, string> = { fogo: 'Fogo', terra: 'Terra', agua: 'Água', ar: 'Ar' };
const CARTAS: Carta<SugestaoDeRitual>[] = SUGESTOES_DE_RITUAL.map(s => ({ chave: s.texto, texto: s.texto, areaId: s.areaId, elemento: s.elemento, valor: s }));

interface EstadoVazioRitualProps {
  tipo: 'pending' | 'completed';
  /** A search or an element filter is what emptied the list. */
  filtrado?: boolean;
  /** The element filter in force, when there is one. */
  elemento?: ElementId | null;
  aoLimpar?: () => void;
  /** Opens the new-ritual sheet; with a suggestion, already named and with its element. */
  aoCriar?: (sugestao?: SugestaoDeRitual) => void;
}

/** Nothing to show yet, said as an invitation and not as an error: a hand of spell cards, never an alarm. */
export function EstadoVazioRitual({ tipo, filtrado = false, elemento = null, aoLimpar, aoCriar }: EstadoVazioRitualProps) {
  const id = useId();
  const mesaLimpa = !filtrado && tipo === 'pending';
  const titulo = filtrado
    ? (elemento ? `Nenhum encargo de ${NOMES[elemento]}` : 'Nenhum encargo encontrado')
    : mesaLimpa ? 'A mesa está limpa' : 'Nada selado ainda hoje';
  const texto = filtrado
    ? 'Tente outro nome ou remova o filtro de elemento.'
    : mesaLimpa
      ? (aoCriar ? 'Escolha uma carta ou crie o seu encargo.' : 'Tudo em paz por aqui.')
      : 'Cada encargo que você concluir fica selado aqui, com a luz do seu elemento.';
  return <div className="rit-vazio ds-convite" role="group" aria-labelledby={id} data-tipo={tipo} data-filtrado={filtrado ? '' : undefined}>
    {filtrado && <span className="rit-vazio-apagado" aria-hidden="true">
      <SeloElemental element={elemento ?? 'terra'} size="vazio" diametro={48} decorativo desabilitado />
    </span>}
    {!filtrado && !mesaLimpa && <span className="rit-vazio-viradas" aria-hidden="true">
      {[0, 1, 2].map(i => <i key={i} style={{ '--i': i } as CSSProperties} />)}
    </span>}
    <h3 id={id}>{titulo}</h3>
    <p>{texto}</p>
    {mesaLimpa && aoCriar && <LequeDeCartas titulo="Sugestões de encargo" cartas={CARTAS} ativa={null} onEscolher={s => aoCriar(s)} />}
    {filtrado
      ? <button type="button" className="ds-elo" onClick={aoLimpar}>Limpar busca e filtros</button>
      : mesaLimpa && aoCriar
        ? <button type="button" className="ds-botao rit-vazio-acao" data-tipo="secundario" onClick={() => aoCriar()}><ArcaneIcon name="criar" size={18} />Criar um encargo</button>
        : null}
  </div>;
}
