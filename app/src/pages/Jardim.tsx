import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, HandHeart } from 'lucide-react';
import { areaHref } from '@/components/elemental/navigation';
import { FolhaDaAusencia } from '@/components/bestiario/FolhaDaAusencia';
import { AppLayout } from '@/components/layout';
import { EstufaViva } from '@/components/jardim/EstufaViva';
import { FolhaDaPlanta } from '@/components/jardim/FolhaDaPlanta';
import { Hoje } from '@/components/jardim/Hoje';
import { Horta } from '@/components/jardim/Horta';
import { Plantas } from '@/components/jardim/Plantas';
import { Abas } from '@/components/ui/Abas';
import { AREA_DO_JARDIM, pedeCuidado, plantasDe } from '@/lib/jardim/tipos';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import './jardim.css';

type AbaDoJardim = 'hoje' | 'plantas' | 'horta';
const ABAS: ReadonlyArray<{ id: AbaDoJardim; rotulo: string }> = [{ id: 'hoje', rotulo: 'Hoje' }, { id: 'plantas', rotulo: 'Plantas' }, { id: 'horta', rotulo: 'Horta' }];

/** Antes da primeira planta, um broto espera no vaso. */
const COMECO = [{ id: 'comeco', tipo: 'outra', sede: false, molhada: true, vazio: false, broto: true }] as const;

/** O Jardim (ADR-029): quem precisa de água hoje, os outros cuidados e as plantas por lugar. A aba fica no endereço. */
export function Jardim() {
  const [params, setParams] = useSearchParams(), aba: AbaDoJardim = ABAS.find(item => item.id === params.get('aba'))?.id ?? 'hoje';
  const temPlanta = useAppStore(state => plantasDe(state.jardimItens).length > 0), viva = useAppStore(state => plantasDe(state.jardimItens).some(pedeCuidado)), [nova, setNova] = useState(false), [ausencia, setAusencia] = useState(false);

  return <AppLayout>
    <div className="elemental-system liceu jardim">
      <nav className="ds-trilha" aria-label="Navegação do Jardim"><Link className="ds-elo" to={areaHref('terra', AREA_DO_JARDIM)}><ArrowLeft size={16} aria-hidden="true" />Casa &amp; Ambiente</Link></nav>
      <header className="ds-topo-guia">
        <h1>Jardim</h1>
        <p>Quem precisa de água e cuidado hoje.</p>
      </header>
      {temPlanta || aba === 'horta' ? <>
        <Abas abas={ABAS} ativa={aba} aoMudar={proxima => setParams(proxima === 'hoje' ? {} : { aba: proxima }, { replace: true })} rotulo="Seções do Jardim" base="jardim" />
        <div role="tabpanel" id="jardim-painel" className="jardim-painel" aria-labelledby={`jardim-aba-${aba}`}>{aba === 'hoje' ? <Hoje aoCriar={() => setNova(true)} /> : aba === 'plantas' ? <Plantas aoCriar={() => setNova(true)} /> : <Horta />}
          {viva && aba === 'hoje' && <button type="button" className="jardim-ausencia" onClick={() => setAusencia(true)}><HandHeart size={22} aria-hidden="true" /><span><strong>Vai viajar?</strong><small>Deixe as plantas com alguém, com a lista pronta</small></span></button>}</div>
      </> : <section className="est-comeco">
        <EstufaViva vasos={COMECO} escolhido={0} aoEscolher={() => {}} aoTocar={() => setNova(true)} />
        <div className="est-agora">
          <h2>Seu jardim começa com uma planta</h2>
          <p>Diga o nome e de quantos em quantos dias ela pede água. No dia certo, ela avisa aqui.</p>
          <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setNova(true)}>Cadastrar planta</button>
          <button type="button" className="ds-elo" onClick={() => setParams({ aba: 'horta' }, { replace: true })}>Quero começar por uma horta</button>
        </div>
      </section>}
    </div>
    {ausencia && <FolhaDaAusencia soPlantas aoFechar={() => setAusencia(false)} />}
    {nova && <FolhaDaPlanta planta={null} aoFechar={() => setNova(false)} />}
  </AppLayout>;
}

export default Jardim;
