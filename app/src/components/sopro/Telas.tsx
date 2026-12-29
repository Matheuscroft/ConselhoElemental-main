import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, BookOpen, ChevronRight, Play } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { ELEMENTS } from '@/constants';
import { paginaDoAltar, type PaginaId } from '@/lib/altar/explorar';
import { feitosNoDia } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { lerDeOnde, type DeOnde } from '@/lib/sopro/ligacoes';
import type { SoproPendente } from '@/lib/sopro/pendente';
import {
  CONHECER, ELEMENTOS_DO_SOPRO, FREQUENCIAS, MOMENTOS, NOITE, PALAVRAS, PARA_O_SONO, PORTAS_DO_SOPRO, POR_QUE_SEM_GUIA, SONS, corDoGrupo, daPorta, doMomento, paraEstaHora, portaDoSopro, praticaDoSopro,
  type MomentoDoSopro, type PortaDoSopro, type PraticaDoSopro,
} from '@/lib/sopro/praticas';
import { CALMO, escolhasIniciais, noAr, ritmoDe, type Escolhas } from '@/lib/sopro/sessao';
import { useAppStore } from '@/stores/appStore';
import type { ElementId } from '@/types';
import { Cena } from './Cena';
import { QUIETO, flor, noite, pintar, type Quadro } from './cenas';
import { DesenhoDoArco, OndaDoRitmo, SeloDoGrupo, figuraDa } from './desenhos';
import { temVoz } from './sons';

const CASA: DeOnde = { para: '/sopro', nome: 'Sopro' };
/** De onde a pessoa veio, para a volta levar ao mesmo lugar. */
const useDeOnde = () => lerDeOnde((useLocation().state as { de?: unknown } | null)?.de);
const cor = (valor: string) => ({ '--cor': valor }) as CSSProperties;

function Topo({ nome, sub, volta = CASA }: { nome: string; sub: string; volta?: DeOnde }) {
  return <>
    <nav className="ds-trilha" aria-label="Navegação do Sopro"><Link className="ds-elo" to={volta.para} state={volta.antes && { de: volta.antes }}><ArrowLeft size={16} aria-hidden="true" />{volta.nome}</Link></nav>
    <header className="ds-topo-guia"><h1>{nome}</h1><p>{sub}</p></header>
  </>;
}
const Moldura = ({ titulo, sub, children }: { titulo: string; sub?: string; children: ReactNode }) => <section className="ds-moldura"><h2 className="ds-titulo-ornado">{titulo}</h2>{sub && <p className="liceu-nota sopro-centro">{sub}</p>}{children}</section>;
const Faixa = ({ para, estado, nome, texto, sinal, quieta }: { para: string; estado?: { de: DeOnde }; nome: string; texto: string; sinal?: ReactNode; quieta?: boolean }) =>
  <Link className="sopro-faixa" data-quieta={quieta || undefined} to={para} state={estado}>{sinal}<span><strong>{nome}</strong><small>{texto}</small></span><ChevronRight size={20} aria-hidden="true" /></Link>;

/** Um instante bonito da cena, para a figura parada. */
const RETRATO: Readonly<Record<string, number>> = { projecao: .93, luz: .5, raizes: .6 };
/** A paisagem tem medidas de tela cheia: na carta, entra pela metade. */
function Figura({ pratica }: { pratica: PraticaDoSopro }) {
  const traco = figuraDa(pratica.id) ?? (pratica.ritmo && <OndaDoRitmo ritmo={pratica.ritmo} />);
  return <span className="sopro-figura">{traco ? <svg viewBox="0 0 120 90" aria-hidden="true" focusable="false">{traco}</svg>
    : <Cena parada desenhar={(c, w, h) => { const vezes = pratica.cena === 'lugar' ? 2 : 1; c.scale(1 / vezes, 1 / vezes); pintar(c, w * vezes, h * vezes, pratica, { s: 5, anda: RETRATO[pratica.id] ?? .92, ar: .75, sobe: true, fala: 2, memoria: { luz: .46 }, cor: pratica.elemento ? ELEMENTOS_DO_SOPRO.fogo.cor : corDoGrupo(pratica.porta), elem: pratica.elemento ? 'fogo' : undefined }); }} />}</span>;
}
/** As práticas como cartas com figura, em duas colunas. */
const Cartas = ({ praticas, de }: { praticas: readonly PraticaDoSopro[]; de: DeOnde }) => <ul className="sopro-cartas">{praticas.map(pratica =>
  <li key={pratica.id}><Link to={`/sopro?pratica=${pratica.id}`} state={{ de }} style={cor(corDoGrupo(pratica.porta))}><Figura pratica={pratica} /><strong>{pratica.nome}</strong><small>{pratica.uma}</small></Link></li>)}</ul>;

export function Casa({ pendente, aoAnotar, aoDispensar }: { pendente: SoproPendente | null; aoAnotar: () => void; aoDispensar: () => void }) {
  const [{ porque, pratica }] = useState(() => paraEstaHora(new Date().getHours())), hoje = dailyDateKey(new Date()), veio = useDeOnde(), de = { ...CASA, ...(veio && { antes: veio }) }, junto = veio && { de };
  const registros = useAppStore(state => state.altarRegistros), feitas = feitosNoDia(registros, hoje).filter(item => item.guia), solta = praticaDoSopro(pendente?.pratica);
  return <>
    <Link className="sopro-agora" to={`/sopro?pratica=${pratica.id}`} state={{ de }}>
      <Cena desenhar={(c, w, h, s) => { const a = noAr(CALMO, s); flor(c, w, h, { s, anda: 0, ar: a.ar, sobe: a.sobe, cor: '#c9d7f5', memoria: {} }); }} />
      <span><em>{porque}</em><strong>{pratica.nome}</strong><small>{pratica.uma}</small></span>
    </Link>
    {solta && pendente && <Moldura titulo="Ficou por anotar"><p className="sopro-centro">{solta.nome}, {pendente.minutos} min{pendente.dia === hoje ? '' : ', ontem'}.</p>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-curto="" onClick={aoAnotar}>Anotar</button><button type="button" className="ds-botao" data-tipo="fantasma" data-curto="" onClick={aoDispensar}>Deixar para lá</button></div></Moldura>}
    <nav className="sopro-portas" aria-label="As quatro portas">{PORTAS_DO_SOPRO.map(porta => <Link key={porta.id} className="sopro-porta" style={cor(porta.cor)} to={`/sopro?porta=${porta.id}`} state={junto}><DesenhoDoArco id={porta.id} /><strong>{porta.nome}</strong><small>{porta.frase}</small></Link>)}</nav>
    <Faixa para="/sopro?grupo=noite" estado={junto} nome={NOITE.nome} texto="Relaxar, sonho lúcido e projeção astral" sinal={<SeloDoGrupo id="noite" />} />
    <Moldura titulo="Do que você precisa?"><nav className="sopro-fichas" aria-label="Escolher pelo momento">{MOMENTOS.map(item => <Link key={item.id} to={`/sopro?momento=${item.id}`} state={junto}>{item.nome}</Link>)}</nav></Moldura>
    {feitas.length > 0 && <Moldura titulo="Hoje"><ul className="sopro-feitas">{feitas.map(feita => <li key={feita.id}><SeloDoGrupo id={praticaDoSopro(feita.guia)?.porta ?? 'respirar'} tamanho={38} /><span><strong>{feita.nome}</strong>{!!feita.minutos && <small>{feita.minutos} min</small>}</span></li>)}</ul>
      <p className="liceu-acoes liceu-acoes-centro"><Link className="ds-elo" to="/altar?aba=diario">Ver no diário do Altar</Link></p></Moldura>}
    <Faixa quieta para="/sopro?grupo=conhecer" nome="Só para conhecer" texto="Respirações de fogo e estados profundos, sem guia" />
  </>;
}

export function DaPorta({ id }: { id: PortaDoSopro }) {
  const porta = portaDoSopro(id)!, veio = useDeOnde();
  return <><Topo nome={porta.nome} sub={porta.ajuda} volta={veio} />
    <div className="sopro-grande" style={cor(porta.cor)}><DesenhoDoArco id={id} /></div>
    <Moldura titulo="Práticas"><Cartas praticas={daPorta(id)} de={{ para: `/sopro?porta=${id}`, nome: porta.nome, antes: veio }} /></Moldura>
    {id === 'respirar' && <Faixa quieta para="/sopro?grupo=conhecer" nome="Só para conhecer" texto="As que prendem ou aceleram o ar" />}</>;
}

export function DoMomento({ id }: { id: MomentoDoSopro }) {
  const { nome } = MOMENTOS.find(item => item.id === id)!, veio = useDeOnde();
  return <><Topo nome={nome} sub="Escolha o jeito que combina com você agora." volta={veio} /><Moldura titulo="Para isso"><Cartas praticas={doMomento(id)} de={{ para: `/sopro?momento=${id}`, nome, antes: veio }} /></Moldura></>;
}

export function AntesDeDormir() {
  const veio = useDeOnde(), de = { para: '/sopro?grupo=noite', nome: NOITE.nome, antes: veio };
  return <><Topo nome={NOITE.nome} sub="Deite, apague a luz e deixe a voz levar." volta={veio} />
    <Cena className="sopro-abertura" desenhar={(c, w, h, s) => noite(c, w, h, { s, anda: .6, ar: 0, cor: NOITE.cor, memoria: {} })} />
    <Moldura titulo="Para o sono vir"><Cartas praticas={PARA_O_SONO.map(id => praticaDoSopro(id)!)} de={de} /></Moldura>
    <Moldura titulo="Para sonhar" sub="O guia faz o preparo. O que acontecer, você anota no Repouso ao acordar."><Cartas praticas={daPorta('noite')} de={de} /></Moldura></>;
}

export function Conhecer() {
  return <><Topo nome="Só para conhecer" sub="O app conta o que são. Não conduz." />
    <aside className="sopro-recado"><strong>Por que sem guia</strong><p>{POR_QUE_SEM_GUIA}</p></aside>
    {CONHECER.map(grupo => <Moldura key={grupo.titulo} titulo={grupo.titulo}><dl className="sopro-lista">{grupo.itens.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl></Moldura>)}</>;
}

function Escolha<T extends string | number | boolean>({ nome, opcoes, valor, aoMudar }: { nome: string; opcoes: readonly { id: T; nome: string }[]; valor: T; aoMudar: (id: T) => void }) {
  return <fieldset className="ds-campo"><legend>{nome}</legend><div className="ds-fichas ds-fichas--linha" role="group" aria-label={nome}>{opcoes.map(item => <button key={String(item.id)} type="button" aria-pressed={valor === item.id} onClick={() => aoMudar(item.id)}>{item.nome}</button>)}</div></fieldset>;
}

/** A página de uma prática: a cena, os ajustes, o começo e de onde ela vem. `aoProvar` toca um pedaço do som escolhido. */
export function DaPratica({ pratica, aoComecar, aoProvar }: { pratica: PraticaDoSopro; aoComecar: (escolhas: Escolhas) => void; aoProvar: (escolhas: Escolhas) => void }) {
  const [escolhas, setEscolhas] = useState(() => escolhasIniciais(pratica)), memoria = useRef<Quadro['memoria']>({}), mudar = (parte: Partial<Escolhas>) => setEscolhas(antes => ({ ...antes, ...parte }));
  const provar = (parte: Partial<Escolhas>) => { mudar(parte); aoProvar({ ...escolhas, ...parte, ...(pratica.hz ? { som: 'nota' as const } : {}) }); };
  const porta = portaDoSopro(pratica.porta), volta = useDeOnde() ?? (porta ? { para: `/sopro?porta=${porta.id}`, nome: porta.nome } : { para: '/sopro?grupo=noite', nome: NOITE.nome });
  const pagina = pratica.altar && paginaDoAltar(pratica.altar.pagina as PaginaId), corDaVez = pratica.elemento ? ELEMENTOS_DO_SOPRO[escolhas.elemento].cor : corDoGrupo(pratica.porta);
  return <><Topo nome={pratica.nome} sub={pratica.uma} volta={volta} />
    <Cena className="sopro-abertura" desenhar={(c, w, h, s) => { const a = noAr(ritmoDe(pratica, escolhas.elemento) ?? CALMO, s); pintar(c, w, h, pratica, { s, anda: QUIETO ? .7 : (s / 16) % 1.15, ar: a.ar, sobe: a.sobe, lado: a.lado, treme: a.treme, cor: corDaVez, elem: pratica.elemento ? escolhas.elemento : undefined, fala: Math.floor(s / 1.6) % 9, memoria: memoria.current }); }} />
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoComecar(escolhas)}><Play size={18} aria-hidden="true" />Começar, {escolhas.min} min</button></div>
    <Moldura titulo="Do seu jeito">
      <Escolha nome="Tempo" opcoes={pratica.min.map(id => ({ id, nome: `${id} min` }))} valor={escolhas.min} aoMudar={min => mudar({ min })} />
      {pratica.elemento && <Escolha nome="Elemento" opcoes={(Object.keys(ELEMENTOS_DO_SOPRO) as ElementId[]).map(id => ({ id, nome: ELEMENTS[id].name }))} valor={escolhas.elemento} aoMudar={elemento => mudar({ elemento })} />}
      {pratica.palavra && <Escolha<string> nome="Som ou palavra" opcoes={PALAVRAS.map(id => ({ id, nome: id }))} valor={escolhas.palavra} aoMudar={palavra => mudar({ palavra })} />}
      {pratica.hz && <Escolha<number> nome="Frequência" opcoes={FREQUENCIAS.map(id => ({ id, nome: `${id} Hz` }))} valor={escolhas.hz} aoMudar={hz => provar({ hz })} />}
      {!pratica.mudo && !pratica.hz && <Escolha nome="Som" opcoes={SONS.filter(item => item.id !== 'nota')} valor={escolhas.som} aoMudar={som => provar({ som })} />}
      {!pratica.mudo && temVoz() && <Escolha nome="Voz" opcoes={[{ id: false, nome: 'Só na tela' }, { id: true, nome: 'Ler em voz alta' }]} valor={escolhas.voz} aoMudar={voz => mudar({ voz })} />}
    </Moldura>
    {pratica.cuidado && <aside className="sopro-recado"><strong>Cuidado</strong><p>{pratica.cuidado}</p></aside>}
    <section className="ds-moldura sopro-texto">{pratica.como && <><h2 className="ds-titulo-ornado">Como é</h2><p>{pratica.como}</p></>}<h2 className="ds-titulo-ornado">De onde vem</h2><p>{pratica.origem}</p>
      {pagina && <Faixa quieta para={pagina.para} nome={`${pagina.nome}, no Altar`} texto={pratica.altar!.texto} sinal={<BookOpen size={24} aria-hidden="true" />} />}
      {pratica.sonho && <Faixa quieta para="/repouso?aba=sonhos" nome="Sonhos, no Repouso" texto="Onde se anota, ao acordar, o que aconteceu." sinal={<BookOpen size={24} aria-hidden="true" />} />}</section>
  </>;
}
