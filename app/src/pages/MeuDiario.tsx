import { ArrowLeft } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout';
import { FolhaDeEscrever, Paginas } from '@/components/meu-diario/Paginas';
import { Reunidos } from '@/components/meu-diario/Reunidos';
import { Abas } from '@/components/ui/Abas';
import { ROTA_DO_DIARIO } from '@/lib/meu-diario/regras';
import './liceu.css';
import '@/components/carreira/carreira.css';
import '@/components/meu-diario/meu-diario.css';

const ABAS = [{ id: 'paginas', rotulo: 'Páginas' }, { id: 'reunidos', rotulo: 'Reunidos' }] as const;

/** Meu diário (ADR-036): escrever livremente e reler o que ficou espalhado pelo app. A página aberta fica no endereço (`?pagina=<id>`), só o id. */
export function MeuDiario() {
  const [params, setParams] = useSearchParams(), pagina = params.get('pagina'), aba = params.get('aba') === 'reunidos' ? 'reunidos' as const : 'paginas' as const;
  return <AppLayout>
    <div className="elemental-system liceu carreira meu-diario">
      <nav className="ds-trilha" aria-label="Navegação do diário">{pagina ? <Link className="ds-elo" to={ROTA_DO_DIARIO}><ArrowLeft size={16} aria-hidden="true" />Páginas</Link>
        : <><Link className="ds-elo" to="/santuario"><ArrowLeft size={16} aria-hidden="true" />Santuário</Link><Link className="ds-elo" to="/mare">Maré</Link></>}</nav>
      {pagina ? <><h1 className="sr-only">Página do diário</h1><FolhaDeEscrever key={pagina} id={pagina} aoSair={() => setParams({}, { replace: true })} /></> : <>
        <header className="ds-topo-guia"><h1>Meu diário</h1><p>Para escrever e para reler.</p></header>
        <Abas rotulo="Partes do diário" base="meu-diario" abas={ABAS} ativa={aba} aoMudar={nova => setParams(nova === 'paginas' ? {} : { aba: nova }, { replace: true })} />
        <div role="tabpanel" id="meu-diario-painel" aria-labelledby={`meu-diario-aba-${aba}`} className="carr-painel">{aba === 'paginas' ? <Paginas /> : <Reunidos />}</div>
      </>}
    </div>
  </AppLayout>;
}

export default MeuDiario;
