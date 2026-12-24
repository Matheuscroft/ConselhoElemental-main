import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { Caminhos } from '@/components/altar/Caminhos';
import { Diario } from '@/components/altar/Diario';
import { FazerRitual } from '@/components/altar/FazerRitual';
import { FolhaDoRitual, type Rascunho } from '@/components/altar/FolhaDoRitual';
import { Hoje } from '@/components/altar/Hoje';
import { Rituais } from '@/components/altar/Rituais';
import { areaHref } from '@/components/elemental/navigation';
import { AppLayout } from '@/components/layout';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { Abas } from '@/components/ui/Abas';
import { AREA_DO_ALTAR, rituaisDe } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import './altar.css';

const ABAS = [{ id: 'hoje', rotulo: 'Hoje' }, { id: 'rituais', rotulo: 'Rituais' }, { id: 'diario', rotulo: 'Diário' }, { id: 'caminhos', rotulo: 'Caminhos' }] as const;
type Aba = typeof ABAS[number]['id'];

/** O módulo Altar (ADR-031), fases 1 e 2: práticas do dia, rituais, diário e caminhos. Os pontos são os de `lib/altar/pontos.ts`. */
export function Altar() {
  const [params, setParams] = useSearchParams(), itens = useAppStore(state => state.altarItens);
  const [rascunho, setRascunho] = useState<Rascunho | null>(null), [fazendo, setFazendo] = useState<string | null>(null);
  useCalendarioLocal();
  const hoje = dailyDateKey(new Date()), aba: Aba = ABAS.find(item => item.id === params.get('aba'))?.id ?? 'hoje', ritual = rituaisDe(itens).find(item => item.id === fazendo);
  const ir = (proxima: Aba) => setParams(proxima === 'hoje' ? {} : { aba: proxima }, { replace: true });

  return <AppLayout>
    <div className="elemental-system liceu modulo-altar">
      <nav className="ds-trilha" aria-label="Navegação do Altar"><Link className="ds-elo" to={areaHref('agua', AREA_DO_ALTAR)}><ArrowLeft size={16} aria-hidden="true" />Espiritualidade</Link></nav>
      <header className="ds-topo-guia">
        <h1>Altar</h1>
        <p>Rituais, orações e práticas do seu jeito.</p>
        <div className="ds-topo-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setRascunho({})}><Plus size={16} aria-hidden="true" />Novo ritual</button></div>
      </header>
      <Abas abas={ABAS} ativa={aba} aoMudar={ir} rotulo="Seções do Altar" base="altar" />
      <div role="tabpanel" id="altar-painel" className="altar-painel" aria-labelledby={`altar-aba-${aba}`}>
        {aba === 'hoje' ? <Hoje hoje={hoje} aoFazer={setFazendo} aoIr={ir} />
          : aba === 'rituais' ? <Rituais aoFazer={setFazendo} aoEditar={setRascunho} />
            : aba === 'diario' ? <Diario hoje={hoje} /> : <Caminhos />}
      </div>
    </div>
    {rascunho && <FolhaDoRitual rascunho={rascunho} aoFechar={() => setRascunho(null)} />}
    {ritual && <FazerRitual key={ritual.id} ritual={ritual} aoFechar={() => setFazendo(null)} />}
  </AppLayout>;
}

export default Altar;
