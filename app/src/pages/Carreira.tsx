import { ArrowLeft } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Contatos } from '@/components/carreira/Contatos';
import { Curriculo } from '@/components/carreira/Curriculo';
import { Metas } from '@/components/carreira/Metas';
import { Portfolio } from '@/components/carreira/Portfolio';
import { Trajetoria } from '@/components/carreira/Trajetoria';
import { FichaDaVaga, Vagas } from '@/components/carreira/Vagas';
import { AppLayout } from '@/components/layout';
import { Abas } from '@/components/ui/Abas';
import { ABAS_DA_CARREIRA, rotaDaAba, vagasDe, type AbaDaCarreira } from '@/lib/carreira/regras';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import '@/components/carreira/carreira.css';

/**
 * Carreira (ADR-034): de onde a pessoa veio e aonde quer chegar. O trabalho de hoje e as horas moram no Ofício. A aba e a vaga aberta
 * ficam no endereço (`?aba=vagas&vaga=<id>`); o currículo e o portfólio, em `?ver=`. Nada aqui paga ponto novo.
 */
export function Carreira() {
  const [params, setParams] = useSearchParams(), registros = useAppStore(state => state.listasItens);
  const aba: AbaDaCarreira = ABAS_DA_CARREIRA.find(item => item.id === params.get('aba'))?.id ?? 'trajetoria';
  const vaga = aba === 'vagas' ? vagasDe(registros).find(item => item.id === params.get('vaga')) : undefined;
  const ver = params.get('ver'), papel = ver === 'curriculo' ? <Curriculo /> : ver === 'portfolio' ? <Portfolio /> : null;
  return <AppLayout>
    <div className="elemental-system liceu carreira">
      <nav className="ds-trilha" aria-label="Navegação da Carreira">{papel ? <Link className="ds-elo" to={rotaDaAba('trajetoria')}><ArrowLeft size={16} aria-hidden="true" />Trajetória</Link> : vaga ? <Link className="ds-elo" to={rotaDaAba('vagas')}><ArrowLeft size={16} aria-hidden="true" />Vagas</Link>
        : <><Link className="ds-elo" to="/santuario"><ArrowLeft size={16} aria-hidden="true" />Santuário</Link><Link className="ds-elo" to="/oficio">Ofício</Link></>}</nav>
      {papel ?? (vaga ? <FichaDaVaga key={vaga.id} vaga={vaga} aoSair={() => setParams({ aba: 'vagas' }, { replace: true })} /> : <>
        <header className="ds-topo-guia"><h1>Carreira</h1><p>De onde você veio e aonde quer chegar.</p></header>
        <Abas rotulo="Partes da Carreira" base="carreira" abas={ABAS_DA_CARREIRA} ativa={aba} aoMudar={nova => setParams(nova === 'trajetoria' ? {} : { aba: nova }, { replace: true })} />
        <div role="tabpanel" id="carreira-painel" aria-labelledby={`carreira-aba-${aba}`} className="carr-painel">
          {aba === 'trajetoria' ? <Trajetoria /> : aba === 'metas' ? <Metas /> : aba === 'vagas' ? <Vagas /> : <Contatos />}
        </div>
      </>)}
    </div>
  </AppLayout>;
}

export default Carreira;
