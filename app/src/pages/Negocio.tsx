import { ArrowLeft } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Metas } from '@/components/carreira/Metas';
import { AppLayout } from '@/components/layout';
import { Clientes } from '@/components/negocio/Clientes';
import { Servicos } from '@/components/negocio/Servicos';
import { FichaDoTrabalho, Trabalhos } from '@/components/negocio/Trabalhos';
import { Abas } from '@/components/ui/Abas';
import { ABAS_DO_NEGOCIO, dadosDoNegocio, rotaDoNegocio, trabalhosDoNegocio, type AbaDoNegocio } from '@/lib/negocio/regras';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import '@/components/carreira/carreira.css';
import '@/components/negocio/negocio.css';

/**
 * Negócio próprio (ADR-035): da proposta ao pagamento. As horas ficam no Ofício e o dinheiro, no Cofre. A aba e o trabalho aberto ficam
 * no endereço (`?aba=`, `?trabalho=`). Nada aqui paga ponto novo.
 */
export function Negocio() {
  const [params, setParams] = useSearchParams(), registros = useAppStore(state => state.listasItens);
  const aba: AbaDoNegocio = ABAS_DO_NEGOCIO.find(item => item.id === params.get('aba'))?.id ?? 'trabalhos', trabalho = trabalhosDoNegocio(registros).find(item => item.id === params.get('trabalho'));
  return <AppLayout>
    <div className="elemental-system liceu carreira negocio">
      <nav className="ds-trilha" aria-label="Navegação do Negócio próprio">{trabalho ? <Link className="ds-elo" to={rotaDoNegocio('trabalhos')}><ArrowLeft size={16} aria-hidden="true" />Trabalhos</Link>
        : <><Link className="ds-elo" to="/santuario"><ArrowLeft size={16} aria-hidden="true" />Santuário</Link><Link className="ds-elo" to="/oficio">Horas no Ofício</Link></>}</nav>
      {trabalho ? <FichaDoTrabalho key={trabalho.id} trabalho={trabalho} aoSair={() => setParams({}, { replace: true })} /> : <>
        <header className="ds-topo-guia"><h1>Negócio próprio</h1><p>{dadosDoNegocio(registros)?.nome ?? 'Da proposta ao pagamento.'}</p></header>
        <Abas rotulo="Partes do Negócio próprio" base="negocio" abas={ABAS_DO_NEGOCIO} ativa={aba} aoMudar={nova => setParams(nova === 'trabalhos' ? {} : { aba: nova }, { replace: true })} />
        <div role="tabpanel" id="negocio-painel" aria-labelledby={`negocio-aba-${aba}`} className="carr-painel">
          {aba === 'trabalhos' ? <Trabalhos /> : aba === 'clientes' ? <Clientes /> : aba === 'servicos' ? <Servicos /> : <Metas negocio />}
        </div>
      </>}
    </div>
  </AppLayout>;
}

export default Negocio;
