import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { formatTime } from '@/constants';
import { Mudras } from '@/components/altar/Mudras';
import { RepetirNosCiclos } from '@/components/altar/RepetirNosCiclos';
import { chaveDaPratica } from '@/lib/altar/pontos';
import { YOGA_POSES } from '@/constants/yoga-poses';
import { chakraPorId, type ChakraId } from '@/lib/chakras/chakras';
import { MINUTOS_DA_MEDITACAO, MINUTOS_DA_RESPIRACAO, POSES, PRATICAS, RITMOS, refDoCiclo, type Ritmo, type TipoDePratica } from '@/lib/chakras/praticas';
import { comecarSessao, guardarSino, pausarSessao, sinoLigado, totalDaSessao, type SessaoDePratica } from '@/lib/chakras/sessao';
import { chaveDoDia } from '@/lib/mare/registros';
import { ConviteDoSopro } from '@/components/sopro/Convite';
import { useAppStore } from '@/stores/appStore';
import { JanelaDaPratica, useSegundos } from './JanelaDaPratica';
import { Rosacea } from './Rosacea';

function Escolha<T extends string | number>({ nome, legenda, opcoes, valor, aoTrocar }: { nome: string; legenda: string; opcoes: readonly { valor: T; rotulo: string }[]; valor: T; aoTrocar: (valor: T) => void }) {
  return <fieldset>
    <legend>{legenda}</legend>
    <div className="ds-fichas ds-fichas--linha chak-escolha">
      {opcoes.map(opcao => <label key={opcao.valor}>
        <input type="radio" name={nome} checked={valor === opcao.valor} onChange={() => aoTrocar(opcao.valor)} />
        <span>{opcao.rotulo}</span>
      </label>)}
    </div>
  </fieldset>;
}

type Escolhida = Pick<SessaoDePratica, 'chakra' | 'pratica' | 'minutos' | 'ritmo'>;

function Preparar({ chakra, pratica, aoComecar }: { chakra: ChakraId; pratica: TipoDePratica; aoComecar: (escolhida: Escolhida) => void }) {
  const respirar = pratica === 'respiracao', opcoes = respirar ? MINUTOS_DA_RESPIRACAO : MINUTOS_DA_MEDITACAO;
  const [minutos, setMinutos] = useState<number>(opcoes[0]), [ritmo, setRitmo] = useState<Ritmo['id']>(RITMOS[0].id), [sino, setSino] = useState(sinoLigado);
  return <section className="chak-pratica" aria-label={respirar ? 'Respirar' : 'Meditar'}>
    <p className="chak-nota">{respirar ? 'Devagar, pelo nariz, sem prender o ar. Se der tontura ou desconforto, pare e respire como quiser.' : 'O texto aparece aos poucos, sem voz. Pare quando quiser.'}</p>
    {respirar && <Escolha nome="ritmo" legenda="Ritmo" valor={ritmo} aoTrocar={setRitmo}
      opcoes={RITMOS.map(item => ({ valor: item.id, rotulo: `${item.nome}: ${item.inspirar} s e ${item.soltar} s` }))} />}
    <Escolha nome={`minutos-${pratica}`} legenda="Duração" valor={minutos} aoTrocar={setMinutos} opcoes={opcoes.map(item => ({ valor: item, rotulo: `${item} min` }))} />
    <Escolha nome="sino" legenda="No fim" valor={sino ? 'sim' : 'nao'} aoTrocar={valor => { setSino(valor === 'sim'); guardarSino(valor === 'sim'); }} opcoes={[{ valor: 'sim', rotulo: 'Um sino suave' }, { valor: 'nao', rotulo: 'Silêncio' }]} />
    <button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoComecar({ chakra, pratica, minutos, ritmo })}>{respirar ? 'Começar a respirar' : 'Começar a meditar'}</button>
  </section>;
}

/** A prática que ficou aberta, com a volta para ela. */
export function PraticaAberta({ sessao, aoVoltar }: { sessao: SessaoDePratica; aoVoltar: () => void }) {
  const segundos = useSegundos(sessao, 1000), total = totalDaSessao(sessao), fim = segundos >= total, { nome, cor } = chakraPorId(sessao.chakra)!;
  return <button type="button" className="chak-aberta-agora" style={{ '--chak-cor': cor } as CSSProperties} onClick={aoVoltar}>
    <Rosacea chakra={sessao.chakra} estado="em-fluxo" />
    <span><strong>{PRATICAS[sessao.pratica]} · {nome}</strong><small>{fim ? 'Terminou. Anote, se quiser.' : `${sessao.desde === null ? 'Em pausa' : 'Correndo'}, faltam ${formatTime(Math.ceil(total - segundos))}`}</small></span>
    <b>{fim ? 'Abrir' : 'Continuar'}</b>
  </button>;
}

function Poses({ chakra }: { chakra: ChakraId }) {
  // A de iniciante primeiro, quando houver.
  const poses = POSES[chakra].map(id => YOGA_POSES.find(pose => pose.id === id)!).filter(Boolean)
    .sort((a, b) => Number(b.level === 'Iniciante') - Number(a.level === 'Iniciante'));
  return <section className="chak-pratica" aria-label="Yoga">
    <p className="chak-nota">A ficha de cada postura, em Treinos, traz o nível e os cuidados. <Link className="ds-elo" to="/altar?yoga=">O yoga por dentro</Link></p>
    <ul className="chak-poses">
      {poses.map(pose => <li key={pose.id}><Link to={`/treinos?source=yoga&exercise=${pose.id}`}>
        <strong>{pose.namePt}</strong><small>{pose.nameSanskrit} · {pose.level}</small>
      </Link></li>)}
    </ul>
  </section>;
}

/** Respirar e meditar se repetem pelo Altar, com um pagamento só por dia. O ciclo comum de um chakra, criado antes, segue a regra dele. */
function NosCiclos({ chakra, pratica }: { chakra: ChakraId; pratica: TipoDePratica }) {
  const nome = chakraPorId(chakra)!.nome;
  const jaEsta = useAppStore(state => state.habits.some(habit => !habit.parentId && habit.sourceRefId === refDoCiclo(chakra) && !habit.recurrenceConfig.until));
  return <section className="ds-moldura chak-nos-ciclos" aria-labelledby="pratica-ciclo">
    <h2 id="pratica-ciclo" className="ds-titulo-ornado">Nos Ciclos</h2>
    <div className="liceu modulo-altar"><RepetirNosCiclos chave={chaveDaPratica(pratica)} nomeSugerido={PRATICAS[pratica]} minutosSugeridos={5} /></div>
    {jaEsta && <p className="chak-nota" role="status">“Prática do chakra {nome}” também está nos Ciclos, como ciclo comum. No dia em que você o conclui, valem os pontos dele, uma vez só. <Link className="chak-elo-texto" to="/ciclos">Abrir Ciclos</Link></p>}
  </section>;
}

/** A tela de práticas de um chakra. Anotar é escolha da pessoa, e é o que paga (ADR-031). */
export function Praticas({ chakra, sessao, aoMudar, aoVoltar }: { chakra: ChakraId; sessao: SessaoDePratica | null; aoMudar: (sessao: SessaoDePratica | null) => void; aoVoltar: () => void }) {
  const { nome, tema, cor } = chakraPorId(chakra)!;
  const titulo = useRef<HTMLHeadingElement>(null), daqui = sessao?.chakra === chakra;
  // Quem volta para uma prática aberta já a encontra na tela.
  const [aberta, setAberta] = useState(daqui), [modo, setModo] = useState<TipoDePratica | 'yoga' | 'maos'>(daqui && sessao ? sessao.pratica : 'respiracao');
  useEffect(() => { titulo.current?.focus(); window.scrollTo({ top: 0 }); }, [chakra]);
  const anotar = () => {
    if (!sessao) return;
    const agora = new Date();
    useAppStore.getState().registrarPraticaDosChakras({ id: crypto.randomUUID(), tipo: 'pratica', dia: chaveDoDia(agora), feitaEm: agora.toISOString(), chakra: sessao.chakra, pratica: sessao.pratica, minutos: sessao.minutos });
  };
  const tipos = Object.keys(PRATICAS) as TipoDePratica[];
  return <div className="chak-cuidar" style={{ '--chak-cor': cor } as CSSProperties}>
    <button type="button" className="ds-elo chak-voltar" onClick={aoVoltar}><ArrowLeft size={16} aria-hidden="true" />Chakras</button>
    <header>
      <Rosacea chakra={chakra} estado="em-fluxo" />
      <div><h1 ref={titulo} tabIndex={-1}>Cuidar do {nome}</h1><p>Práticas sobre {tema}. Escolha uma, ou nenhuma.</p></div>
    </header>
    {sessao && !aberta && <PraticaAberta sessao={sessao} aoVoltar={() => setAberta(true)} />}
    <div className="chak-modos" role="group" aria-label="Escolher a prática">
      {([...tipos, 'yoga', 'maos'] as const).map(tipo => <button key={tipo} type="button" aria-pressed={modo === tipo} onClick={() => setModo(tipo)}>{tipo === 'yoga' ? 'Yoga' : tipo === 'maos' ? 'Mãos' : PRATICAS[tipo]}</button>)}
    </div>
    {modo === 'yoga' ? <Poses chakra={chakra} /> : modo === 'maos' ? <Mudras /> : <Preparar key={`${chakra}-${modo}`} chakra={chakra} pratica={modo} aoComecar={escolhida => { aoMudar(comecarSessao(escolhida, Date.now())); setAberta(true); }} />}
    {modo !== 'yoga' && modo !== 'maos' && <ConviteDoSopro id="chakras" />}
    {modo !== 'yoga' && modo !== 'maos' && <NosCiclos key={modo} chakra={chakra} pratica={modo} />}
    <JanelaDaPratica sessao={sessao} aberta={aberta} aoMudar={aoMudar} aoAnotar={anotar} aoFechar={() => { if (sessao) aoMudar(pausarSessao(sessao, Date.now())); setAberta(false); }} aoEncerrar={() => { setAberta(false); aoMudar(null); }} />
  </div>;
}
