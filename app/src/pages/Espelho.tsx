import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Settings2 } from 'lucide-react';
import { areaHref } from '@/components/elemental/navigation';
import { FolhaDeAjustes, PrimeiraAbertura } from '@/components/espelho/Ajustes';
import { Manutencoes } from '@/components/espelho/Manutencoes';
import { GuardaRoupa } from '@/components/espelho/GuardaRoupa';
import { Progresso } from '@/components/espelho/Progresso';
import { Prateleira } from '@/components/espelho/Prateleira';
import { Rotinas } from '@/components/espelho/Rotinas';
import { AppLayout } from '@/components/layout';
import { Abas } from '@/components/ui/Abas';
import { AREA_CUIDADO } from '@/lib/espelho/tipos';
import { ajustesDoEspelho } from '@/stores/app/espelho';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import './espelho.css';

type AbaDoEspelho = 'manutencoes' | 'rotinas' | 'prateleira' | 'guarda-roupa' | 'fotos';
const ABAS: ReadonlyArray<{ id: AbaDoEspelho; rotulo: string }> = [{ id: 'manutencoes', rotulo: 'Cuidados' }, { id: 'rotinas', rotulo: 'Rotinas' }, { id: 'prateleira', rotulo: 'Prateleira' }, { id: 'guarda-roupa', rotulo: 'Roupas' }, { id: 'fotos', rotulo: 'Fotos' }];

/**
 * O Espelho (ADR-024): aparência e cuidado pessoal. Registra, não julga, não diagnostica e serve a qualquer pessoa: a primeira
 * abertura só pergunta o que ligar. Depois, Cuidados ("a cada N dias, da última vez", com o espelho vivo e quem cuida), Rotinas, Prateleira, Roupas e Fotos.
 */
export function Espelho() {
  const itens = useAppStore(state => state.espelhoItens);
  const [params] = useSearchParams(), pedida = params.get('aba');
  const [aba, setAba] = useState<AbaDoEspelho>(ABAS.some(item => item.id === pedida) ? pedida as AbaDoEspelho : 'manutencoes'), [ajustando, setAjustando] = useState(false);
  const ajustes = ajustesDoEspelho(itens), abas = ABAS.filter(item => item.id !== 'guarda-roupa' || ajustes?.interruptores.roupas), ativa = abas.some(item => item.id === aba) ? aba : 'manutencoes';

  return <AppLayout>
    <div className="elemental-system liceu espelho">
      <nav className="ds-trilha ev-trilha" aria-label="Navegação do Espelho"><Link className="ds-elo" to={areaHref('terra', AREA_CUIDADO)}><ArrowLeft size={16} aria-hidden="true" />Cuidado pessoal</Link>
        {ajustes && <button type="button" className="ds-elo" onClick={() => setAjustando(true)}><Settings2 size={16} aria-hidden="true" />Ajustes</button>}</nav>
      <header className="ds-topo-guia">
        <h1>Espelho</h1>
        <p>Seus cuidados com a aparência, no seu ritmo.</p>
      </header>
      {!ajustes ? <PrimeiraAbertura /> : <>
        <Abas abas={abas} ativa={ativa} aoMudar={setAba} rotulo="Seções do Espelho" base="espelho" />
        <div role="tabpanel" id="espelho-painel" className="ev-painel" aria-labelledby={`espelho-aba-${ativa}`}>
          {ativa === 'manutencoes' ? <Manutencoes ajustes={ajustes} /> : ativa === 'rotinas' ? <Rotinas ajustes={ajustes} /> : ativa === 'prateleira' ? <Prateleira ajustes={ajustes} /> : ativa === 'guarda-roupa' ? <GuardaRoupa /> : <Progresso ajustes={ajustes} />}
        </div>
        {ajustando && <FolhaDeAjustes ajustes={ajustes} aoFechar={() => setAjustando(false)} />}
      </>}
    </div>
  </AppLayout>;
}

export default Espelho;
