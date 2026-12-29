import { lazy, Suspense, useState } from 'react';
import { Archive, BookOpen, Droplets, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { tentar } from '@/components/liceu/comum';
import { PlantaNoAltar } from '@/components/altar/PlantaNoAltar';
import { EscreverNaLista } from '@/components/listas/PorNaLista';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { diarioDe } from '@/lib/jardim/diario';
import { fraseDoRelogio, relogioDaRega, relogioDoCuidado, ritmoSugerido, umidaAte } from '@/lib/jardim/rega';
import { canteiroVazio, cuidadosDe, idDaRega, plantasDe, TIPOS_DE_PLANTA, type CuidadoDaPlanta, type Planta } from '@/lib/jardim/tipos';
import { fotoDaPlanta } from '@/lib/jardim/retratos';
import { toxicidadeDaPlanta } from '@/lib/jardim/toxicas';
import { useAppStore } from '@/stores/appStore';
import { AvisoDaPlanta } from './AvisoDaPlanta';
import { DaMorada } from './DaMorada';
import { useDescartarDoJardim } from './Fotos';
import { FolhaDaPlanta } from './FolhaDaPlanta';
import { FolhaDoCuidado } from './FolhaDoCuidado';
import { useEspeciesDaCasa } from './useEspeciesDaCasa';

const Diario = lazy(() => import('./Diario'));
const loja = useAppStore.getState;
const LUZ = { sol: 'Sol direto', 'meia-sombra': 'Meia-sombra', sombra: 'Sombra' } as const;

/** "90 dias", "1 ano", "2 anos". */
const emTempo = (dias: number) => dias % 365 ? dias === 1 ? '1 dia' : `${dias} dias` : dias === 365 ? '1 ano' : `${dias / 365} anos`;

/** A aba Plantas: as plantas por lugar, com o relógio da rega, os cuidados e o que lembrar; as guardadas ficam no fim. */
export function Plantas({ aoCriar }: { aoCriar: () => void }) {
  const itens = useAppStore(state => state.jardimItens), [pedir, confirmacao] = useConfirmar(), descartar = useDescartarDoJardim();
  const [lendo, setLendo] = useState<Planta | null>(null);
  const [editando, setEditando] = useState<Planta | null>(null), [verGuardadas, setVerGuardadas] = useState(false);
  const todas = plantasDe(itens), guardadas = todas.filter(planta => planta.guardada), lugares = new Map<string, Planta[]>();
  for (const planta of todas.filter(item => !item.guardada).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))) lugares.set(planta.lugar ?? '', [...(lugares.get(planta.lugar ?? '') ?? []), planta]);
  // Sem lugar fica por último.
  const grupos = [...lugares].sort(([a], [b]) => Number(!a) - Number(!b) || a.localeCompare(b, 'pt-BR'));

  return <>
    {grupos.map(([lugar, plantas], indice) => <section key={lugar || 'sem-lugar'} className="ds-moldura" aria-labelledby={`jardim-lugar-${indice}`}>
      <h2 id={`jardim-lugar-${indice}`} className="ds-titulo-ornado">{lugar || (grupos.length > 1 ? 'Sem lugar' : 'Plantas')}</h2>
      <ul className="liceu-lista liceu-fios">{plantas.map(planta => <li key={planta.id}><CartaoDaPlanta planta={planta} aoEditar={() => setEditando(planta)} aoLer={() => setLendo(planta)} /></li>)}</ul>
    </section>)}
    {guardadas.length > 0 && <section className="ds-moldura" aria-labelledby="jardim-guardadas">
      <h2 id="jardim-guardadas" className="ds-titulo-ornado">Guardadas</h2>
      <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="fantasma" aria-expanded={verGuardadas} onClick={() => setVerGuardadas(!verGuardadas)}><Archive size={16} aria-hidden="true" />{verGuardadas ? 'Esconder' : 'Ver'} guardadas ({guardadas.length})</button></div>
      {verGuardadas && <ul className="liceu-lista liceu-fios">{guardadas.map(planta => <li key={planta.id} className="jardim-linha">
        <div><strong>{planta.nome}</strong><small>Fora da rega. O histórico continua aqui.</small></div>
        <div className="jardim-respostas">
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Diário de ${planta.nome}`} onClick={() => setLendo(planta)}><BookOpen size={16} aria-hidden="true" />Diário</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Trazer de volta ${planta.nome}`} onClick={() => loja().guardarPlanta(planta.id, false)}>Trazer de volta</button>
        </div>
      </li>)}</ul>}
    </section>}
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={aoCriar}><Plus size={16} aria-hidden="true" />Nova planta</button></div>
    <EscreverNaLista origem={{ modulo: 'jardim' }} rotulo="Falta comprar algo?" exemplo="Adubo, terra, vaso…" />
    <div className="liceu-acoes"><button type="button" className="ds-elo" onClick={() => pedir({
      titulo: 'Apagar tudo do Jardim?', texto: `Saem ${todas.length === 1 ? 'a planta' : `as ${todas.length} plantas`}, os cuidados, o histórico e o diário com as fotos. Não dá para desfazer. Os pontos já ganhos ficam.`, acao: 'Apagar tudo', aoConfirmar: () => descartar(loja().apagarTudoDoJardim()),
    })}>Apagar tudo do Jardim</button></div>
    {lendo && <Suspense fallback={null}><Diario planta={lendo} aoFechar={() => setLendo(null)} /></Suspense>}
    {editando && <FolhaDaPlanta planta={editando} aoFechar={() => setEditando(null)} />}
    {confirmacao}
  </>;
}

function CartaoDaPlanta({ planta, aoEditar, aoLer }: { planta: Planta; aoEditar: () => void; aoLer: () => void }) {
  const itens = useAppStore(state => state.jardimItens), registros = useAppStore(state => state.jardimRegistros), hoje = dailyDateKey(new Date());
  const [cuidado, setCuidado] = useState<CuidadoDaPlanta | 'novo' | null>(null);
  const relogio = relogioDaRega(planta, registros, hoje), sugerido = ritmoSugerido(planta, registros, hoje), resposta = registros.find(item => item.id === idDaRega(planta.id, hoje)), anotacoes = diarioDe(registros, planta.id).length;
  const bichos = useEspeciesDaCasa(), { toxica, sugestoes } = toxicidadeDaPlanta(planta);
  const regar = () => { const falha = tentar(() => loja().regarPlantas([planta.id])); if (falha) toast.error(falha); };
  // O ritmo oferecido troca só o que está valendo agora: o dos meses frios ou o de sempre.
  const usarRitmo = (dias: number) => {
    const { frio } = planta.rega, noFrio = !!frio?.meses.includes(Number(hoje.slice(5, 7)));
    loja().updatePlanta(planta.id, { ...planta, rega: noFrio ? { ...planta.rega, frio: { ...frio!, cadaDias: dias } } : { ...planta.rega, cadaDias: dias } });
  };
  return <article className="jardim-planta">
    <header className="jardim-linha jardim-cabeca">
      <img src={fotoDaPlanta(planta.tipo)} alt="" width="64" height="64" loading="lazy" />
      <div><strong>{planta.nome}</strong><small>{[TIPOS_DE_PLANTA.find(tipo => tipo.id === planta.tipo)?.nome, planta.plantio?.cultura, planta.luz && LUZ[planta.luz]].filter(Boolean).join(' · ')}</small></div>
      <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Editar ${planta.nome}`} onClick={aoEditar}><Pencil size={16} aria-hidden="true" /></button>
    </header>
    {canteiroVazio(planta) ? <p className="liceu-nota">Descansando: sem nada plantado, não pede água. Plante de novo na aba Horta.</p> : <div className="jardim-linha">
      <div><span>Água a cada {planta.rega.cadaDias === 1 ? 'dia' : `${planta.rega.cadaDias} dias`}</span><small>{fraseDoRelogio(relogio, hoje, 'Regada', umidaAte(planta.id, registros, hoje))}</small></div>
      {!(resposta?.kind === 'rega' && resposta.resposta === 'regada') && <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Reguei: ${planta.nome}`} onClick={regar}><Droplets size={16} aria-hidden="true" />Reguei</button>}
    </div>}
    {toxica && <AvisoDaPlanta toxica={toxica} especies={bichos} />}
    {bichos.length > 0 && sugestoes.length > 0 && <p className="liceu-nota">Pelo nome, pode fazer mal aos bichos. <button type="button" className="ds-elo" aria-label={`Conferir se ${planta.nome} faz mal aos bichos`} onClick={aoEditar}>Conferir qual é</button></p>}
    {sugerido !== null && !canteiroVazio(planta) && <p className="liceu-nota">Você costuma regar a cada {sugerido} dias. <button type="button" className="ds-elo" onClick={() => usarRitmo(sugerido)}>Usar {sugerido} dias</button></p>}
    {planta.lembrar && <ul className="jardim-lembrar" aria-label="Para lembrar">{planta.lembrar.map((linha, indice) => <li key={indice}>{linha}</li>)}</ul>}
    <DaMorada planta={planta} />
    <PlantaNoAltar plantaId={planta.id} />
    <div className="jardim-pe"><div className="ds-fichas ds-fichas--linha jardim-cuidados" role="group" aria-label={`Cuidados de ${planta.nome}`}>
      {cuidadosDe(itens, planta.id).map(item => <button key={item.id} type="button" title={fraseDoRelogio(relogioDoCuidado(item, registros, hoje), hoje, 'Feito')} onClick={() => setCuidado(item)}>{item.titulo}, {emTempo(item.cadaDias)}</button>)}
      <button type="button" aria-label={`Novo cuidado para ${planta.nome}`} onClick={() => setCuidado('novo')}><Plus size={16} aria-hidden="true" />Cuidado</button>
    </div>
    <button type="button" className="ds-elo" aria-label={`Diário de ${planta.nome}`} onClick={aoLer}><BookOpen size={16} aria-hidden="true" />Diário{anotacoes > 0 && `, ${anotacoes} ${anotacoes === 1 ? 'anotação' : 'anotações'}`}</button></div>
    {cuidado && <FolhaDoCuidado planta={planta} cuidado={cuidado === 'novo' ? null : cuidado} aoFechar={() => setCuidado(null)} />}
  </article>;
}
