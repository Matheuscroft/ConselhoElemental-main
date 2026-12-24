import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AppLayout } from '@/components/layout';
import { Desejos } from '@/components/listas/Desejos';
import { ListaDeCompras } from '@/components/listas/ListaDeCompras';
import { ListaAberta, Outras } from '@/components/listas/Outras';
import { ParaVencer } from '@/components/listas/ParaVencer';
import { Abas } from '@/components/ui/Abas';
import { ID_DA_DOACAO, ID_DO_MERCADO, listaPorId } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import './listas.css';

type AbaDasListas = 'mercado' | 'desejos' | 'vencer' | 'outras';
const ABAS: ReadonlyArray<{ id: AbaDasListas; rotulo: string }> = [{ id: 'mercado', rotulo: 'Mercado' }, { id: 'desejos', rotulo: 'Desejos' }, { id: 'vencer', rotulo: 'Para vencer' }, { id: 'outras', rotulo: 'Outras' }];

/**
 * As Listas (ADR-028): o que lembrar. Mercado, desejos, o que está para vencer e as listas da pessoa. A página não é de nenhuma área, então volta ao
 * Santuário. A aba e a lista aberta ficam no endereço (`?aba=desejos`, `?lista=<id>`), para o encargo dos Ciclos abrir a certa.
 */
export function Listas() {
  const [params, setParams] = useSearchParams(), registros = useAppStore(state => state.listasItens);
  const pedida = params.get('lista'), aberta = pedida && pedida !== ID_DO_MERCADO ? listaPorId(registros, pedida) : undefined;
  const aba: AbaDasListas = pedida ? pedida === ID_DO_MERCADO ? 'mercado' : 'outras' : ABAS.find(item => item.id === params.get('aba'))?.id ?? 'mercado';
  const irPara = (nova: AbaDasListas) => setParams(nova === 'mercado' ? {} : { aba: nova }, { replace: true });

  return <AppLayout>
    <div className="elemental-system liceu listas">
      <nav className="ds-trilha" aria-label="Navegação das Listas"><Link className="ds-elo" to="/santuario"><ArrowLeft size={16} aria-hidden="true" />Santuário</Link></nav>
      <header className="ds-topo-guia"><h1>Listas</h1><p>O que comprar, querer e lembrar.</p></header>
      <Abas abas={ABAS} ativa={aba} aoMudar={irPara} rotulo="Seções das Listas" base="listas" />
      <div role="tabpanel" id="listas-painel" className="listas-painel" aria-labelledby={`listas-aba-${aba}`}>
        {aba === 'mercado' ? <ListaDeCompras lista={listaPorId(registros, ID_DO_MERCADO)!} />
          : aba === 'desejos' ? <Desejos />
          : aba === 'vencer' ? <ParaVencer />
            : aberta ? <ListaAberta lista={aberta} aoVoltar={() => irPara('outras')} aoAbrir={id => setParams({ lista: id })} /> : <Outras ver={pedida === ID_DA_DOACAO ? 'doar' : params.get('ver')} aoAbrir={id => setParams({ lista: id })} />}
      </div>
    </div>
  </AppLayout>;
}

export default Listas;
