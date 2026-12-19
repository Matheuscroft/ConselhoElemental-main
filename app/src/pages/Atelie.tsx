import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout';
import { CartaoDaArte } from '@/components/atelie/CartaoDaArte';
import { JanelaDaArte } from '@/components/atelie/JanelaDaArte';
import { ParaRevisarNoAtelie } from '@/components/atelie/PlanoDeEnsino';
import { artesDe } from '@/lib/atelie/tipos';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import './atelie.css';

/** As artes (ADR-022): cada uma com a sua musa, as horas da semana e as obras em andamento. */
export function Atelie() {
  const itens = useAppStore(state => state.atelieItens), registros = useAppStore(state => state.atelieRegistros);
  const [nova, setNova] = useState(false);
  const navigate = useNavigate();
  const artes = artesDe(itens);
  return <AppLayout>
    <div className="elemental-system liceu atelie">
      <header className="liceu-topo">
        <h1>Ateliê</h1>
        <p>As suas artes, cada uma com a sua musa: prática, estudo, criação e ensaio.</p>
      </header>
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setNova(true)}>Nova arte</button>
      <ParaRevisarNoAtelie artes={artes} />
      <div className="ds-secao"><h2>Suas artes</h2></div>
      {artes.length ? <ul className="liceu-lista">{artes.map(arte => <li key={arte.id}><CartaoDaArte arte={arte} itens={itens} registros={registros} /></li>)}</ul>
        : <p className="liceu-nota">Nenhuma arte ainda. Violão, desenho, dança, escrita: cadastre a primeira.</p>}
    </div>
    <JanelaDaArte aberta={nova} aoFechar={() => setNova(false)} aoSalvar={id => { setNova(false); navigate(`/atelie/${id}`); }} />
  </AppLayout>;
}

export default Atelie;
