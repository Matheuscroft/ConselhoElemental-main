/** A aba Horta (ADR-029, 24/12/2026): os canteiros com a fase de cada um e quanto a horta rendeu no ano. */
import { useState } from 'react';
import { Pencil, Plus, ShoppingBasket, Sprout } from 'lucide-react';
import { toast } from 'sonner';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { andamentoDoPlantio, anosComColheita, ehDaHorta, faseAtual, FASES, fraseDoPlantio, type FaseMarcada, rendeuNoPlantio, rendimentoDoAno, totaisEmTexto, vezesEmTexto } from '@/lib/jardim/horta';
import { fotoDaPlanta } from '@/lib/jardim/retratos';
import { plantasDe, type Planta } from '@/lib/jardim/tipos';
import { useAppStore } from '@/stores/appStore';
import { Canteiro } from './Canteiro';
import { FolhaDaColheita, FolhaDoPlantio, type ModoDoPlantio } from './FolhasDaHorta';

const loja = useAppStore.getState;

export function Horta() {
  const itens = useAppStore(state => state.jardimItens), [folha, setFolha] = useState<{ modo: ModoDoPlantio; planta: Planta | null } | null>(null), [colhendo, setColhendo] = useState<Planta | null>(null);
  const canteiros = plantasDe(itens).filter(planta => !planta.guardada && ehDaHorta(planta)).sort((a, b) => Number(!a.plantio) - Number(!b.plantio) || a.nome.localeCompare(b.nome, 'pt-BR'));
  const novo = <button type="button" className="ds-botao" data-tipo={canteiros.length ? 'secundario' : 'primario'} onClick={() => setFolha({ modo: 'novo', planta: null })}><Plus size={16} aria-hidden="true" />Novo canteiro</button>;
  return <>
    {canteiros.length ? <section className="ds-moldura" aria-labelledby="jardim-canteiros">
      <h2 id="jardim-canteiros" className="ds-titulo-ornado">Canteiros</h2>
      <ul className="liceu-lista liceu-fios">{canteiros.map(planta => <li key={planta.id}><CartaoDoCanteiro planta={planta} aoPlantar={modo => setFolha({ modo, planta })} aoColher={() => setColhendo(planta)} /></li>)}</ul>
      <div className="liceu-acoes liceu-acoes-centro">{novo}</div>
    </section> : <section className="ds-moldura"><div className="ds-convite">
      <img src={fotoDaPlanta('horta')} alt="" width="150" height="150" />
      <h2>Plante o primeiro canteiro</h2>
      <p>Diga o que plantou e quando. A Horta acompanha da semente à colheita e soma quanto rendeu. Um vaso também vale.</p>
      {novo}
    </div></section>}
    <Rendimento />
    {folha && <FolhaDoPlantio modo={folha.modo} planta={folha.planta} aoFechar={() => setFolha(null)} />}
    {colhendo && <FolhaDaColheita planta={colhendo} aoFechar={() => setColhendo(null)} />}
  </>;
}

function CartaoDoCanteiro({ planta, aoPlantar, aoColher }: { planta: Planta; aoPlantar: (modo: ModoDoPlantio) => void; aoColher: () => void }) {
  const registros = useAppStore(state => state.jardimRegistros), hoje = dailyDateKey(new Date()), [pedir, confirmacao] = useConfirmar();
  const { plantio } = planta, { fase } = faseAtual(planta, registros), rendeu = rendeuNoPlantio(planta, registros), ultimo = planta.plantiosAntigos?.at(-1);
  if (!plantio) return <article className="jardim-planta">
    <Canteiro fase={fase} />
    <div className="jardim-linha">
      <div><strong>{planta.nome}</strong><small>{ultimo ? `Descansando, sem pedir água · antes: ${ultimo.cultura.toLocaleLowerCase('pt-BR')}, até ${dataCurta(ultimo.ate!)}` : 'Diga o que está plantado para acompanhar até a colheita.'}</small></div>
      <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Plantar em ${planta.nome}`} onClick={() => aoPlantar('plantar')}><Sprout size={16} aria-hidden="true" />Plantar</button>
    </div>
  </article>;
  const { parte } = andamentoDoPlantio(plantio, hoje), quanto = rendeu && totaisEmTexto(rendeu.totais);
  const marcar = (id: FaseMarcada) => { const falha = tentar(() => loja().marcarFase(planta.id, id)); if (falha) toast.error(falha); };
  return <article className="jardim-planta">
    <header className="jardim-linha">
      <div><strong>{plantio.cultura}{plantio.pes ? `, ${plantio.pes.toLocaleString('pt-BR')} ${plantio.pes === 1 ? 'pé' : 'pés'}` : ''}</strong><small>{[planta.nome, planta.lugar].filter(Boolean).join(' · ')}</small></div>
      <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Ajustar o plantio de ${planta.nome}`} onClick={() => aoPlantar('ajustar')}><Pencil size={16} aria-hidden="true" /></button>
    </header>
    <Canteiro plantio={plantio} fase={fase} />
    {parte !== null && fase !== 'colheita' && <span className="horta-caminho" aria-hidden="true"><span style={{ inlineSize: `${Math.round(parte * 100)}%` }} /></span>}
    <p className="liceu-nota">{fraseDoPlantio(plantio, fase, hoje)}</p>
    {rendeu && <p className="horta-rendeu">Já rendeu <strong>{quanto || vezesEmTexto(rendeu.vezes)}</strong>{quanto && `, em ${vezesEmTexto(rendeu.vezes)}`}</p>}
    <div className="ds-fichas ds-fichas--linha horta-fases" role="group" aria-label={`Fase de ${planta.nome}`}>
      {FASES.map(item => <button key={item.id} type="button" aria-pressed={fase === item.id} onClick={() => marcar(item.id)}>{item.nome}</button>)}
    </div>
    <div className="jardim-respostas">
      <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Colher ${plantio.cultura}, ${planta.nome}`} onClick={aoColher}><ShoppingBasket size={16} aria-hidden="true" />Colher</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Encerrar o plantio de ${planta.nome}`} onClick={() => pedir({
        titulo: `Encerrar o plantio de ${plantio.cultura.toLocaleLowerCase('pt-BR')}?`, texto: 'O canteiro fica vazio e deixa de pedir água até você plantar de novo. As anotações e o que rendeu continuam.', acao: 'Encerrar', tipo: 'primario', aoConfirmar: () => loja().encerrarPlantio(planta.id),
      })}>Encerrar</button>
    </div>
    {confirmacao}
  </article>;
}

/** Quanto cada cultura rendeu no ano, sem somar unidades diferentes. */
function Rendimento() {
  const registros = useAppStore(state => state.jardimRegistros), anos = anosComColheita(registros), [escolhido, setEscolhido] = useState('');
  if (!anos.length) return null;
  const ano = anos.includes(escolhido) ? escolhido : anos[0];
  return <section className="ds-moldura" aria-labelledby="jardim-rendimento">
    <h2 id="jardim-rendimento" className="ds-titulo-ornado">O que a horta rendeu</h2>
    {anos.length > 1 ? <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Ano">{anos.map(item => <button key={item} type="button" aria-pressed={ano === item} onClick={() => setEscolhido(item)}>{item}</button>)}</div> : <p className="liceu-nota jardim-quieto">Em {ano}</p>}
    <ul className="liceu-lista liceu-fios">{rendimentoDoAno(registros, ano).map(item => <li key={item.cultura} className="jardim-linha">
      <div><strong>{item.cultura}</strong><small>{vezesEmTexto(item.vezes)}</small></div><span className="horta-total">{totaisEmTexto(item.totais) || 'sem quantidade'}</span>
    </li>)}</ul>
  </section>;
}
