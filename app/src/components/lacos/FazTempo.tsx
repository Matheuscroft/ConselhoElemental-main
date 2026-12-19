import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { convite, destaqueDoDia, type Saudade } from '@/lib/lacos/regras';
import { useAppStore } from '@/stores/appStore';
import { guardarDestaque, lerDestaque, useAbrirJanela, useLacos } from './comum';
import { Ponto, Simbolo } from './Pecas';

const rotaDe = ({ alvo }: Saudade) => alvo.tipo === 'pessoa' ? `/lacos/pessoa/${alvo.pessoa.id}` : `/lacos/grupo/${alvo.grupo.id}`;

function Acoes({ saudade, aoAgir }: { saudade: Saudade; aoAgir: (recado: string) => void }) {
  const abrir = useAbrirJanela(), { alvo } = saudade;
  const id = alvo.tipo === 'pessoa' ? alvo.pessoa.id : alvo.grupo.id;
  return <div className="lacos-duas">
    <button type="button" className="ds-botao lacos-toda" data-tipo="secundario" onClick={() => abrir(alvo.tipo === 'pessoa' ? { tipo: 'role', pessoas: [id] } : { tipo: 'role', grupoId: id })}>Combinar um rolê</button>
    <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoAgir(useAppStore.getState().jaNosFalamosNoLacos(alvo)
      ? 'Anotado. A mensagem não conta como encontro, então o convite volta em 7 dias.' : 'Anotado: vocês se falaram hoje.')}>Já nos falamos</button>
    <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { useAppStore.getState().hojeNaoNoLacos(alvo); aoAgir('Tudo bem. Volta daqui a 7 dias.'); }}>Hoje não</button>
    <button type="button" className="ds-elo lacos-toda" onClick={() => abrir({ tipo: 'ritmo', id })}>Mudar o ritmo</button>
  </div>;
}

export function FazTempo() {
  const lacos = useLacos(), abrir = useAbrirJanela();
  const [guardado] = useState(lerDestaque), [recado, setRecado] = useState('');
  const { item, chave, outros } = destaqueDoDia(lacos, lacos.hoje, guardado);

  useEffect(() => {
    if (chave && lerDestaque()?.dia !== lacos.hoje) guardarDestaque(lacos.hoje, chave);
  }, [chave, lacos.hoje]);

  return <section className="ds-moldura lacos-secao">
    <h2 className="ds-titulo-ornado">Faz tempo</h2><div className="lacos-acao">{outros.length > 0 && <button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'outros' })}>Ver mais</button>}</div>
    {item ? <>
      <Link className="lacos-item" to={rotaDe(item)}>
        {item.alvo.tipo === 'pessoa' ? <Ponto pessoa={item.alvo.pessoa} /> : <Simbolo grupo={item.alvo.grupo} />}
        <span><strong>{convite(item)}</strong></span>
      </Link>
      <Acoes saudade={item} aoAgir={setRecado} />
    </> : <p className="lacos-nota">{lacos.itens.length ? 'Por hoje é isso. Ninguém em destaque.' : 'Quando houver pessoas e momentos guardados, um convite gentil aparece aqui.'}</p>}
    <p className="lacos-nota" role="status">{recado}</p>
  </section>;
}

/** Quem mais passou do ritmo, na janela "Ver mais". */
export function OutrosDoFazTempo({ aoSair }: { aoSair: () => void }) {
  const lacos = useLacos();
  const [guardado] = useState(lerDestaque), [recado, setRecado] = useState('');
  const { outros } = destaqueDoDia(lacos, lacos.hoje, guardado);
  return <>
    {outros.length === 0 && <p className="lacos-nota">Ninguém mais por aqui hoje.</p>}
    <ul className="lacos-lista">{outros.map(saudade => <li key={saudade.chave}>
      <Link className="lacos-item" to={rotaDe(saudade)} onClick={aoSair}>
        {saudade.alvo.tipo === 'pessoa' ? <Ponto pessoa={saudade.alvo.pessoa} /> : <Simbolo grupo={saudade.alvo.grupo} />}
        <span><strong>{convite(saudade)}</strong></span>
      </Link>
      <Acoes saudade={saudade} aoAgir={setRecado} />
    </li>)}</ul>
    <p className="lacos-nota" role="status">{recado}</p>
  </>;
}
