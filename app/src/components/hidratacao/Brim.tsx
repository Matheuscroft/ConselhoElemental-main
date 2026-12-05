/** The water logger, after the Scrolltide "Brim": a raymarched glass, a ruler at the water line, shortcuts and a carousel. */
import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type FormEvent, type KeyboardEvent, type PointerEvent, type ReactNode, type SetStateAction } from 'react';
import { Check, ChevronsUpDown, Droplet, Hourglass, PencilLine, SlidersHorizontal, Undo2, X } from 'lucide-react';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { ajustarVolume, atalhosDe, formaDe, type Forma } from '@/lib/hidratacao/brim';
import { LIMITES, type Recipiente } from '@/lib/hidratacao/meta';
import { fracaoNaTela, miniaturas, superficieDe, telaDe } from './palco-agua';
import { Recipiente3D, type RecipienteHandle } from './Recipiente3D';
import { cenaDe, criarVidro } from './vidro-gl';

const numero = (valor: number) => Math.round(valor).toLocaleString('pt-BR');
const chaveDe = (item: Recipiente) => `${item.tipo}-${item.volumeMl}`;
const DRENAR_MS = 950;

interface Props {
  recipientes: Recipiente[];
  total: number;
  alvo: number;
  inicialId?: string;
  alcancada: string;
  onFechar: () => void;
  onAjustes: () => void;
  /** Records the drink; false when it was refused. */
  onAdicionar: (recipiente: Recipiente, volume: number) => boolean;
  onDesfazer: () => void;
}

export function Brim({ recipientes, total, alvo, inicialId, alcancada, onFechar, onAjustes, onAdicionar, onDesfazer }: Props) {
  const [escolhido, setEscolhido] = useState(inicialId);
  const recipiente = recipientes.find(item => item.id === escolhido) ?? recipientes[0];
  const capacidade = recipiente?.volumeMl ?? 0;
  const [volume, setVolume] = useState(capacidade);
  const [digitando, setDigitando] = useState(false);
  const [bebendo, setBebendo] = useState(false);
  const [registrado, setRegistrado] = useState<number | null>(null);
  const [dono, setDono] = useState(recipiente?.id);
  // A new vessel starts full; set during render so the first frame already agrees.
  if (dono !== recipiente?.id) { setDono(recipiente?.id); setVolume(capacidade); setDigitando(false); setBebendo(false); }

  useEffect(() => {
    if (!bebendo) return undefined;
    const fim = window.setTimeout(() => setBebendo(false), DRENAR_MS);
    return () => window.clearTimeout(fim);
  }, [bebendo]);
  useEffect(() => {
    if (registrado === null) return undefined;
    const fim = window.setTimeout(() => setRegistrado(null), 6000);
    return () => window.clearTimeout(fim);
  }, [registrado, total]);

  const reduzido = useMotionPreference();
  const thumbs = useThumbs(recipientes);
  const hoje = useContagem(total, reduzido);
  const carrossel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const lista = carrossel.current;
    const ativo = lista?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (lista && ativo) lista.scrollTo({ left: ativo.offsetLeft - (lista.clientWidth - ativo.offsetWidth) / 2, behavior: reduzido ? 'auto' : 'smooth' });
  }, [recipiente?.id, reduzido]);

  const topo = <div className="brim-topo">
    <button type="button" className="brim-redondo" aria-label="Registros, recipientes e meta" onClick={onAjustes}><SlidersHorizontal size={17} aria-hidden="true" /></button>
    <h1 className="sr-only">Hidratação</h1>
    <button type="button" className="brim-redondo" aria-label="Fechar" onClick={onFechar}><X size={18} aria-hidden="true" /></button>
  </div>;
  if (!recipiente) return <div className="brim">{topo}<p className="brim-vazio">Todos os recipientes estão escondidos. Mostre um deles em Registros, recipientes e meta.</p></div>;

  const atalhos = atalhosDe(capacidade);
  const livre = !atalhos.includes(volume);
  const falta = Math.max(0, alvo - total);
  const adicionar = () => {
    if (!onAdicionar(recipiente, volume)) return;
    setRegistrado(volume);
    setBebendo(true);
    setDigitando(false);
    navigator.vibrate?.(14);
  };

  return <div className="brim">
    {topo}
    <p className="brim-nome" key={recipiente.id}>{recipiente.nome}</p>

    <Palco forma={formaDe(recipiente)} chave={recipiente.id} capacidade={capacidade} volume={volume} bebendo={bebendo} reduzido={reduzido} onVolume={setVolume}>
      <p className="brim-fatos">
        <span><Droplet size={13} aria-hidden="true" className="brim-gota" /><strong>{alvo ? Math.round(volume / alvo * 100) : 0}%</strong> da meta</span>
        <span><Hourglass size={12} aria-hidden="true" />{falta ? <>faltam <strong>{numero(falta)}</strong> ml</> : <strong>meta alcançada</strong>}</span>
      </p>
    </Palco>

    <div className="brim-atalhos" role="group" aria-label="Volume">
      {digitando && <Digitar capacidade={capacidade} onUsar={valor => { setVolume(valor); setDigitando(false); }} />}
      {atalhos.map(valor => <button key={valor} type="button" aria-pressed={volume === valor} onClick={() => { setVolume(valor); setDigitando(false); }}>{numero(valor)} ml</button>)}
      <button type="button" aria-pressed={livre} aria-expanded={digitando} onClick={() => setDigitando(aberto => !aberto)}>
        {livre ? <>{numero(volume)} ml <PencilLine size={12} aria-hidden="true" /></> : 'Outro'}
      </button>
    </div>

    <p className="brim-legenda" id="brim-escolha">Escolha o recipiente</p>
    <div className="brim-carrossel" ref={carrossel} role="radiogroup" aria-labelledby="brim-escolha">
      {recipientes.map(item => <button key={item.id} type="button" role="radio" aria-checked={item.id === recipiente.id}
        aria-label={`${item.nome}, ${numero(item.volumeMl)} ml`} onClick={() => setEscolhido(item.id)}>
        {thumbs ? <img className="brim-mini" src={thumbs[chaveDe(item)]} alt="" /> : <Recipiente3D forma={formaDe(item)} fracao={.7} miniatura />}
        <span>{item.nome}</span>
      </button>)}
    </div>

    <button type="button" className="brim-adicionar" onClick={adicionar} disabled={bebendo}>
      {bebendo ? <><Check size={18} aria-hidden="true" />Registrado</> : `Adicionar ${numero(volume)} ml`}
    </button>

    <div className="brim-hoje">
      <p><strong>Hoje</strong> <b>{numero(hoje)}</b> <span>/ {numero(alvo)} ml</span></p>
      <span className="brim-barra" aria-hidden="true"><i style={{ transform: `scaleX(${alvo ? Math.min(1, total / alvo) : 0})` }} /></span>
      {registrado !== null && <button type="button" className="brim-desfazer" onClick={() => { onDesfazer(); setRegistrado(null); }}><Undo2 size={13} aria-hidden="true" />Desfazer</button>}
    </div>
    <p className="brim-meta" aria-live="polite">{alcancada}</p>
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

function useThumbs(recipientes: Recipiente[]) {
  const chaves = recipientes.map(chaveDe).join('|');
  const [thumbs, setThumbs] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    // After the first paint: compiling the shader must not delay the screen.
    const depois = window.setTimeout(() => setThumbs(miniaturas(recipientes.map(item => ({ chave: chaveDe(item), forma: formaDe(item) })))), 60);
    return () => window.clearTimeout(depois);
  }, [chaves]); // eslint-disable-line react-hooks/exhaustive-deps
  return thumbs;
}

interface PalcoProps {
  forma: Forma; chave: string; capacidade: number; volume: number; bebendo: boolean; reduzido: boolean;
  onVolume: Dispatch<SetStateAction<number>>; children: ReactNode;
}

/** The counter, the glass and the ruler move together, frame by frame, with no React re-render. */
function Palco({ forma, chave, capacidade, volume, bebendo, reduzido, onVolume, children }: PalcoProps) {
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
        motor.current.desenhar(cena, { nivel: superficieDe(forma, n), onda: estado.onda, jato, tempo: performance.now() / 1000, cheio: n });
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
  }, [chave, volume, capacidade, bebendo, reduzido, medida.largura, medida.altura, semGl, balanco]); // eslint-disable-line react-hooks/exhaustive-deps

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
      {semGl ? <Recipiente3D ref={svg} key={chave} forma={forma} /> : <canvas ref={tela} className="brim-tela-gl" aria-hidden="true" />}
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
    <button type="submit">Usar</button>
  </form>;
}
