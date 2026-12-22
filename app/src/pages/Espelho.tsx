import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Settings2 } from 'lucide-react';
import { areaHref } from '@/components/elemental/navigation';
import { FolhaDeAjustes, PrimeiraAbertura } from '@/components/espelho/Ajustes';
import { Manutencoes } from '@/components/espelho/Manutencoes';
import { GuardaRoupa } from '@/components/espelho/GuardaRoupa';
import { Prateleira } from '@/components/espelho/Prateleira';
import { Profissionais } from '@/components/espelho/Profissionais';
import { Rotinas } from '@/components/espelho/Rotinas';
import { AppLayout } from '@/components/layout';
import { Abas } from '@/components/ui/Abas';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { diasDoCiclo, proximaManutencao, relogioDaManutencao } from '@/lib/espelho/relogio';
import { AREA_CUIDADO, type Manutencao } from '@/lib/espelho/tipos';
import { ajustesDoEspelho } from '@/stores/app/espelho';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import './espelho.css';

type AbaDoEspelho = 'manutencoes' | 'rotinas' | 'prateleira' | 'guarda-roupa' | 'profissionais';
const ABAS: ReadonlyArray<{ id: AbaDoEspelho; rotulo: string }> = [{ id: 'manutencoes', rotulo: 'Manutenções' }, { id: 'rotinas', rotulo: 'Rotinas' }, { id: 'prateleira', rotulo: 'Prateleira' }, { id: 'guarda-roupa', rotulo: 'Guarda-roupa' }, { id: 'profissionais', rotulo: 'Profissionais' }];

/**
 * O Espelho (ADR-024): aparência e cuidado pessoal. Registra, não julga, não diagnostica e serve a qualquer pessoa: a primeira
 * abertura só pergunta o que ligar. Depois, Manutenções ("a cada N dias, da última vez") e Rotinas (ciclos com passos).
 */
export function Espelho() {
  const itens = useAppStore(state => state.espelhoItens), habits = useAppStore(state => state.habits);
  const [params] = useSearchParams(), pedida = params.get('aba');
  const [aba, setAba] = useState<AbaDoEspelho>(ABAS.some(item => item.id === pedida) ? pedida as AbaDoEspelho : 'manutencoes'), [ajustando, setAjustando] = useState(false);
  const ajustes = ajustesDoEspelho(itens), hoje = dailyDateKey(new Date());
  const proxima = useMemo(() => proximaManutencao(itens.filter((item): item is Manutencao => item.kind === 'manutencao')
    .map(manutencao => ({ manutencao, relogio: relogioDaManutencao(manutencao, diasDoCiclo(habits, manutencao.id), hoje) }))), [itens, habits, hoje]);

  return <AppLayout>
    <div className="elemental-system liceu espelho">
      <nav className="ds-trilha" aria-label="Navegação do Espelho"><Link className="ds-elo" to={areaHref('terra', AREA_CUIDADO)}><ArrowLeft size={16} aria-hidden="true" />Cuidado pessoal</Link></nav>
      <header className="ds-topo-guia">
        <h1>Espelho</h1>
        <p>Seus cuidados com a aparência, no seu ritmo.</p>
        {ajustes && <div className="ds-topo-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAjustando(true)}><Settings2 size={16} aria-hidden="true" />Ajustes</button></div>}
      </header>
      {!ajustes ? <PrimeiraAbertura /> : <>
        {proxima && <section className="ds-moldura" aria-labelledby="espelho-proximo">
          <h2 id="espelho-proximo" className="ds-titulo-ornado">Próxima manutenção</h2>
          <p className="espelho-proximo"><strong>{proxima.manutencao.titulo}</strong><small>{proxima.relogio.texto}</small></p>
        </section>}
        <Abas abas={ABAS.filter(item => item.id !== 'guarda-roupa' || ajustes.interruptores.roupas)} ativa={aba} aoMudar={setAba} rotulo="Seções do Espelho" base="espelho" />
        <div role="tabpanel" id="espelho-painel" aria-labelledby={`espelho-aba-${aba}`}>
          {aba === 'manutencoes' ? <Manutencoes ajustes={ajustes} /> : aba === 'rotinas' ? <Rotinas ajustes={ajustes} /> : aba === 'prateleira' ? <Prateleira ajustes={ajustes} /> : aba === 'guarda-roupa' && ajustes.interruptores.roupas ? <GuardaRoupa /> : <Profissionais />}
        </div>
        {ajustando && <FolhaDeAjustes ajustes={ajustes} aoFechar={() => setAjustando(false)} />}
      </>}
    </div>
  </AppLayout>;
}

export default Espelho;
