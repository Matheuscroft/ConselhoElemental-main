/** The drink logger, after the Scrolltide "Brim": the vessel in glass, a ruler to drag the level, shortcuts and a carousel. */
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronsUpDown, Droplet, PencilLine, SlidersHorizontal, X } from 'lucide-react';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { ajustarVolume, alturaCheia, alturaDoNivel, atalhosDe, formaDe } from '@/lib/hidratacao/brim';
import { LIMITES, type Recipiente } from '@/lib/hidratacao/meta';
import { Recipiente3D, type RecipienteHandle } from './Recipiente3D';

const numero = (valor: number) => valor.toLocaleString('pt-BR');

interface Props {
  recipientes: Recipiente[];
  total: number;
  alvo: number;
  inicialId?: string;
  voltarPara: string;
  onAjustes: () => void;
  onAdicionar: (recipiente: Recipiente, volume: number) => void;
}

export function Brim({ recipientes, total, alvo, inicialId, voltarPara, onAjustes, onAdicionar }: Props) {
  const reduzido = useMotionPreference();
  const [escolhido, setEscolhido] = useState(inicialId);
  const recipiente = recipientes.find(item => item.id === escolhido) ?? recipientes[0];
  const capacidade = recipiente?.volumeMl ?? 0;
  const [volume, setVolume] = useState(capacidade);
  const [digitando, setDigitando] = useState(false);
  const [dono, setDono] = useState(recipiente?.id);
  // A new vessel starts full; set during render so the first frame already agrees.
  if (dono !== recipiente?.id) { setDono(recipiente?.id); setVolume(capacidade); setDigitando(false); }

  const vidro = useRef<RecipienteHandle>(null);
  const contador = useRef<HTMLSpanElement>(null);
  const pino = useRef<HTMLSpanElement>(null);
  const regua = useRef<HTMLDivElement>(null);
  const agua = useRef({ n: 0, v: 0, onda: 0, vOnda: 0, id: recipiente?.id });

  const forma = recipiente ? formaDe(recipiente) : null;

  // A spring for the level and a damped one for the slosh; the loop stops as soon as the water rests.
  useLayoutEffect(() => {
    if (!recipiente || !forma) return undefined;
    const estado = agua.current;
    const alvoNivel = volume / capacidade;
    if (estado.id !== recipiente.id) Object.assign(estado, { n: 0, v: 0, onda: 0, vOnda: 0, id: recipiente.id });
    const mostrar = () => {
      vidro.current?.pintar(estado.n, estado.onda, Math.min(.8, Math.max(0, estado.v - .15) * 1.6));
      if (contador.current) contador.current.textContent = numero(Math.round(Math.max(0, estado.n) * capacidade));
      if (pino.current) pino.current.style.bottom = `${alturaDoNivel(forma.perfil, estado.n) / alturaCheia(forma.perfil) * 100}%`;
    };
    if (reduzido) { Object.assign(estado, { n: alvoNivel, v: 0, onda: 0, vOnda: 0 }); mostrar(); return undefined; }
    let quadro = 0;
    let antes = performance.now();
    const passo = (agora: number) => {
      const dt = Math.min(.032, (agora - antes) / 1000);
      antes = agora;
      const aceleracao = (alvoNivel - estado.n) * 70 - estado.v * 14;
      estado.v += aceleracao * dt;
      estado.n += estado.v * dt;
      estado.vOnda += (-estado.onda * 160 - estado.vOnda * 4.2 + aceleracao * 9) * dt;
      estado.onda = Math.max(-9, Math.min(9, estado.onda + estado.vOnda * dt));
      const parado = Math.abs(alvoNivel - estado.n) < .002 && Math.abs(estado.v) < .01 && Math.abs(estado.onda) < .12 && Math.abs(estado.vOnda) < 1.5;
      if (parado) Object.assign(estado, { n: alvoNivel, v: 0, onda: 0, vOnda: 0 });
      mostrar();
      if (!parado) quadro = requestAnimationFrame(passo);
    };
    mostrar();
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [recipiente?.id, volume, capacidade, reduzido]); // eslint-disable-line react-hooks/exhaustive-deps

  const carrossel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const lista = carrossel.current;
    const ativo = lista?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (lista && ativo) lista.scrollTo({ left: ativo.offsetLeft - (lista.clientWidth - ativo.offsetWidth) / 2, behavior: reduzido ? 'auto' : 'smooth' });
  }, [recipiente?.id, reduzido]);

  if (!recipiente || !forma) return <p className="hidra-vazio">Todos os recipientes estão escondidos. Mostre um deles em Recipientes.</p>;

  const mudar = (valor: number) => setVolume(ajustarVolume(valor, capacidade));
  const arrastar = (event: PointerEvent<HTMLDivElement>) => {
    if (event.type === 'pointerdown') event.currentTarget.setPointerCapture(event.pointerId);
    else if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const caixa = regua.current!.getBoundingClientRect();
    mudar((caixa.bottom - event.clientY) / caixa.height * capacidade);
  };
  const teclar = (event: KeyboardEvent) => {
    const saltos: Record<string, number> = { ArrowUp: 10, ArrowRight: 10, ArrowDown: -10, ArrowLeft: -10, PageUp: 50, PageDown: -50, Home: -capacidade, End: capacidade };
    if (!(event.key in saltos)) return;
    event.preventDefault();
    setVolume(atual => ajustarVolume(atual + saltos[event.key], capacidade));
  };
  const atalhos = atalhosDe(capacidade);
  const livre = !atalhos.includes(volume);
  const parte = alvo ? Math.round(volume / alvo * 100) : 0;
  const falta = Math.max(0, alvo - total);

  return <div className="brim">
    <div className="brim-topo">
      <button type="button" className="brim-redondo" aria-label="Recipientes e meta" onClick={onAjustes}><SlidersHorizontal size={18} aria-hidden="true" /></button>
      <p className="brim-nome" key={recipiente.id}>{recipiente.nome}</p>
      <Link className="brim-redondo" to={voltarPara} aria-label="Voltar para Nutrição"><X size={18} aria-hidden="true" /></Link>
    </div>

    <p className="brim-volume" aria-hidden="true"><span ref={contador} /><small>ml</small></p>
    <p className="brim-fatos"><Droplet size={13} aria-hidden="true" /><span><strong>+{parte}%</strong> da meta</span><span>{falta ? <>faltam <strong>{numero(falta)}</strong> ml</> : 'meta alcançada'}</span></p>

    <div className="brim-palco">
      <Recipiente3D ref={vidro} key={recipiente.id} forma={forma} />
      <div className="brim-regua" ref={regua} role="slider" tabIndex={0} aria-label="Quanto você bebeu" aria-orientation="vertical"
        aria-valuemin={LIMITES.volumeMinMl} aria-valuemax={capacidade} aria-valuenow={volume} aria-valuetext={`${numero(volume)} ml`}
        onPointerDown={arrastar} onPointerMove={arrastar} onKeyDown={teclar}>
        <span className="brim-tracos" aria-hidden="true" />
        <span className="brim-pino" ref={pino} aria-hidden="true"><ChevronsUpDown size={16} /></span>
      </div>
    </div>

    <div className="brim-atalhos" role="group" aria-label="Volume">
      {atalhos.map(valor => <button key={valor} type="button" aria-pressed={volume === valor} onClick={() => { setVolume(valor); setDigitando(false); }}>{numero(valor)} ml</button>)}
      <button type="button" aria-pressed={livre} aria-expanded={digitando} onClick={() => setDigitando(aberto => !aberto)}>
        {livre ? <>{numero(volume)} ml <PencilLine size={13} aria-hidden="true" /></> : 'Outro'}
      </button>
    </div>
    {digitando && <Digitar capacidade={capacidade} onUsar={valor => { setVolume(valor); setDigitando(false); }} />}

    <p className="brim-legenda" id="brim-escolha">Escolha o recipiente</p>
    <div className="brim-carrossel" ref={carrossel} role="radiogroup" aria-labelledby="brim-escolha">
      {recipientes.map(item => <button key={item.id} type="button" role="radio" aria-checked={item.id === recipiente.id}
        aria-label={`${item.nome}, ${numero(item.volumeMl)} ml`} onClick={() => setEscolhido(item.id)}>
        <Recipiente3D forma={formaDe(item)} fracao={.7} miniatura /><span>{item.nome}</span>
      </button>)}
    </div>

    <button type="button" className="elemental-action brim-adicionar" onClick={() => onAdicionar(recipiente, volume)}>Adicionar {numero(volume)} ml</button>
  </div>;
}

function Digitar({ capacidade, onUsar }: { capacidade: number; onUsar: (volume: number) => void }) {
  const [texto, setTexto] = useState('');
  const enviar = (event: FormEvent) => { event.preventDefault(); onUsar(Number(texto)); };
  return <form className="brim-digitar" onSubmit={enviar}>
    <label htmlFor="brim-ml">Quanto, em ml</label>
    <input id="brim-ml" required autoFocus type="number" inputMode="numeric" min={LIMITES.volumeMinMl} max={capacidade} step={1} value={texto} onChange={event => setTexto(event.target.value)} />
    <button type="submit" className="ds-botao" data-tipo="secundario">Usar</button>
  </form>;
}
