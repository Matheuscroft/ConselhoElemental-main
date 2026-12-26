import { useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { areaHref } from '@/components/elemental/navigation';
import { AppLayout } from '@/components/layout';
import { BencaoDaCasa } from '@/components/altar/BencaoDaCasa';
import { Bens } from '@/components/morada/Bens';
import { Faxina } from '@/components/morada/Faxina';
import { Reformas } from '@/components/morada/Reformas';
import { Abas } from '@/components/ui/Abas';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { COMODOS } from '@/lib/morada/casa';
import { contextoDeUso, diasDoCiclo, proximoCuidado, relogioDoCuidado } from '@/lib/morada/cuidados';
import { usePedaladas } from '@/components/morada/usePedaladas';
import { AREA_CASA, ehVeiculo, type Bem, type Cuidado } from '@/lib/morada/tipos';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import './morada.css';

type AbaDaMorada = 'faxina' | 'bens' | 'garagem' | 'reformas';
const ABAS: ReadonlyArray<{ id: AbaDaMorada; rotulo: string }> = [{ id: 'faxina', rotulo: 'Faxina' }, { id: 'bens', rotulo: 'Bens' }, { id: 'garagem', rotulo: 'Garagem' }, { id: 'reformas', rotulo: 'Reformas' }];

/**
 * A Morada (ADR-026): a casa e o que a pessoa tem. Faxina por padrão (listas de limpeza com cronômetro), Bens, com os cuidados
 * "a cada N dias, da última vez" e o histórico, a Garagem, com os veículos, as leituras de km e o prazo por uso, e as Reformas.
 */
export function Morada() {
  const [params, setParams] = useSearchParams(), { key } = useLocation();
  const listaPedida = params.get('lista') ?? undefined;
  // `?comodo=quarto` vem do feng shui: mostra o cômodo, sem começar a faxina.
  const comodoPedido = COMODOS.find(item => item.id === params.get('comodo'))?.id;
  // `?aba=bens` vem dos Documentos.
  const [aba, setAba] = useState<AbaDaMorada>(() => ABAS.find(item => item.id === params.get('aba'))?.id ?? 'faxina');
  // Vindo da barra de foco: volta para a faxina em andamento, mesmo se a pessoa já estava aqui, em outra aba.
  const aAbrir = params.has('andamento') ? key : undefined, [vista, setVista] = useState(aAbrir);
  if (aAbrir !== vista) { setVista(aAbrir); if (aAbrir) setAba('faxina'); }
  const aoFechar = () => { if (!params.has('andamento')) return; const resto = new URLSearchParams(params); resto.delete('andamento'); setParams(resto, { replace: true, preventScrollReset: true }); };
  const itens = useAppStore(state => state.moradaItens), habits = useAppStore(state => state.habits), registros = useAppStore(state => state.moradaRegistros), pedaladas = usePedaladas(true);
  const hoje = dailyDateKey(new Date());
  const proximo = useMemo(() => {
    const bens = new Map(itens.filter((item): item is Bem => item.kind === 'bem').map(bem => [bem.id, bem]));
    return proximoCuidado(itens.filter((item): item is Cuidado => item.kind === 'cuidado' && bens.has(item.paiId))
      .map(cuidado => ({ cuidado, bem: bens.get(cuidado.paiId)!, relogio: relogioDoCuidado(cuidado, diasDoCiclo(habits, cuidado.id), hoje, contextoDeUso(bens.get(cuidado.paiId)!, itens, registros, pedaladas)) })));
  }, [itens, habits, registros, pedaladas, hoje]);

  // Na Faxina, a casa vem primeiro e o cuidado fica no fim; nas outras abas, ele abre a tela.
  const cuidado = proximo && <button type="button" className="morada-proximo" onClick={() => setAba(ehVeiculo(proximo.bem.tipo) ? 'garagem' : 'bens')}>
    <span><small>Próximo cuidado</small><strong>{proximo.cuidado.titulo}, {proximo.bem.nome}</strong><small>{proximo.relogio.texto}</small></span><ChevronRight size={20} aria-hidden="true" />
  </button>;

  return <AppLayout>
    <div className="elemental-system liceu morada">
      <nav className="ds-trilha" aria-label="Navegação da Morada"><Link className="ds-elo" to={areaHref('terra', AREA_CASA)}><ArrowLeft size={16} aria-hidden="true" />Casa &amp; Ambiente</Link></nav>
      <header className="ds-topo-guia">
        <h1>Morada</h1>
        <p>A casa e o que você tem: faxina, bens, garagem e reformas.</p>
      </header>
      {(aba === 'bens' || aba === 'garagem') && cuidado}
      <Abas abas={ABAS} ativa={aba} aoMudar={setAba} rotulo="Seções da Morada" base="morada" />
      <div role="tabpanel" id="morada-painel" className="morada-painel" aria-labelledby={`morada-aba-${aba}`}>
        {aba === 'faxina' ? <><Faxina aberta={listaPedida} comodoPedido={comodoPedido} aAbrir={aAbrir} aoFechar={aoFechar} />{cuidado}<BencaoDaCasa /></> : aba === 'reformas' ? <Reformas /> : <Bens garagem={aba === 'garagem'} />}
      </div>
    </div>
  </AppLayout>;
}

export default Morada;
