/** The drink logger, after the Scrolltide "Brim": a raymarched glass, a ruler at the water line, shortcuts and a carousel of drinks. */
import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type FormEvent, type KeyboardEvent, type PointerEvent, type ReactNode, type SetStateAction } from 'react';
import { Check, ChevronsUpDown, Coffee, Droplet, Flame, PencilLine, SlidersHorizontal, Undo2, X } from 'lucide-react';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { BEBIDAS, bebidaDe, formaDaBebida, hidratacaoDe, rotuloDoModo, type Liquido, type Modo } from '@/lib/hidratacao/bebidas';
import { ajustarVolume, atalhosDe, formaDe, type Forma } from '@/lib/hidratacao/brim';
import { LIMITES, type Recipiente } from '@/lib/hidratacao/meta';
import { fracaoNaTela, miniaturas, superficieDe, telaDe } from './palco-agua';
import { Recipiente3D, type RecipienteHandle } from './Recipiente3D';
import { cenaDe, criarVidro } from './vidro-gl';

const numero = (valor: number) => Math.round(valor).toLocaleString('pt-BR');
const DRENAR_MS = 950;
/* With every vessel hidden, water still has a glass. */
const COPO_LIVRE: Recipiente = { id: '', nome: 'Copo', tipo: 'copo', volumeMl: 500, padrao: true, arquivado: false };

export interface Gole { drinkId: string; volumeMl: number; mode: Modo; vesselId?: string }

interface Props {
  recipientes: Recipiente[];
  total: number;
  alvo: number;
  /** The last drink of the day opens the screen again. */
  inicial?: { drinkId?: string; vesselId?: string; mode?: string };
  alcancada: string;
  onFechar: () => void;
  onAjustes: () => void;
  onMeta: () => void;
  /** Records the drink; false when it was refused. */
  onAdicionar: (gole: Gole) => boolean;
  onDesfazer: () => void;
}

export function Brim({ recipientes, total, alvo, inicial, alcancada, onFechar, onAjustes, onMeta, onAdicionar, onDesfazer }: Props) {
  const [bebidaId, setBebidaId] = useState(() => bebidaDe(inicial?.drinkId).id);
  const [vasoId, setVasoId] = useState(inicial?.vesselId);
  const [modos, setModos] = useState<Record<string, Modo>>(() => {
    const ultima = bebidaDe(inicial?.drinkId);
    return ultima.modos.includes(inicial?.mode as Modo) ? { [ultima.id]: inicial!.mode as Modo } : {};
  });
  const bebida = bebidaDe(bebidaId);
  // The card of a family reopens the flavour last picked.
  const [sabores, setSabores] = useState<Record<string, string>>(() => bebida.familia ? { [bebida.familia]: bebida.id } : {});
  const cartoes = BEBIDAS.filter((item, i) => !item.familia || BEBIDAS.findIndex(outra => outra.familia === item.familia) === i)
    .map(item => item.familia ? bebidaDe(sabores[item.familia] ?? item.id) : item);
  const irmas = bebida.familia ? BEBIDAS.filter(item => item.familia === bebida.familia) : [];
  const escolherSabor = (id: string) => { setSabores(atual => ({ ...atual, [bebida.familia!]: id })); setBebidaId(id); };
  const agua = bebida.id === 'agua';
  const vaso = recipientes.find(item => item.id === vasoId) ?? recipientes[0] ?? COPO_LIVRE;
  const modo = modos[bebida.id] ?? bebida.modoPadrao;
  const volumes = bebida.volumes ?? atalhosDe(vaso.volumeMl);
  const capacidade = volumes[volumes.length - 1];
  const padrao = agua ? capacidade : volumes[1];
  const chave = agua ? `agua:${vaso.id}` : bebida.id;
  const [volume, setVolume] = useState(padrao);
  const [digitando, setDigitando] = useState(false);
  const [bebendo, setBebendo] = useState(false);
  const [registrado, setRegistrado] = useState(false);
  const [dono, setDono] = useState(`${chave}:${capacidade}`);
  // A new drink or vessel starts poured; set during render so the first frame already agrees.
  if (dono !== `${chave}:${capacidade}`) { setDono(`${chave}:${capacidade}`); setVolume(padrao); setDigitando(false); setBebendo(false); }

  useEffect(() => {
    if (!bebendo) return undefined;
    const fim = window.setTimeout(() => setBebendo(false), DRENAR_MS);
    return () => window.clearTimeout(fim);
  }, [bebendo]);
  useEffect(() => {
    if (!registrado) return undefined;
    const fim = window.setTimeout(() => setRegistrado(false), 6000);
    return () => window.clearTimeout(fim);
  }, [registrado, total]);

  const reduzido = useMotionPreference();
  const thumbs = useThumbs();
  const hoje = useContagem(total, reduzido);
  const carrossel = useRef<HTMLDivElement>(null);
  const prateleira = useRef<HTMLDivElement>(null);
  useEffect(() => {
    for (const lista of [carrossel.current, prateleira.current]) {
      const ativo = lista?.querySelector<HTMLElement>('[aria-checked="true"]');
      if (lista && ativo) lista.scrollTo({ left: ativo.offsetLeft - (lista.clientWidth - ativo.offsetWidth) / 2, behavior: reduzido ? 'auto' : 'smooth' });
    }
  }, [bebida.id, vaso.id, reduzido]);

  const livre = !volumes.includes(volume);
  const falta = Math.max(0, alvo - total);
  const adicionar = () => {
    if (!onAdicionar({ drinkId: bebida.id, volumeMl: volume, mode: modo, vesselId: agua ? vaso.id || undefined : undefined })) return;
    setRegistrado(true);
    setBebendo(true);
    setDigitando(false);
    navigator.vibrate?.(14);
  };

  return <div className="brim" data-modo={modo}>
    <div className="brim-topo">
      <button type="button" className="brim-redondo" aria-label="Histórico, recipientes e meta" onClick={onAjustes}><SlidersHorizontal size={17} aria-hidden="true" /></button>
      <h1 className="sr-only">Hidratação</h1>
      <div className="brim-modos brim-fichas ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Temperatura">
        {bebida.modos.map(item => <button key={item} type="button" role="radio" aria-checked={item === modo}
          onClick={() => setModos(atual => ({ ...atual, [bebida.id]: item }))}>{rotuloDoModo(item, bebida)}</button>)}
      </div>
      <button type="button" className="brim-redondo" aria-label="Fechar" onClick={onFechar}><X size={18} aria-hidden="true" /></button>
    </div>
    <div className="brim-hoje">
      <button type="button" className="brim-meta-botao" onClick={onMeta} aria-label={`Hoje ${numero(total)} de ${numero(alvo)} ml. Mudar a meta`}>
        <b>{numero(hoje)}</b> <span>/ {numero(alvo)} ml</span><PencilLine size={14} aria-hidden="true" />
      </button>
      <span className="brim-barra" aria-hidden="true"><i style={{ transform: `scaleX(${alvo ? Math.min(1, total / alvo) : 0})` }} /></span>
      <div className="brim-situacao">
        <span>{falta > 0 ? `Hoje, faltam ${numero(falta)} ml` : 'Hoje'}</span>
        {registrado && <button type="button" className="brim-desfazer" onClick={() => { onDesfazer(); setRegistrado(false); }}><Undo2 size={13} aria-hidden="true" />Desfazer</button>}
      </div>
    </div>
    <p className="brim-meta" aria-live="polite">{alcancada}</p>
    <p className="brim-nome" key={bebida.id}>{bebida.nome}</p>
    {agua && recipientes.length > 0 && <div className="brim-vasos brim-fichas ds-fichas ds-fichas--linha" ref={prateleira} role="radiogroup" aria-label="Recipiente">
      {recipientes.map(item => <button key={item.id} type="button" role="radio" aria-checked={item.id === vaso.id}
        aria-label={`${item.nome}, ${numero(item.volumeMl)} ml`} onClick={() => setVasoId(item.id)}>{item.nome}</button>)}
    </div>}

    {irmas.length > 0 && <div className="brim-vasos brim-fichas ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Sabor">
      {irmas.map(item => <button key={item.id} type="button" role="radio" aria-checked={item.id === bebida.id} onClick={() => escolherSabor(item.id)}>{item.sabor}</button>)}
    </div>}

    <Palco forma={formaDaBebida(bebida, vaso)} chave={chave} liquido={bebida.liquido} gelo={modo === 'frio'} vapor={modo === 'quente'}
      capacidade={capacidade} volume={volume} bebendo={bebendo} reduzido={reduzido} onVolume={setVolume}>
      <p className="brim-fatos">
        <span><Droplet size={13} aria-hidden="true" className="brim-gota" /><strong>{Math.round(bebida.fator * 100)}%</strong> hidratação</span>
        {bebida.cafeinaPor100 ? <span><Coffee size={12} aria-hidden="true" /><strong>{numero(volume * bebida.cafeinaPor100 / 100)}</strong> mg cafeína</span>
          : bebida.kcalPor100 ? <span><Flame size={12} aria-hidden="true" /><strong>{numero(volume * bebida.kcalPor100 / 100)}</strong> kcal</span>
            : <span>sem cafeína</span>}
        {bebida.fator < 1 && <span>conta <strong>{numero(hidratacaoDe(bebida, volume))}</strong> ml</span>}
      </p>
    </Palco>

    <div className="brim-atalhos brim-fichas ds-fichas ds-fichas--linha" role="group" aria-label="Volume">
      {digitando && <Digitar capacidade={capacidade} onUsar={valor => { setVolume(valor); setDigitando(false); }} />}
      {volumes.map(valor => <button key={valor} type="button" aria-pressed={volume === valor} onClick={() => { setVolume(valor); setDigitando(false); }}>{numero(valor)} ml</button>)}
      <button type="button" aria-pressed={livre} aria-expanded={digitando} onClick={() => setDigitando(aberto => !aberto)}>
        {livre ? <>{numero(volume)} ml <PencilLine size={12} aria-hidden="true" /></> : 'Outro'}
      </button>
    </div>

    <p className="brim-legenda" id="brim-escolha">O que você bebeu?</p>
    <div className="brim-carrossel" ref={carrossel} role="radiogroup" aria-labelledby="brim-escolha">
      {cartoes.map(item => <button key={item.familia ?? item.id} type="button" role="radio" aria-checked={item.id === bebida.id} onClick={() => setBebidaId(item.id)}>
        {thumbs ? <img className="brim-mini" src={thumbs[item.id]} alt="" /> : <Recipiente3D forma={formaDaBebida(item)} fracao={.7} miniatura />}
        <span>{item.familia ?? item.nome}</span>
      </button>)}
    </div>

    <button type="button" className="brim-adicionar ds-botao" data-tipo="primario" onClick={adicionar} disabled={bebendo}>
      {bebendo ? <><Check size={18} aria-hidden="true" />Registrado</> : `Adicionar ${numero(volume)} ml`}
    </button>

  </div>;
}

/** Counts the day's total up (or down) when it changes. */
function useContagem(alvo: number, reduzido: boolean) {
  const [valor, setValor] = useState(alvo);
  const atual = useRef(alvo);
  useEffect(() => {
    const de = atual.current;
    if (de === alvo) return undefined;
    const inicio = performance.now();
    let quadro = requestAnimationFrame(function passo(agora) {
      const t = reduzido ? 1 : Math.min(1, (agora - inicio) / 800);
      atual.current = de + (alvo - de) * (1 - (1 - t) ** 3);
      setValor(atual.current);
      if (t < 1) quadro = requestAnimationFrame(passo);
    });
    return () => cancelAnimationFrame(quadro);
  }, [alvo, reduzido]);
  return valor;
}

function useThumbs() {
  const [thumbs, setThumbs] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    // After the first paint: compiling the shader must not delay the screen.
    const depois = window.setTimeout(() => setThumbs(miniaturas(BEBIDAS.map(item => ({
      chave: item.id, forma: item.forma ?? formaDe({ tipo: 'copo', volumeMl: 250 }), liquido: item.liquido,
    })))), 60);
    return () => window.clearTimeout(depois);
  }, []);
  return thumbs;
}

interface PalcoProps {
  forma: Forma; chave: string; liquido: Liquido; gelo: boolean; vapor: boolean; capacidade: number; volume: number; bebendo: boolean; reduzido: boolean;
  onVolume: Dispatch<SetStateAction<number>>; children: ReactNode;
}

/** The counter, the glass and the ruler move together, frame by frame, with no React re-render. */
function Palco({ forma, chave, liquido, gelo, vapor, capacidade, volume, bebendo, reduzido, onVolume, children }: PalcoProps) {
  const palco = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const svg = useRef<RecipienteHandle>(null);
  const contador = useRef<HTMLSpanElement>(null);
  const pino = useRef<HTMLSpanElement>(null);
  const motor = useRef<ReturnType<typeof criarVidro>>(null);
  const [semGl, setSemGl] = useState(false);
  const [balanco, setBalanco] = useState(0);
  const [medida, setMedida] = useState({ largura: 0, altura: 0 });
  const agua = useRef({ n: 0, v: 0, onda: 0, vOnda: 0, chave: '' });
  const toque = useRef<{ y: number; ativo: boolean } | null>(null);
  const aspecto = medida.altura ? medida.largura / medida.altura : 1;

  useLayoutEffect(() => {
    const alvo = palco.current!;
    const medir = () => setMedida({ largura: alvo.clientWidth, altura: alvo.clientHeight });
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(alvo);
    return () => observador.disconnect();
  }, []);

  useLayoutEffect(() => {
    const canvas = tela.current;
    if (!canvas) return undefined;
    motor.current = criarVidro(canvas);
    if (!motor.current) queueMicrotask(() => setSemGl(true));
    const perdido = (event: Event) => { event.preventDefault(); motor.current = null; setSemGl(true); };
    canvas.addEventListener('webglcontextlost', perdido);
    return () => { canvas.removeEventListener('webglcontextlost', perdido); motor.current?.soltar(); motor.current = null; };
  }, []);

  // A spring for the level and a damped one for the slosh; the loop stops as soon as the water rests.
  useLayoutEffect(() => {
    if (!medida.largura) return undefined;
    const estado = agua.current;
    const cena = cenaDe(forma);
    const alvo = bebendo ? 0 : volume / capacidade;
    if (estado.chave !== chave) Object.assign(estado, { n: 0, v: 0, onda: 0, vOnda: 0, chave });
    const mostrar = (emMovimento: boolean) => {
      const n = Math.min(1, Math.max(0, estado.n));
      const jato = emMovimento ? Math.min(1, Math.max(0, estado.v - .18) * 2.2) : 0;
      if (contador.current) contador.current.textContent = numero(n * capacidade);
      if (pino.current) pino.current.style.top = `${telaDe(forma, n, aspecto) * 100}%`;
      const canvas = tela.current;
      if (motor.current && canvas) {
        // Lighter while moving, sharp at rest.
        const densidade = Math.min(window.devicePixelRatio || 1, emMovimento ? 1.35 : 2);
        const largura = Math.round(medida.largura * densidade);
        const altura = Math.round(medida.altura * densidade);
        if (canvas.width !== largura || canvas.height !== altura) { canvas.width = largura; canvas.height = altura; }
        motor.current.desenhar(cena, { nivel: superficieDe(forma, n), onda: estado.onda, jato, tempo: performance.now() / 1000, cheio: n, liquido, gelo });
      } else svg.current?.pintar(n, estado.onda * 45, jato * .8);
    };
    if (reduzido) { Object.assign(estado, { n: alvo, v: 0, onda: 0, vOnda: 0 }); mostrar(false); return undefined; }
    let quadro = 0;
    let antes = performance.now();
    const passo = (agora: number) => {
      const dt = Math.min(.032, Math.max(.001, (agora - antes) / 1000));
      antes = agora;
      const arrastando = !!toque.current?.ativo;
      const aceleracao = (alvo - estado.n) * (arrastando ? 190 : 46) - estado.v * (arrastando ? 24 : 11.5);
      estado.v += aceleracao * dt;
      estado.n += estado.v * dt;
      estado.vOnda += (-estado.onda * 150 - estado.vOnda * 3.4 + aceleracao * .22) * dt;
      estado.onda = Math.max(-.17, Math.min(.17, estado.onda + estado.vOnda * dt));
      const parado = Math.abs(alvo - estado.n) < .002 && Math.abs(estado.v) < .012 && Math.abs(estado.onda) < .004 && Math.abs(estado.vOnda) < .04;
      if (parado) Object.assign(estado, { n: alvo, v: 0, onda: 0, vOnda: 0 });
      mostrar(!parado);
      if (!parado) quadro = requestAnimationFrame(passo);
    };
    mostrar(true);
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [chave, gelo, volume, capacidade, bebendo, reduzido, medida.largura, medida.altura, semGl, balanco]); // eslint-disable-line react-hooks/exhaustive-deps

  const doPonto = (clientY: number) => {
    const caixa = palco.current!.getBoundingClientRect();
    onVolume(ajustarVolume(fracaoNaTela(forma, (clientY - caixa.top) / caixa.height, aspecto) * capacidade, capacidade));
  };
  const pegar = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    const naRegua = !!(event.target as HTMLElement).closest('.brim-regua');
    toque.current = { y: event.clientY, ativo: naRegua };
    if (naRegua) doPonto(event.clientY);
  };
  const mover = (event: PointerEvent<HTMLDivElement>) => {
    const gesto = toque.current;
    if (!gesto) return;
    if (!gesto.ativo && Math.abs(event.clientY - gesto.y) < 8) return;
    gesto.ativo = true;
    doPonto(event.clientY);
  };
  const soltar = () => {
    // A tap on the glass just makes the water swing.
    if (toque.current && !toque.current.ativo && !reduzido) { agua.current.vOnda += .9; setBalanco(vez => vez + 1); }
    toque.current = null;
  };
  const teclar = (event: KeyboardEvent) => {
    const saltos: Record<string, number> = { ArrowUp: 10, ArrowRight: 10, ArrowDown: -10, ArrowLeft: -10, PageUp: 50, PageDown: -50, Home: -capacidade, End: capacidade };
    if (!(event.key in saltos)) return;
    event.preventDefault();
    onVolume(atual => ajustarVolume(atual + saltos[event.key], capacidade));
  };

  const cheio = medida.largura ? telaDe(forma, 1, aspecto) : .1;
  const vazio = medida.largura ? telaDe(forma, 0, aspecto) : .9;

  return <>
    <p className="brim-volume" aria-hidden="true"><span ref={contador}>0</span><small>ml</small></p>
    {children}
    <div className="brim-palco" ref={palco} onPointerDown={pegar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={() => { toque.current = null; }}>
      {semGl ? <Recipiente3D ref={svg} key={chave} forma={forma} liquido={liquido} /> : <canvas ref={tela} className="brim-tela-gl" aria-hidden="true" />}
      {vapor && !bebendo && <span className="brim-vapor" aria-hidden="true" style={{ top: `calc(${cheio * 100}% - 88px)` }}><i /><i /><i /></span>}
      <div className="brim-regua" role="slider" tabIndex={0} aria-label="Quanto você bebeu" aria-orientation="vertical"
        aria-valuemin={LIMITES.volumeMinMl} aria-valuemax={capacidade} aria-valuenow={Math.round(volume)} aria-valuetext={`${numero(volume)} ml`} onKeyDown={teclar}>
        <span className="brim-tracos" aria-hidden="true" style={{ top: `${cheio * 100}%`, bottom: `${(1 - vazio) * 100}%` }}>
          {Array.from({ length: 21 }, (_, i) => <i key={i} data-longo={i % 5 === 0 ? '' : undefined} />)}
        </span>
        <span className="brim-pino" ref={pino} aria-hidden="true"><ChevronsUpDown size={15} /></span>
      </div>
    </div>
  </>;
}

function Digitar({ capacidade, onUsar }: { capacidade: number; onUsar: (volume: number) => void }) {
  const [texto, setTexto] = useState('');
  const enviar = (event: FormEvent) => { event.preventDefault(); onUsar(Number(texto)); };
  return <form className="brim-digitar" onSubmit={enviar}>
    <label htmlFor="brim-ml">Quanto, em ml</label>
    <input id="brim-ml" required autoFocus type="number" inputMode="numeric" min={LIMITES.volumeMinMl} max={capacidade} step={1} value={texto} onChange={event => setTexto(event.target.value)} />
    <button type="submit" className="ds-botao" data-tipo="secundario" data-curto="">Usar</button>
  </form>;
}
