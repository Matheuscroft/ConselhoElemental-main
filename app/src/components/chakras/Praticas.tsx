import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { DEFAULT_SCORES } from '@/constants';
import { YOGA_POSES } from '@/constants/yoga-poses';
import { chakraPorId, type ChakraId } from '@/lib/chakras/chakras';
import {
  MINUTOS_DA_MEDITACAO, MINUTOS_DA_RESPIRACAO, POSES, PRATICAS, RITMOS, duracaoDaRespiracao, faseDaRespiracao,
  linhaDaMeditacao, refDoCiclo, roteiroDaMeditacao, type TipoDePratica,
} from '@/lib/chakras/praticas';
import { chaveDoDia } from '@/lib/mare/registros';
import { useAppStore } from '@/stores/appStore';
import { petalasDe } from './desenho';
import { Rosacea } from './Rosacea';

const relogio = (segundos: number) => `${Math.floor(segundos / 60)}:${String(Math.floor(segundos % 60)).padStart(2, '0')}`;

/** Conta pelo relógio do aparelho: com a aba escondida, o tempo continua certo. */
function useSessao(total: number) {
  const [inicio, setInicio] = useState<number | null>(null);
  const [passados, setPassados] = useState(0);
  useEffect(() => {
    if (inicio === null) return;
    const bater = () => setPassados(Math.min(total, (Date.now() - inicio) / 1000));
    const relogioDaTela = window.setInterval(bater, 200);
    return () => window.clearInterval(relogioDaTela);
  }, [inicio, total]);
  return {
    passados, rodando: inicio !== null && passados < total, terminou: inicio !== null && passados >= total,
    comecar: () => { setPassados(0); setInicio(Date.now()); },
    parar: () => { setInicio(null); setPassados(0); },
  };
}

function Escolha<T extends string | number>({ nome, legenda, opcoes, valor, aoTrocar }: { nome: string; legenda: string; opcoes: readonly { valor: T; rotulo: string }[]; valor: T; aoTrocar: (valor: T) => void }) {
  return <fieldset>
    <legend>{legenda}</legend>
    <div className="chak-escolha">
      {opcoes.map(opcao => <label key={opcao.valor}>
        <input type="radio" name={nome} checked={valor === opcao.valor} onChange={() => aoTrocar(opcao.valor)} />
        <span>{opcao.rotulo}</span>
      </label>)}
    </div>
  </fieldset>;
}

/** A flor que respira: as pétalas abrem ao inspirar e recolhem ao soltar. Com movimento reduzido, fica aberta e parada. */
function Flor({ chakra, fase, passo }: { chakra: ChakraId; fase: 'inspirar' | 'soltar'; passo: number }) {
  const petalas = petalasDe(chakra);
  return <div className="chak-flor" data-fase={fase} style={{ '--chak-passo': `${passo}s` } as CSSProperties} aria-hidden="true">
    <i />
    <svg viewBox="-54 -54 108 108" focusable="false">
      {petalas.map(({ d }) => <path key={d} d={d} fill={`url(#chak-g-${chakra})`} stroke="#04060b" strokeWidth="1.4" />)}
      <path d={petalas.map(({ veio }) => veio).join('')} fill="#fffdf2" opacity=".34" />
    </svg>
    <b />
  </div>;
}

/** O tempo da meditação: uma pétala acende por vez, e no fim a rosácea está inteira. */
function Tempo({ chakra, parte }: { chakra: ChakraId; parte: number }) {
  const petalas = petalasDe(chakra), acesas = Math.floor(parte * petalas.length);
  return <div className="chak-flor" data-tempo aria-hidden="true">
    <span><Rosacea chakra={chakra} estado="recolhido" /></span>
    <svg viewBox="-54 -54 108 108" focusable="false">{petalas.map(({ d }, i) => <path key={d} d={d} data-acesa={i < acesas || undefined} fill={`url(#chak-g-${chakra})`} stroke="#04060b" strokeWidth="1.6" />)}</svg>
  </div>;
}

function Guiada({ chakra, pratica, aoRegistrar, aoAndar }: { chakra: ChakraId; pratica: TipoDePratica; aoRegistrar: (minutos: number) => void; aoAndar: (andando: boolean) => void }) {
  const respirar = pratica === 'respiracao';
  const opcoes = respirar ? MINUTOS_DA_RESPIRACAO : MINUTOS_DA_MEDITACAO;
  const [minutos, setMinutos] = useState<number>(opcoes[0]);
  const [ritmoId, setRitmoId] = useState<string>(RITMOS[0].id);
  const [registrada, setRegistrada] = useState(false);
  const ritmo = RITMOS.find(item => item.id === ritmoId) ?? RITMOS[0];
  const total = respirar ? duracaoDaRespiracao(ritmo, minutos) : minutos * 60;
  const sessao = useSessao(total);
  const roteiro = roteiroDaMeditacao(chakra);
  const { fase, resta } = faseDaRespiracao(ritmo, sessao.passados);
  const principal = useRef<HTMLButtonElement>(null);
  const andando = sessao.rodando || sessao.terminou;
  const eraAndando = useRef(andando);
  // O botão de começar dá lugar ao de parar; o foco acompanha a troca.
  useEffect(() => { if (eraAndando.current !== andando) { principal.current?.focus({ preventScroll: true }); eraAndando.current = andando; aoAndar(andando); } }, [andando, aoAndar]);

  return <section className="chak-pratica" data-andando={andando || undefined} aria-label={respirar ? 'Respirar' : 'Meditar'}>
    {!andando ? <>
      <p className="chak-nota">{respirar ? 'Devagar, pelo nariz, sem prender o ar. Se der tontura ou desconforto, pare e respire como quiser.' : 'O texto aparece aos poucos, sem som. Pare quando quiser.'}</p>
      {respirar && <Escolha nome="ritmo" legenda="Ritmo" valor={ritmo.id} aoTrocar={setRitmoId}
        opcoes={RITMOS.map(item => ({ valor: item.id, rotulo: `${item.nome}: ${item.inspirar} s e ${item.soltar} s` }))} />}
      <Escolha nome={`minutos-${pratica}`} legenda="Duração" valor={minutos} aoTrocar={setMinutos} opcoes={opcoes.map(item => ({ valor: item, rotulo: `${item} min` }))} />
      <button ref={principal} type="button" className="ds-botao" data-tipo="primario" onClick={() => { setRegistrada(false); sessao.comecar(); }}>{respirar ? 'Começar a respirar' : 'Começar a meditar'}</button>
    </> : <>
      {respirar && !sessao.terminou
        ? <Flor chakra={chakra} fase={fase} passo={fase === 'inspirar' ? ritmo.inspirar : ritmo.soltar} />
        : <Tempo chakra={chakra} parte={sessao.terminou ? 1 : sessao.passados / total} />}
      {sessao.terminou ? <p className="chak-guia" role="status">Terminou. Fique um instante antes de seguir.</p>
        : respirar ? <p className="chak-guia" aria-live="polite"><strong>{fase === 'inspirar' ? 'Inspire' : 'Solte'}</strong> <span aria-hidden="true">{resta}</span></p>
        : <p key={linhaDaMeditacao(total, roteiro.length, sessao.passados)} className="chak-guia" data-linha aria-live="polite">{roteiro[linhaDaMeditacao(total, roteiro.length, sessao.passados)]}</p>}
      {!sessao.terminou && <p className="chak-nota chak-conta">Faltam {relogio(Math.ceil(total - sessao.passados))}</p>}
      <div className="chak-acoes">
        {sessao.terminou && !registrada && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => { aoRegistrar(minutos); setRegistrada(true); }}>Anotar que pratiquei</button>}
        <button ref={principal} type="button" className="ds-botao" data-tipo="secundario" onClick={sessao.parar}>{sessao.terminou ? 'Voltar' : 'Parar'}</button>
      </div>
      {sessao.terminou && registrada && <p className="chak-nota" role="status">Anotado no histórico.</p>}
    </>}
  </section>;
}

function Poses({ chakra }: { chakra: ChakraId }) {
  // A de iniciante primeiro, quando houver.
  const poses = POSES[chakra].map(id => YOGA_POSES.find(pose => pose.id === id)!).filter(Boolean)
    .sort((a, b) => Number(b.level === 'Iniciante') - Number(a.level === 'Iniciante'));
  return <section className="chak-pratica" aria-label="Yoga">
    <p className="chak-nota">A ficha de cada postura, em Treinos, traz o nível e os cuidados.</p>
    <ul className="chak-poses">
      {poses.map(pose => <li key={pose.id}><Link to={`/treinos?source=yoga&exercise=${pose.id}`}>
        <strong>{pose.namePt}</strong><small>{pose.nameSanskrit} · {pose.level}</small>
      </Link></li>)}
    </ul>
  </section>;
}

function NosCiclos({ chakra }: { chakra: ChakraId }) {
  const nome = chakraPorId(chakra)!.nome;
  const jaEsta = useAppStore(state => state.habits.some(habit => !habit.parentId && habit.sourceRefId === refDoCiclo(chakra) && !habit.recurrenceConfig.until));
  const criar = () => useAppStore.getState().addHabit({
    title: `Prática do chakra ${nome}`, sourceRefId: refDoCiclo(chakra), areaId: 'area-espiritualidade', subareaId: 'sub-espiritualidade-meditacao', elementId: 'agua',
    recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] }, plannedPoints: DEFAULT_SCORES.CICLO.plannedPoints, plannedTimeMinutes: 0,
  });
  return <section className="ds-moldura chak-nos-ciclos" aria-labelledby="pratica-ciclo">
    <h2 id="pratica-ciclo" className="ds-titulo-ornado">Nos Ciclos</h2>
    {jaEsta ? <p className="chak-nota" role="status">“Prática do chakra {nome}” está nos Ciclos. <Link className="chak-elo-texto" to="/ciclos">Abrir Ciclos</Link></p> : <>
      <p className="chak-nota">Cria um ciclo diário comum; a frequência você muda nos Ciclos. Concluir segue a regra de qualquer ciclo.</p>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={criar}>Colocar nos Ciclos</button>
    </>}
  </section>;
}

/** A tela de práticas de um chakra. Praticar não dá pontos, e anotar é escolha da pessoa. */
export function Praticas({ chakra, aoVoltar }: { chakra: ChakraId; aoVoltar: () => void }) {
  const { nome, tema } = chakraPorId(chakra)!;
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => { titulo.current?.focus(); window.scrollTo({ top: 0 }); }, [chakra]);
  const registrar = (pratica: TipoDePratica) => (minutos: number) => {
    const agora = new Date();
    useAppStore.getState().registrarPraticaDosChakras({ id: crypto.randomUUID(), tipo: 'pratica', dia: chaveDoDia(agora), feitaEm: agora.toISOString(), chakra, pratica, minutos });
  };
  const [modo, setModo] = useState<TipoDePratica | 'yoga'>('respiracao');
  const [andando, setAndando] = useState(false);
  const tipos = Object.keys(PRATICAS) as TipoDePratica[];
  return <div className="chak-cuidar" data-andando={andando || undefined} style={{ '--chak-cor': chakraPorId(chakra)!.cor } as CSSProperties}>
    {!andando && <>
      <button type="button" className="ds-elo chak-voltar" onClick={aoVoltar}><ArrowLeft size={16} aria-hidden="true" />Chakras</button>
      <header>
        <Rosacea chakra={chakra} estado="em-fluxo" />
        <div><h1 ref={titulo} tabIndex={-1}>Cuidar do {nome}</h1><p>Práticas sobre {tema}. Escolha uma, ou nenhuma.</p></div>
      </header>
      <div className="chak-modos" role="group" aria-label="Escolher a prática">
        {([...tipos, 'yoga'] as const).map(tipo => <button key={tipo} type="button" aria-pressed={modo === tipo} onClick={() => setModo(tipo)}>{tipo === 'yoga' ? 'Yoga' : PRATICAS[tipo]}</button>)}
      </div>
    </>}
    {modo === 'yoga' ? <Poses chakra={chakra} /> : <Guiada key={`${chakra}-${modo}`} chakra={chakra} pratica={modo} aoRegistrar={registrar(modo)} aoAndar={setAndando} />}
    {!andando && <NosCiclos chakra={chakra} />}
  </div>;
}
