import { Suspense, lazy, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Plus } from 'lucide-react';
import { Caminhos } from '@/components/altar/Caminhos';
import { Diario } from '@/components/altar/Diario';
import { Explorar } from '@/components/altar/Explorar';
import { FiltroDosCaminhos } from '@/components/altar/DosCaminhos';
import { FazerRitual } from '@/components/altar/FazerRitual';
import { FolhaDoRitual, type Rascunho } from '@/components/altar/FolhaDoRitual';
import { Hoje } from '@/components/altar/Hoje';
import { IndiceDaPagina } from '@/components/altar/IndiceDaPagina';
import { NovoObjeto } from '@/components/altar/NovoObjeto';
import { Objetos } from '@/components/altar/Objetos';
import { Preparos } from '@/components/altar/Preparos';
import { Rituais } from '@/components/altar/Rituais';
import { AtalhoDoCaos } from '@/components/altar/Sigilos';
import { areaHref } from '@/components/elemental/navigation';
import { AppLayout } from '@/components/layout';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { Abas } from '@/components/ui/Abas';
import { ID_DA_CERIMONIA, cerimoniaDe } from '@/lib/altar/cerimonia';
import { consagradosDe } from '@/lib/altar/consagrados';
import { modeloPorId } from '@/lib/altar/modelos';
import { AREA_DO_ALTAR, caminhosDe, rituaisDe } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import './liceu.css';
import './altar.css';

const Circulos = lazy(() => import('@/components/altar/Circulos'));
const PortaAberta = lazy(() => import('@/components/altar/PortaAberta')), CeuDasPontes = lazy(() => import('@/components/altar/CeuDasPontes'));
const Livro = lazy(() => import('@/components/altar/Livro'));
const Compendio = lazy(() => import('@/components/altar/Compendio'));
const PaginaDaAlquimia = lazy(() => import('@/components/altar/PaginaDaAlquimia'));
const PaginaDoBudismo = lazy(() => import('@/components/altar/PaginaDoBudismo'));
const PaginaDoHinduismo = lazy(() => import('@/components/altar/PaginaDoHinduismo'));
const PaginaNordica = lazy(() => import('@/components/altar/PaginaNordica'));
const PaginaCelta = lazy(() => import('@/components/altar/PaginaCelta'));
const PaginaElemental = lazy(() => import('@/components/altar/PaginaElemental'));
const PaginaNatural = lazy(() => import('@/components/altar/PaginaNatural'));
const PaginaDoSom = lazy(() => import('@/components/altar/PaginaDoSom'));
const PaginaPopular = lazy(() => import('@/components/altar/PaginaPopular'));
const PaginaDoGnosticismo = lazy(() => import('@/components/altar/PaginaDoGnosticismo'));
const PaginaDaGeomancia = lazy(() => import('@/components/altar/PaginaDaGeomancia'));
const PaginaDaMesopotamia = lazy(() => import('@/components/altar/PaginaDaMesopotamia'));
const PorElemento = lazy(() => import('@/components/altar/PorElemento'));
const PaginaDaCabala = lazy(() => import('@/components/altar/PaginaDaCabala'));
const PaginaDosTalismas = lazy(() => import('@/components/altar/PaginaDosTalismas'));
const PaginaDaVidencia = lazy(() => import('@/components/altar/PaginaDaVidencia'));
const PaginaDaProtecao = lazy(() => import('@/components/altar/PaginaDaProtecao'));
const PaginaDeJung = lazy(() => import('@/components/altar/PaginaDeJung'));
const PaginaDosSonhos = lazy(() => import('@/components/altar/PaginaDosSonhos'));
const PaginaDoFengShui = lazy(() => import('@/components/altar/PaginaDoFengShui'));
const PaginaDaBruxaria = lazy(() => import('@/components/altar/PaginaDaBruxaria'));
const PaginaDaRoda = lazy(() => import('@/components/altar/PaginaDaRoda'));
const PaginaDaTeosofia = lazy(() => import('@/components/altar/PaginaDaTeosofia'));
const PaginaDaGrecia = lazy(() => import('@/components/altar/PaginaDaGrecia'));
const PaginaDoEgito = lazy(() => import('@/components/altar/PaginaDoEgito'));
const PaginaDoTaoismo = lazy(() => import('@/components/altar/PaginaDoTaoismo'));
const PaginaCerimonial = lazy(() => import('@/components/altar/PaginaCerimonial'));
const PaginaDaMagia = lazy(() => import('@/components/altar/PaginaDaMagia')), PaginaDoYoga = lazy(() => import('@/components/altar/PaginaDoYoga')), PaginaDaKundalini = lazy(() => import('@/components/altar/PaginaDaKundalini')), PaginaDaGoecia = lazy(() => import('@/components/altar/PaginaDaGoecia')), PaginaDaTeurgia = lazy(() => import('@/components/altar/PaginaDaTeurgia')), PaginaAngelica = lazy(() => import('@/components/altar/PaginaAngelica')), PaginaDoCristianismo = lazy(() => import('@/components/altar/PaginaDoCristianismo')), PaginaDoIsla = lazy(() => import('@/components/altar/PaginaDoIsla')), PaginaDoEspiritismo = lazy(() => import('@/components/altar/PaginaDoEspiritismo')), PaginaDaUmbanda = lazy(() => import('@/components/altar/PaginaDaUmbanda')), PaginaDoCandomble = lazy(() => import('@/components/altar/PaginaDoCandomble')), PaginaDaQuimbanda = lazy(() => import('@/components/altar/PaginaDaQuimbanda'));
const PaginaDasPocoes = lazy(() => import('@/components/altar/PaginaDasPocoes'));
const PaginaDosOpostos = lazy(() => import('@/components/altar/PaginaDosOpostos')), PaginaDaEnergia = lazy(() => import('@/components/altar/PaginaDaEnergia')), PaginaDoCeu = lazy(() => import('@/components/altar/PaginaDoCeu')), PaginaGuarani = lazy(() => import('@/components/altar/PaginaGuarani')), PaginaYanomami = lazy(() => import('@/components/altar/PaginaYanomami'));
const PaginaDoIChing = lazy(() => import('@/components/altar/PaginaDoIChing'));
const PaginaDoCaos = lazy(() => import('@/components/altar/PaginaDoCaos'));
const PaginaDaWicca = lazy(() => import('@/components/altar/PaginaDaWicca'));
const ABAS = [{ id: 'hoje', rotulo: 'Hoje' }, { id: 'rituais', rotulo: 'Rituais' }, { id: 'objetos', rotulo: 'Objetos' }, { id: 'diario', rotulo: 'Diário' }, { id: 'explorar', rotulo: 'Explorar' }, { id: 'caminhos', rotulo: 'Caminhos' }] as const;
type Aba = typeof ABAS[number]['id'];

/** O módulo Altar (ADR-031), fases 1 a 5: práticas do dia, rituais, objetos consagrados, diário, sombras, caminhos e a camada de intenção no resto do app. Os pontos são os de `lib/altar/pontos.ts`. */
export function Altar() {
  return <><PaginaPedida /><IndiceDaPagina /></>;
}

/** Cada endereço do Altar abre uma página; sem nenhum, as abas. */
function PaginaPedida() {
  const [params] = useSearchParams(), compendio = params.get('compendio'), porta = params.get('porta'), elemento = params.get('elemento'), ponte = params.get('ponte'), grupo = params.get('grupo'), livro = params.get('livro'), roda = params.get('roda'), bruxaria = params.get('bruxaria'), wicca = params.get('wicca'), alquimia = params.get('alquimia'), budismo = params.get('budismo'), hinduismo = params.get('hinduismo'), nordica = params.get('nordica'), celta = params.get('celta'), elemental = params.get('elemental'), popular = params.get('popular'), natural = params.get('natural'), som = params.get('som'), opostos = params.get('opostos'), energia = params.get('energia'), ceu = params.get('ceu'), guarani = params.get('guarani'), yanomami = params.get('yanomami'), fengshui = params.get('fengshui'), teosofia = params.get('teosofia'), taoismo = params.get('taoismo'), caos = params.get('caos'), iching = params.get('iching'), cerimonial = params.get('cerimonial'), magia = params.get('magia'), yoga = params.get('yoga'), kundalini = params.get('kundalini'), goecia = params.get('goecia'), teurgia = params.get('teurgia'), angelica = params.get('angelica'), cristianismo = params.get('cristianismo'), isla = params.get('isla'), espiritismo = params.get('espiritismo'), umbanda = params.get('umbanda'), candomble = params.get('candomble'), quimbanda = params.get('quimbanda'), gnosticismo = params.get('gnosticismo'), geomancia = params.get('geomancia'), mesopotamia = params.get('mesopotamia'), cabala = params.get('cabala'), sonhos = params.get('sonhos'), jung = params.get('jung'), protecao = params.get('protecao'), talismas = params.get('talismas'), pocoes = params.get('pocoes'), videncia = params.get('videncia'), egito = params.get('egito'), grecia = params.get('grecia');
  if (compendio !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo o Compêndio…</p>}><Compendio aberto={compendio} /></Suspense></div></AppLayout>;
  if (porta !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a porta…</p>}><PortaAberta aberta={porta} /></Suspense></div></AppLayout>;
  if (ponte !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo o céu…</p>}><CeuDasPontes aberta={ponte} /></Suspense></div></AppLayout>;
  if (grupo !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo os círculos…</p>}><Circulos aberto={grupo} convite={params.get('convite') ?? undefined} /></Suspense></div></AppLayout>;
  if (elemento !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a paisagem…</p>}><PorElemento aberto={elemento} /></Suspense></div></AppLayout>;
  if (livro !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo o livro…</p>}><Livro aberto={livro} /></Suspense></div></AppLayout>;
  if (roda !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a Roda do Ano…</p>}><PaginaDaRoda aberta={roda} /></Suspense></div></AppLayout>;
  if (bruxaria !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a casa…</p>}><PaginaDaBruxaria aberta={bruxaria} /></Suspense></div></AppLayout>;
  if (wicca !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a Wicca…</p>}><PaginaDaWicca aberta={wicca} /></Suspense></div></AppLayout>;
  if (alquimia !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo o laboratório…</p>}><PaginaDaAlquimia aberta={alquimia} /></Suspense></div></AppLayout>;
  if (budismo !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo o jardim…</p>}><PaginaDoBudismo aberta={budismo} /></Suspense></div></AppLayout>;
  if (hinduismo !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a margem do rio…</p>}><PaginaDoHinduismo aberta={hinduismo} /></Suspense></div></AppLayout>;
  if (elemental !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a ilha…</p>}><PaginaElemental aberta={elemental} /></Suspense></div></AppLayout>;
  if (natural !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo o horto…</p>}><PaginaNatural aberta={natural} /></Suspense></div></AppLayout>;
  if (pocoes !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a estante…</p>}><PaginaDasPocoes aberta={pocoes} /></Suspense></div></AppLayout>;
  if (energia !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a paisagem…</p>}><PaginaDaEnergia aberta={energia} /></Suspense></div></AppLayout>;
  if (yanomami !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Entrando na floresta…</p>}><PaginaYanomami aberta={yanomami} /></Suspense></div></AppLayout>;
  if (guarani !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Acendendo o fogo…</p>}><PaginaGuarani aberta={guarani} /></Suspense></div></AppLayout>;
  if (ceu !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Apagando as luzes…</p>}><PaginaDoCeu aberta={ceu} /></Suspense></div></AppLayout>;
  if (opostos !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Juntando os dois lados…</p>}><PaginaDosOpostos aberta={opostos} /></Suspense></div></AppLayout>;
  if (som !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo o vale…</p>}><PaginaDoSom aberta={som} /></Suspense></div></AppLayout>;
  if (popular !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a vila…</p>}><PaginaPopular aberta={popular} /></Suspense></div></AppLayout>;
  if (fengshui !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a casa…</p>}><PaginaDoFengShui aberta={fengshui} /></Suspense></div></AppLayout>;
  if (gnosticismo !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo o mapa…</p>}><PaginaDoGnosticismo aberta={gnosticismo} /></Suspense></div></AppLayout>;
  if (geomancia !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Alisando a areia…</p>}><PaginaDaGeomancia aberta={geomancia} /></Suspense></div></AppLayout>;
  if (mesopotamia !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Chegando à cidade…</p>}><PaginaDaMesopotamia aberta={mesopotamia} /></Suspense></div></AppLayout>;
  if (cabala !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo o portão…</p>}><PaginaDaCabala aberta={cabala} /></Suspense></div></AppLayout>;
  if (talismas !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a oficina…</p>}><PaginaDosTalismas aberta={talismas} /></Suspense></div></AppLayout>;
  if (videncia !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Acendendo a vela…</p>}><PaginaDaVidencia aberta={videncia} /></Suspense></div></AppLayout>;
  if (protecao !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Baixando a ponte…</p>}><PaginaDaProtecao aberta={protecao} /></Suspense></div></AppLayout>;
  if (jung !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Acendendo o farol…</p>}><PaginaDeJung aberta={jung} /></Suspense></div></AppLayout>;
  if (sonhos !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Apagando a luz…</p>}><PaginaDosSonhos aberta={sonhos} /></Suspense></div></AppLayout>;
  if (celta !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo o bosque…</p>}><PaginaCelta aberta={celta} /></Suspense></div></AppLayout>;
  if (nordica !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a árvore dos mundos…</p>}><PaginaNordica aberta={nordica} /></Suspense></div></AppLayout>;
  if (teosofia !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a Teosofia…</p>}><PaginaDaTeosofia aberta={teosofia} /></Suspense></div></AppLayout>;
  if (taoismo !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo o Taoismo…</p>}><PaginaDoTaoismo aberta={taoismo} /></Suspense></div></AppLayout>;
  if (caos !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a Magia do Caos…</p>}><PaginaDoCaos aberta={caos} /></Suspense></div></AppLayout>;
  if (grecia !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a Grécia e Roma…</p>}><PaginaDaGrecia aberta={grecia} /></Suspense></div></AppLayout>;
  if (egito !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo o Egito…</p>}><PaginaDoEgito aberta={egito} /></Suspense></div></AppLayout>;
  if (cerimonial !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo o templo…</p>}><PaginaCerimonial aberta={cerimonial} /></Suspense></div></AppLayout>;
  if (iching !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo o I Ching…</p>}><PaginaDoIChing aberta={iching} /></Suspense></div></AppLayout>;
  if (magia !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a porta…</p>}><PaginaDaMagia aberta={magia} /></Suspense></div></AppLayout>;
  if (yoga !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Subindo a montanha…</p>}><PaginaDoYoga aberta={yoga} /></Suspense></div></AppLayout>;
  if (angelica !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a estrada…</p>}><PaginaAngelica aberta={angelica} /></Suspense></div></AppLayout>;
  if (cristianismo !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a porta…</p>}><PaginaDoCristianismo aberta={cristianismo} /></Suspense></div></AppLayout>;
  if (isla !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a porta…</p>}><PaginaDoIsla aberta={isla} /></Suspense></div></AppLayout>;
  if (espiritismo !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a casa…</p>}><PaginaDoEspiritismo aberta={espiritismo} /></Suspense></div></AppLayout>;
  if (umbanda !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a casa…</p>}><PaginaDaUmbanda aberta={umbanda} /></Suspense></div></AppLayout>;
  if (candomble !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Chegando à mata…</p>}><PaginaDoCandomble aberta={candomble} /></Suspense></div></AppLayout>;
  if (quimbanda !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Chegando à encruzilhada…</p>}><PaginaDaQuimbanda aberta={quimbanda} /></Suspense></div></AppLayout>;
  if (teurgia !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Preparando o pavio…</p>}><PaginaDaTeurgia aberta={teurgia} /></Suspense></div></AppLayout>;
  if (goecia !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Achando o vaso…</p>}><PaginaDaGoecia aberta={goecia} /></Suspense></div></AppLayout>;
  if (kundalini !== null) return <AppLayout><div className="elemental-system liceu modulo-altar"><Suspense fallback={<p className="liceu-nota altar-quieto">Acendendo o corpo…</p>}><PaginaDaKundalini aberta={kundalini} /></Suspense></div></AppLayout>;
  return <AsAbas />;
}

/** À parte do Compêndio e dos círculos: quem sai dele para um modelo de ritual (`?modelo=`) encontra a folha aberta. */
function AsAbas() {
  const [params, setParams] = useSearchParams(), itens = useAppStore(state => state.altarItens);
  const [rascunho, setRascunho] = useState<Rascunho | null>(() => { const modelo = modeloPorId(params.get('modelo')); return modelo ? { modelo } : null; }), [fazendo, setFazendo] = useState<{ ritual: string; objeto?: string } | null>(null), [novo, setNovo] = useState(false), [visto, setVisto] = useState<string>(), [chegou, setChegou] = useState<string>();
  useCalendarioLocal();
  // O filtro vale enquanto a página está aberta: a fé da pessoa não vai para o endereço nem fica à parte no aparelho.
  const meus = caminhosDe(itens), escolhido = meus.find(caminho => caminho.id === visto), caminhos = escolhido ? [escolhido] : meus;
  const hoje = dailyDateKey(new Date()), aba: Aba = ABAS.find(item => item.id === params.get('aba'))?.id ?? 'hoje', objeto = consagradosDe(itens).find(item => item.id === fazendo?.objeto);
  const ritual = fazendo?.ritual === ID_DA_CERIMONIA ? objeto && cerimoniaDe('renovar', objeto) : rituaisDe(itens).find(item => item.id === fazendo?.ritual);
  const fazer = (id: string) => setFazendo({ ritual: id });
  const aoNovo = () => setNovo(true), aoChegar = (id: string) => { setChegou(id); ir('hoje'); window.scrollTo({ top: 0 }); };
  const ir = (proxima: Aba) => setParams(proxima === 'hoje' ? {} : { aba: proxima }, { replace: true });

  return <AppLayout>
    <div className="elemental-system liceu modulo-altar">
      <nav className="ds-trilha" aria-label="Navegação do Altar"><Link className="ds-elo" to={areaHref('agua', AREA_DO_ALTAR)}><ArrowLeft size={16} aria-hidden="true" />Espiritualidade</Link></nav>
      <header className="ds-topo-guia">
        <h1>Altar</h1>
        <p>Rituais, orações e práticas do seu jeito.</p>
        <div className="ds-topo-acoes"><Link className="ds-botao" data-tipo="secundario" to="/altar?livro="><BookOpen size={16} aria-hidden="true" />Livro de feitiços</Link><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setRascunho({})}><Plus size={16} aria-hidden="true" />Novo ritual</button></div>
      </header>
      <Abas abas={ABAS} ativa={aba} aoMudar={ir} rotulo="Seções do Altar" base="altar" />
      <div role="tabpanel" id="altar-painel" className="altar-painel" aria-labelledby={`altar-aba-${aba}`}>
        {aba === 'hoje' ? <Hoje hoje={hoje} caminhos={caminhos} filtro={<FiltroDosCaminhos caminhos={meus} visto={escolhido?.id} aoVer={setVisto} />} aoUsar={modelo => setRascunho({ modelo })} aoFazer={fazer} aoConsagrar={(id, objetoId) => setFazendo({ ritual: id, objeto: objetoId })} aoNovo={aoNovo} chegou={chegou} aoIr={ir} />
          : aba === 'rituais' ? <Rituais aoFazer={fazer} aoEditar={setRascunho} />
            : aba === 'objetos' ? <><Objetos hoje={hoje} aoConsagrar={(id, objetoId) => setFazendo({ ritual: id, objeto: objetoId })} aoNovo={aoNovo} /><Preparos hoje={hoje} /><AtalhoDoCaos hoje={hoje} /></>
            : aba === 'diario' ? <><Diario hoje={hoje} aoFazer={fazer} /><p className="liceu-acoes liceu-acoes-centro"><Link className="ds-elo" to="/corpos">Ver os seus corpos</Link></p></> : aba === 'explorar' ? <Explorar /> : <Caminhos />}
      </div>
    </div>
    {rascunho && <FolhaDoRitual rascunho={rascunho} aoFechar={() => setRascunho(null)} />}
    {ritual && <FazerRitual key={ritual.id} ritual={ritual} objeto={objeto} aoConcluir={objeto && (dia => useAppStore.getState().renovarConsagrado(objeto.id, dia))} aoFechar={() => setFazendo(null)} />}
    {novo && <NovoObjeto caminhoInicial={escolhido?.id} aoChegar={aoChegar} aoFechar={() => setNovo(false)} />}
  </AppLayout>;
}

export default Altar;
