import { useState } from 'react';
import { Link } from 'react-router-dom';
import { dataCurta } from '@/components/liceu/comum';
import { linhaDoTempo } from '@/lib/bestiario/memoria';
import type { Bicho } from '@/lib/bestiario/tipos';
import { useAppStore } from '@/stores/appStore';
import { FotoDoBicho } from './Fotos';

const DE_COMECO = 8;

/** A história do bicho, junto com as lembranças do Laços (ADR-030, fase 3). Fechada até a pessoa abrir: nada aparece de surpresa. */
export function LinhaDoTempo({ bicho, hoje }: { bicho: Bicho; hoje: string }) {
  const registros = useAppStore(state => state.bestiarioRegistros), momentos = useAppStore(state => state.lacosMomentos), [aberta, setAberta] = useState(false), [toda, setToda] = useState(false);
  const historia = linhaDoTempo(bicho, registros, momentos, hoje);
  if (!historia.length) return null;
  const vista = toda ? historia : historia.slice(0, DE_COMECO), anos = [...new Set(vista.map(item => item.dia.slice(0, 4)))];
  return <section className="ds-moldura" aria-labelledby="bicho-historia">
    <h2 id="bicho-historia" className="ds-titulo-ornado">Linha do tempo</h2>
    {!aberta && <p className="liceu-nota bestiario-quieto">Fotos, saúde e as lembranças do Laços, da mais nova à mais antiga.</p>}
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo={aberta ? 'fantasma' : 'secundario'} aria-expanded={aberta} onClick={() => setAberta(!aberta)}>{aberta ? 'Fechar' : 'Ver a história'}</button></div>
    {aberta && anos.map(ano => <section key={ano} className="bestiario-ano" aria-label={ano}><h3>{ano}</h3>
      <ol className="liceu-lista liceu-fios">{vista.filter(item => item.dia.startsWith(ano)).map(item => <li key={item.id} className="bestiario-linha">
        <div><strong>{item.momentoId ? <Link className="ds-elo" to={`/lacos/momento/${item.momentoId}`}>{item.titulo}</Link> : item.titulo}</strong><small>{[dataCurta(item.dia), item.detalhe].filter(Boolean).join(' · ')}</small></div>
        {item.foto && <div className="bestiario-miniatura"><FotoDoBicho foto={item.foto} alt={`${bicho.apelido}, ${dataCurta(item.dia)}`} /></div>}
      </li>)}</ol></section>)}
    {aberta && historia.length > DE_COMECO && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-elo" aria-expanded={toda} onClick={() => setToda(!toda)}>{toda ? 'Mostrar menos' : `Ver tudo (${historia.length})`}</button></div>}
  </section>;
}
