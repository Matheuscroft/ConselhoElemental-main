import { Suspense, lazy, useState, type ReactNode } from 'react';
import { Play } from 'lucide-react';
import { toast } from 'sonner';
import { ELEMENTS } from '@/constants';
import { comPlanetas, luaPrimeiro } from '@/lib/altar/meus-caminhos';
import type { Modelo } from '@/lib/altar/modelos';
import { GRUPOS_DE_PRATICA, PRATICAS_DO_ALTAR, type Pratica } from '@/lib/altar/praticas';
import { ganhoDoDia } from '@/lib/altar/pontos';
import { consagradosDe } from '@/lib/altar/consagrados';
import { LIMITES, elementosDosPassos, feitosNoDia, rituaisDe, type Caminho, type Consagrado, type Ritual } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';
import { AltarParaVer } from './AltarParaVer';
import { SelosDosElementos } from './comum';
import { DosCaminhos } from './DosCaminhos';
import { fazer } from './fazer';
import { FolhaDaPratica } from './FolhaDaPratica';
import { Intencoes } from './Intencoes';
import { FolhaDoConsagrado } from './FolhaDoConsagrado';
import { ComVoceHoje, FichaDoObjeto, type AoConsagrar } from './Objetos';
import { ParaAgora } from './ParaAgora';
import { PortaDaMagia } from './PortaDaMagia';
import { PresencasDeHoje } from './Presencas';
import { RodaDoAno } from './RodaDoAno';
import { Servidores } from './Sigilos';

/** À parte: traz a conta do céu. */
const Momento = lazy(() => import('./Momento'));
const ProximoEncontro = lazy(() => import('./ProximoEncontro'));

/** A aba Hoje: o que já foi feito no dia, os rituais à mão, o catálogo de práticas e um palpite. */
export function Hoje({ hoje, caminhos, filtro, aoUsar, aoFazer, aoConsagrar, aoNovo, chegou, aoIr }: { hoje: string; /** Os caminhos à vista: todos os da pessoa, ou o que ela filtrou. */ caminhos: readonly Caminho[]; filtro: ReactNode; aoUsar: (modelo: Modelo) => void; aoFazer: (id: string) => void; aoConsagrar: AoConsagrar; aoNovo: () => void; /** O objeto recém-consagrado, que brilha ao chegar. */ chegou?: string; aoIr: (aba: 'rituais' | 'diario') => void }) {
  const itens = useAppStore(state => state.altarItens), registros = useAppStore(state => state.altarRegistros), ciclos = useAppStore(state => state.habits);
  const [pratica, setPratica] = useState<Pratica | null>(null), [grupo, setGrupo] = useState(GRUPOS_DE_PRATICA[0].id), [palpite, setPalpite] = useState(''), [ficha, setFicha] = useState<string | null>(null), [folha, setFolha] = useState<Consagrado | null>(null), aberto = consagradosDe(itens).find(objeto => objeto.id === ficha);
  const doCaminho = (ritual: Ritual) => caminhos.some(caminho => caminho.id === ritual.caminhoId), lua = luaPrimeiro(caminhos);
  const rituais = rituaisDe(itens).filter(ritual => !ritual.guardado).sort((a, b) => Number(doCaminho(b)) - Number(doCaminho(a))), feitos = feitosNoDia(registros, hoje), ganho = ganhoDoDia(ciclos, hoje), pontos = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const anotar = () => { if (fazer(() => useAppStore.getState().addPalpite(palpite))) { setPalpite(''); toast('Palpite guardado no diário.'); } };

  const ceu = <><Suspense fallback={null}><Momento hoje={hoje} planetas={comPlanetas(caminhos)} /></Suspense><RodaDoAno hoje={hoje} /></>;

  return <>
    {!itens.length && !registros.length && <PortaDaMagia />}
    {filtro}
    <AltarParaVer hoje={hoje} caminhos={caminhos} aoAbrir={setFicha} aoNovo={aoNovo} chegou={chegou} aoPraticar={setPratica} />
    <ParaAgora hoje={hoje} caminhos={caminhos} aoPraticar={setPratica} aoUsar={aoUsar} aoFazer={aoFazer} aoAbrir={setFicha} />
    {(feitos.length > 0 || ganho.total > 0) && <section className="ds-moldura" aria-labelledby="altar-feitos">
      <h2 id="altar-feitos" className="ds-titulo-ornado">Feito hoje</h2>
      {ganho.total > 0 && <p className="altar-ganho"><strong>+{pontos(ganho.total)} XP</strong> <span>{ganho.partes.map(parte => `${ELEMENTS[parte.elementId].name} ${pontos(parte.xp)}`).join(' · ')}</span></p>}
      <ul className="liceu-lista liceu-fios">{feitos.map(feito => <li key={feito.id} className="altar-linha"><div><strong>{feito.nome}</strong>{feito.intencao && <small>{feito.intencao}</small>}</div><SelosDosElementos elementos={feito.elementos} /></li>)}</ul>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-elo" onClick={() => aoIr('diario')}>Abrir o diário</button></div>
    </section>}

    <Suspense fallback={null}><ProximoEncontro /></Suspense>
    <DosCaminhos caminhos={caminhos} aoPraticar={setPratica} aoUsar={aoUsar} />
    {lua && ceu}
    <PresencasDeHoje hoje={hoje} aoFazer={aoFazer} />
    <ComVoceHoje hoje={hoje} aoAnotar={setPratica} />
    <Servidores hoje={hoje} curto />

    <section className="ds-moldura" aria-labelledby="altar-rituais">
      <h2 id="altar-rituais" className="ds-titulo-ornado">Seus rituais</h2>
      {rituais.length ? <ul className="liceu-lista liceu-fios">{rituais.slice(0, 4).map(ritual => <li key={ritual.id} className="altar-linha">
        <div><strong>{ritual.nome}</strong><small>{ritual.passos.length} {ritual.passos.length === 1 ? 'passo' : 'passos'}</small></div>
        <SelosDosElementos elementos={elementosDosPassos(ritual.passos)} />
        <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Fazer: ${ritual.nome}`} onClick={() => aoFazer(ritual.id)}><Play size={16} aria-hidden="true" />Fazer</button>
      </li>)}</ul> : <p className="liceu-nota altar-quieto">Comece por um modelo ou crie o seu.</p>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-elo" onClick={() => aoIr('rituais')}>{rituais.length ? 'Ver todos e os modelos' : 'Ver os modelos'}</button></div>
    </section>

    {!lua && ceu}

    <section className="ds-moldura" aria-labelledby="altar-praticas">
      <h2 id="altar-praticas" className="ds-titulo-ornado">{caminhos.length ? 'Todas as práticas' : 'Práticas'}</h2>
      <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Tipo de prática">{GRUPOS_DE_PRATICA.map(item => <button key={item.id} type="button" aria-pressed={grupo === item.id} onClick={() => setGrupo(item.id)}>{item.nome}</button>)}</div>
      <ul className="liceu-lista liceu-fios">{PRATICAS_DO_ALTAR.filter(item => item.grupo === grupo).map(item => <li key={item.id}>
        <button type="button" className="altar-pratica" onClick={() => setPratica(item)}><strong>{item.nome}</strong><small>{item.descricao}</small></button>
      </li>)}</ul>
    </section>

    <Intencoes />

    <section className="ds-moldura" aria-labelledby="altar-palpite">
      <h2 id="altar-palpite" className="ds-titulo-ornado">Intuição</h2>
      <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); anotar(); }}>
        <label className="ds-campo"><span>O que você pressente?</span><textarea rows={2} maxLength={LIMITES.texto} value={palpite} onChange={e => setPalpite(e.target.value)} placeholder="Um palpite, um sinal, um sonho" /></label>
        <p className="liceu-nota">Depois, no diário, você diz se fez sentido. Não há nota de acerto.</p>
        <div className="liceu-acoes liceu-acoes-centro"><button type="submit" className="ds-botao" data-tipo="secundario" disabled={!palpite.trim()}>Guardar palpite</button></div>
      </form>
    </section>
    {aberto && !folha && <FichaDoObjeto objeto={aberto} hoje={hoje} aoConsagrar={(ritual, objeto) => { setFicha(null); aoConsagrar(ritual, objeto); }} aoMudar={() => setFolha(aberto)} aoFechar={() => setFicha(null)} />}
    {folha && <FolhaDoConsagrado objeto={folha} aoFechar={() => setFolha(null)} />}
    {pratica && <FolhaDaPratica pratica={pratica} aoFechar={() => setPratica(null)} />}
  </>;
}
