import { ArrowLeft, Palette, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { areaHref } from '@/components/elemental/navigation';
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
      <nav aria-label="Navegação do Ateliê"><Link className="ds-elo" to={areaHref('fogo', 'area-arte')}><ArrowLeft size={16} aria-hidden="true" />Arte &amp; Expressão</Link></nav>
      <header className="ds-topo-guia">
        <h1>Ateliê</h1>
        <p>As suas artes, cada uma com a sua musa: prática, estudo, criação e ensaio.</p>
      </header>
      {artes.length > 0 && <div className="atelie-acao ds-topo-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setNova(true)}><Plus size={16} aria-hidden="true" />Nova arte</button></div>}
      <ParaRevisarNoAtelie artes={artes} />
      {artes.length ? <section className="ds-moldura" aria-labelledby="atelie-artes">
        <h2 id="atelie-artes" className="ds-titulo-ornado">Suas artes</h2>
        <ul className="liceu-lista">{artes.map(arte => <li key={arte.id}><CartaoDaArte arte={arte} itens={itens} registros={registros} /></li>)}</ul>
      </section> : <div className="ds-convite">
        <span className="ds-convite-medalhao" aria-hidden="true"><Palette size={22} /></span>
        <p>Nenhuma arte ainda. Violão, desenho, dança, escrita: cadastre a primeira.</p>
        <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setNova(true)}>Nova arte</button>
      </div>}
    </div>
    <JanelaDaArte aberta={nova} aoFechar={() => setNova(false)} aoSalvar={id => { setNova(false); navigate(`/atelie/${id}`); }} />
  </AppLayout>;
}

export default Atelie;
