import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/components/layout';
import { Janelas } from '@/components/lacos/Janelas';
import { ItemDeMomento } from '@/components/lacos/Momentos';
import { Escolha } from '@/components/lacos/Pecas';
import { useLacos } from '@/components/lacos/comum';
import { anoEmLembrancas, anosComLembrancas } from '@/lib/lacos/regras';
import { TIPOS_DE_MOMENTO } from '@/lib/lacos/tipos';
import { degrauDe, valorDoDia } from '@/lib/mare/registros';
import { useAppStore } from '@/stores/appStore';
import './lacos.css';

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

/** O que foi vivido no ano, mês a mês. Sem ranking de ninguém; o humor é do dia, nunca de uma pessoa. */
function Ano() {
  const lacos = useLacos(), mares = useAppStore(state => state.mares);
  const anos = anosComLembrancas(lacos.momentos, lacos.hoje);
  const [ano, setAno] = useState(anos[0]);
  const { total, porTipo, meses } = anoEmLembrancas(lacos.momentos, ano);
  return <>
    <header className="ds-topo-guia"><h1>O ano em lembranças</h1><p>{total === 0 ? 'Sem lembranças neste ano ainda.' : `${total} ${total === 1 ? 'momento' : 'momentos'} em ${ano}.`}</p></header>
    {anos.length > 1 && <Escolha legenda="Ano" semLegenda marcadas={[ano]} opcoes={anos.map(a => ({ id: a, nome: a }))} aoAlternar={setAno} />}
    {porTipo.length > 0 && <ul className="lacos-fichas" aria-label="Por tipo">{porTipo.map(([tipo, n]) => <li key={tipo} className="lacos-ficha">{TIPOS_DE_MOMENTO[tipo]}: {n}</li>)}</ul>}
    {meses.map(({ mes, dias }) => <section key={mes} className="ds-moldura lacos-secao">
      <h2 className="ds-titulo-ornado">{MESES[mes - 1]}</h2>
      {dias.map(({ dia, momentos }) => {
        const humor = valorDoDia(mares ?? [], dia);
        return <div key={dia}>
          <ul className="lacos-lista">{momentos.map(m => <ItemDeMomento key={m.id} momento={m} />)}</ul>
          {humor !== null && <p className="lacos-nota">Na Maré desse dia: {degrauDe(humor).nome.toLowerCase()}.</p>}
        </div>;
      })}
    </section>)}
  </>;
}

export function LacosAno() {
  return <AppLayout>
    <Janelas>
      <div className="elemental-system lacos">
        <nav aria-label="Navegação do Laços"><Link className="ds-elo" to="/lacos?aba=roles"><ArrowLeft size={16} aria-hidden="true" />Laços</Link></nav>
        <Ano />
      </div>
    </Janelas>
  </AppLayout>;
}

export default LacosAno;
