import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, HandHeart, PawPrint, Plus } from 'lucide-react';
import { Bichos } from '@/components/bestiario/Bichos';
import { FichaDoBicho } from '@/components/bestiario/FichaDoBicho';
import { FolhaDaAusencia } from '@/components/bestiario/FolhaDaAusencia';
import { FolhaDoBicho } from '@/components/bestiario/FolhaDoBicho';
import { Hoje } from '@/components/bestiario/Hoje';
import { areaHref } from '@/components/elemental/navigation';
import { AppLayout } from '@/components/layout';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { Abas } from '@/components/ui/Abas';
import { AREA_DO_BESTIARIO, bichosDe } from '@/lib/bestiario/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import './bestiario.css';

const ABAS = [{ id: 'hoje', rotulo: 'Rotina' }, { id: 'bichos', rotulo: 'Bichos' }] as const;

/** O módulo Bestiário (ADR-030): a rotina do dia, os bichos e a saúde de cada um. */
export function Bestiario() {
  const [params, setParams] = useSearchParams(), [novo, setNovo] = useState(false), [ausencia, setAusencia] = useState(false);
  const lacos = useAppStore(state => state.lacosItens), itens = useAppStore(state => state.bestiarioItens);
  useCalendarioLocal();
  const hoje = dailyDateKey(new Date()), pedido = params.get('dia'), dia = pedido && /^\d{4}-\d{2}-\d{2}$/.test(pedido) && pedido < hoje ? pedido : hoje;
  const bichos = bichosDe(lacos, itens), aberto = bichos.find(bicho => bicho.id === params.get('bicho')), aba = params.get('aba') === 'bichos' ? 'bichos' : 'hoje';
  const abrir = (id: string) => { setParams({ bicho: id }); window.scrollTo({ top: 0 }); };

  return <AppLayout>
    <div className="elemental-system liceu bestiario">
      <nav className="ds-trilha" aria-label="Navegação do Bestiário">{aberto ? <Link className="ds-elo" to="/bestiario?aba=bichos"><ArrowLeft size={16} aria-hidden="true" />Bestiário</Link>
        : <Link className="ds-elo" to={areaHref('agua', AREA_DO_BESTIARIO)}><ArrowLeft size={16} aria-hidden="true" />Família</Link>}</nav>
      {aberto ? <FichaDoBicho key={aberto.id} bicho={aberto} aoSair={() => setParams({ aba: 'bichos' }, { replace: true })} /> : <>
        <header className="ds-topo-guia">
          <h1>Bestiário</h1>
          <p>A rotina e os cuidados dos seus bichos.</p>
          {bichos.length > 0 && <div className="ds-topo-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setNovo(true)}><Plus size={16} aria-hidden="true" />Novo bicho</button>
            {bichos.some(bicho => !bicho.guardado) && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAusencia(true)}><HandHeart size={16} aria-hidden="true" />Deixar com alguém</button>}</div>}
        </header>
        {bichos.length > 0 ? <>
          <Abas abas={ABAS} ativa={aba} aoMudar={proxima => setParams(proxima === 'hoje' ? {} : { aba: proxima }, { replace: true })} rotulo="Seções do Bestiário" base="bestiario" />
          <div role="tabpanel" id="bestiario-painel" className="bestiario-painel" aria-labelledby={`bestiario-aba-${aba}`}>
            {aba === 'hoje' ? <Hoje bichos={bichos} dia={dia} hoje={hoje} aoAbrir={abrir} aoVoltar={() => setParams({}, { replace: true })} /> : <Bichos bichos={bichos} hoje={hoje} aoAbrir={abrir} />}
          </div>
        </> : <section className="ds-moldura"><div className="ds-convite">
          <span className="ds-convite-medalhao"><PawPrint aria-hidden="true" /></span>
          <h2>Quem mora com você?</h2>
          <p>Diga o nome do bicho e o que ele precisa todo dia. A rotina de todos fica numa lista só.</p>
          <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setNovo(true)}>Cadastrar bicho</button>
        </div></section>}
      </>}
    </div>
    {ausencia && <FolhaDaAusencia aoFechar={() => setAusencia(false)} />}
    {novo && <FolhaDoBicho bicho={null} aoFechar={() => setNovo(false)} aoCriar={abrir} />}
  </AppLayout>;
}

export default Bestiario;
