import './foco.css';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent, PointerEvent } from 'react';
import { Check, ChevronDown, MoreHorizontal, Pause, Play, SkipBack, X } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ELEMENTS, formatDuration, formatTime } from '@/constants';
import { dispararHaptico } from '@/lib/audio/haptico';
import { lerPreferencias } from '@/lib/audio/preferencias';
import { falta, fracaoDaAmpulheta, horaDoFim } from '@/lib/foco/ampulheta';
import { DURATION } from '@/lib/motion/motion';
import type { ElementId } from '@/types';
import { AmpulhetaViva, useGiro } from './AmpulhetaViva';
import { celebrarFoco } from './FocoCelebracao';
import { alemDaMeta, anuncioDoMarco, fracaoDoPlano, marcoAlcancado, segundosDoRelogio, segundosDoRotulo } from './foco-tempo';

/** Um ciclo com etapas, uma por vez, na mesma tela. */
export interface EtapasDoFoco {
  ciclo: string; atual: number; feitas: readonly boolean[]; proxima?: string; notas?: readonly string[]; tempoTotal: number;
  aoVoltar?: () => void; aoFinalizar: () => void; aoCancelar: () => void;
}

export interface FocoTimerProps {
  title: string;
  element: ElementId;
  time: string;
  running: boolean;
  plannedLabel?: string;
  effortLabel?: string;
  /** Uma linha curta embaixo do título: o tópico, o livro, o que for da vez. */
  detalhe?: string;
  /** Exact seconds, when the owner has them; otherwise they are read from `time`. */
  elapsedSeconds?: number;
  /** The plan in minutes, when the owner has it; otherwise it is read from `plannedLabel`. */
  plannedMinutes?: number;
  etapas?: EtapasDoFoco;
  onToggle: () => void;
  /** May answer `false` when the completion was not recorded, so nothing is celebrated. */
  onComplete: () => void | boolean;
  /** Shrinks the focus screen to the floating bar. Escape does the same through the dialog. */
  onMinimize?: () => void;
  /** Turn off the closing seal when the owner already shows a celebration of its own. */
  celebrar?: boolean;
}

/** Holding the bar for this long completes the session: long enough that a stray touch never does. */
const SEGURAR_MS = DURATION.conjure * 2;
/** A press shorter than this reads as a tap, which only teaches the gesture. */
const TOQUE_MS = DURATION.settle;
/** Até aqui a sessão acabou de começar: a ampulheta entra virando. */
const ACABOU_DE_COMECAR = 4;
/** Preferência do aparelho: o relógio mostra o que passou ou o que falta. */
const CHAVE_DO_RELOGIO = 'foco-relogio';
const lerRelogio = () => { try { return localStorage.getItem(CHAVE_DO_RELOGIO) === 'falta'; } catch { return false; } };

function vibrar(padrao: number[]) {
  try { if (lerPreferencias().haptico) dispararHaptico(padrao); } catch { /* no haptics here */ }
}

/** Um algarismo: o novo sobe, o antigo sai por cima. Só o que muda se mexe. */
function Digito({ valor }: { valor: string }) {
  const [par, setPar] = useState<{ valor: string; antes: string | null }>({ valor, antes: null });
  if (par.valor !== valor) setPar({ valor, antes: par.valor });
  return <span className="foco-digito"><span key={valor} className="foco-digito-entra" data-parado={par.antes === null || undefined}>{valor}</span>{par.antes !== null && <span key={`-${par.antes}`} className="foco-digito-sai">{par.antes}</span>}</span>;
}
function Digitos({ time }: { time: string }) {
  const simbolos = time.split('');
  // Keyed from the right, so an hour appearing does not remount the minutes.
  return <span className="foco-digitos" aria-hidden="true">{simbolos.map((simbolo, i) => simbolo === ':' ? <span key={simbolos.length - i} className="foco-doispontos">:</span> : <Digito key={simbolos.length - i} valor={simbolo} />)}</span>;
}

/**
 * A tela de foco: a ampulheta do elemento é o tempo que se vê, e o relógio embaixo é o tempo que se lê. It is
 * presentation only. Time, pause, completion and reward stay with the owner and arrive as props.
 *
 * It expects to fill the box it is given (the dialog styled by `.foco-dialog`). Escape and the close of that dialog are
 * its way to minimise; the owner keeps the clock running either way.
 */
export function FocoTimer({
  title, element, time, running, plannedLabel, effortLabel, detalhe, elapsedSeconds, plannedMinutes, etapas,
  onToggle, onComplete, onMinimize, celebrar = true,
}: FocoTimerProps) {
  const palco = useRef<HTMLDivElement>(null), botaoPausar = useRef<HTMLButtonElement>(null), barra = useRef<HTMLButtonElement>(null), segurado = useRef(0);
  const [dica, setDica] = useState(0), [anuncio, setAnuncio] = useState(''), [rajada, setRajada] = useState({ n: 0, forca: 1 }), [segurando, setSegurando] = useState(false);
  const [contaRegressiva, setContaRegressiva] = useState(lerRelogio);

  const decorrido = elapsedSeconds ?? segundosDoRelogio(time);
  const planejado = plannedMinutes && plannedMinutes > 0 ? Math.round(plannedMinutes * 60) : segundosDoRotulo(plannedLabel);
  const fracao = fracaoDoPlano(decorrido, planejado), marco = planejado ? marcoAlcancado(fracao) : 0, meta = marco >= 4, alem = alemDaMeta(decorrido, planejado);
  const rotuloDoPlano = plannedLabel ?? (planejado ? formatDuration(planejado / 60) : undefined), volta = planejado ? 0 : Math.floor(decorrido / 600);
  const [acabouDeComecar] = useState(decorrido <= ACABOU_DE_COMECAR);
  const estourar = (forca: number) => setRajada(anterior => ({ n: anterior.n + 1, forca }));

  // A mark reached while watching is a small event; one already behind us when the screen opens is not.
  const [visto, setVisto] = useState({ marco, etapa: etapas?.atual ?? 0 });
  if (marco !== visto.marco || (etapas?.atual ?? 0) !== visto.etapa) {
    const mesmaEtapa = (etapas?.atual ?? 0) === visto.etapa;
    setVisto({ marco, etapa: etapas?.atual ?? 0 });
    if (!mesmaEtapa) setAnuncio(`Etapa ${(etapas?.atual ?? 0) + 1}: ${title}`);
    else if (marco > visto.marco) { setAnuncio(anuncioDoMarco(marco, rotuloDoPlano)); estourar(marco >= 4 ? 1.5 : .9); }
  }
  const sentido = useRef(marco);
  useEffect(() => { if (marco > sentido.current) vibrar(marco >= 4 ? [14, 50, 14] : [10]); sentido.current = marco; }, [marco]);

  // The latest props for the hold gesture, which outlives the render it started in.
  const ultimo = useRef({ element, title, decorrido, onComplete, celebrar });
  useEffect(() => { ultimo.current = { element, title, decorrido, onComplete, celebrar }; });

  // Focus lands on the main control, and the dialog gives it back to whatever opened the screen.
  useEffect(() => { botaoPausar.current?.focus({ preventScroll: true }); }, []);

  // Keep the screen awake while a session runs. Best effort: a refusal is not an error.
  useEffect(() => {
    if (!running || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    let sentinela: WakeLockSentinel | null = null;
    let ativo = true;
    const pedir = async () => {
      try {
        const obtida = await navigator.wakeLock.request('screen');
        if (ativo) sentinela = obtida; else void obtida.release().catch(() => undefined);
      } catch { /* the device or the battery said no */ }
    };
    const aoVoltar = () => { if (document.visibilityState === 'visible' && (!sentinela || sentinela.released)) void pedir(); };
    void pedir();
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      ativo = false;
      document.removeEventListener('visibilitychange', aoVoltar);
      void sentinela?.release().catch(() => undefined);
    };
  }, [running]);

  const gesto = useRef({ ativo: false, inicio: 0, quadro: 0, feito: false });
  useEffect(() => () => cancelAnimationFrame(gesto.current.quadro), []);

  const preencher = (valor: number) => { segurado.current = valor; barra.current?.style.setProperty('--seg', valor.toFixed(3)); };

  const concluir = () => {
    if (gesto.current.feito) return;
    gesto.current.feito = true;
    const { element: el, title: titulo, decorrido: total, onComplete: terminar, celebrar: festejar } = ultimo.current;
    vibrar([12, 40, 18]);
    const resultado = terminar();
    if (festejar && resultado !== false) celebrarFoco({ elemento: el, titulo, segundos: total });
    // If the owner kept the screen open, the bar must work again.
    window.setTimeout(() => { gesto.current.feito = false; preencher(0); }, DURATION.conjure);
  };

  const comecarASegurar = (evento: PointerEvent<HTMLButtonElement>) => {
    if (evento.button !== 0 || gesto.current.feito || gesto.current.ativo) return;
    evento.currentTarget.setPointerCapture?.(evento.pointerId);
    gesto.current.ativo = true;
    gesto.current.inicio = performance.now();
    setSegurando(true);
    vibrar([6]);
    const passo = (agora: number) => {
      if (!gesto.current.ativo) return;
      const progresso = (agora - gesto.current.inicio) / SEGURAR_MS;
      preencher(Math.min(1, progresso));
      if (progresso >= 1) {
        gesto.current.ativo = false;
        setSegurando(false);
        concluir();
        return;
      }
      gesto.current.quadro = requestAnimationFrame(passo);
    };
    gesto.current.quadro = requestAnimationFrame(passo);
  };

  const soltar = () => {
    if (!gesto.current.ativo) return;
    gesto.current.ativo = false;
    cancelAnimationFrame(gesto.current.quadro);
    setSegurando(false);
    preencher(0);
    if (performance.now() - gesto.current.inicio < TOQUE_MS) setDica((n) => n + 1);
  };

  // A click that is not the end of a press (a key, a switch, a screen reader) is a deliberate command.
  const aoAtivar = (evento: MouseEvent<HTMLButtonElement>) => { if (evento.detail === 0) concluir(); };

  const alternar = () => { vibrar([8]); onToggle(); };
  const { giro, maos } = useGiro(() => { estourar(.8); vibrar([6]); });
  const trocarRelogio = () => setContaRegressiva(antes => { try { localStorage.setItem(CHAVE_DO_RELOGIO, antes ? 'passou' : 'falta'); } catch { /* fica só nesta tela */ } return !antes; });

  const regressivo = contaRegressiva && !!planejado && !meta, mostrado = regressivo ? formatTime(falta(decorrido, planejado)) : time;
  const legenda = !planejado ? (running ? 'Foco livre' : 'Pausado')
    : meta ? `${rotuloDoPlano} cumpridos${alem > 0 ? `\u00a0· +${formatTime(alem)}` : ''}`
      : `${regressivo ? 'para completar' : 'de'} ${rotuloDoPlano}\u00a0· ${running ? `termina às ${horaDoFim(decorrido, planejado, new Date())}` : 'pausado'}`;
  const sub = [detalhe, effortLabel && `Esforço: ${effortLabel}`].filter(Boolean).join(' · ');

  return <div className="foco" data-element={element} data-running={running} data-meta={meta} data-etapas={etapas ? '' : undefined}
    style={{ '--foco-cor': `var(--element-${element})`, '--foco-aura': `var(--aura-${element}, var(--element-${element}))` } as CSSProperties}>
    <div className="foco-fundo" aria-hidden="true"><span className="foco-luz" />
      <AmpulhetaViva elemento={element} fracao={fracaoDaAmpulheta(decorrido, planejado)} correndo={running} cumprido={meta} palco={palco} segurar={segurado} giro={giro} rajada={rajada} viradas={volta + (etapas?.atual ?? 0)} entraVirando={acabouDeComecar} />
    </div>

    <header className="foco-topo">
      {onMinimize ? <button type="button" className="foco-icone" onClick={onMinimize} aria-label={etapas ? 'Sair da execução' : 'Minimizar cronômetro'}>{etapas ? <X size={22} aria-hidden="true" /> : <ChevronDown size={24} aria-hidden="true" />}</button> : <span />}
      <div className="foco-nome">{etapas && <p className="foco-ciclo">{etapas.ciclo}</p>}<h3 className="foco-titulo">{title}</h3>{sub && <p className="foco-meta">{sub}</p>}</div>
      {etapas ? <DropdownMenu><DropdownMenuTrigger className="foco-icone" aria-label="Mais opções da execução"><MoreHorizontal size={22} aria-hidden="true" /></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="foco-menu elemental-system"><DropdownMenuItem onSelect={etapas.aoFinalizar}><Check size={18} aria-hidden="true" />Finalizar ciclo</DropdownMenuItem><DropdownMenuItem onSelect={etapas.aoCancelar}><X size={18} aria-hidden="true" />Cancelar execução</DropdownMenuItem></DropdownMenuContent></DropdownMenu> : <span />}
      {etapas && <p className="foco-etapas" role="img" aria-label={`Etapa ${etapas.atual + 1} de ${etapas.feitas.length}. ${etapas.feitas.filter(Boolean).length} feitas.`}>{etapas.feitas.map((feita, i) => <i key={i} data-feita={feita || undefined} data-atual={i === etapas.atual || undefined} />)}</p>}
    </header>

    <div ref={palco} className="foco-palco"><button type="button" className="foco-toque" aria-label={`Sentir a energia de ${ELEMENTS[element].name}`} {...maos} /></div>

    <div className="foco-leitura">
      <div className="foco-relogio">
        <div className="foco-tempo" role="timer" aria-label={`Tempo decorrido: ${time}`} aria-live="off" data-longo={mostrado.length > 5}><Digitos time={mostrado} /></div>
        {!!planejado && !meta && <button type="button" className="foco-trocar" onClick={trocarRelogio} aria-label={regressivo ? 'Mostrar o tempo que passou' : 'Mostrar o tempo que falta'} />}
      </div>
      <p className="foco-legenda">{legenda}</p>
      {etapas && <p className="foco-proxima">{etapas.proxima ? <>Depois: <b>{etapas.proxima}</b></> : 'Última etapa'} · {formatTime(etapas.tempoTotal)} no total</p>}
      {!!etapas?.notas?.length && <p className="foco-proxima">{etapas.notas.join(' · ')}</p>}
    </div>

    <div className="foco-comandos">
      {etapas?.aoVoltar && <button type="button" className="foco-icone" onClick={etapas.aoVoltar} aria-label="Voltar uma etapa"><SkipBack size={20} aria-hidden="true" /></button>}
      <button ref={botaoPausar} type="button" className="foco-pausar" data-pausado={!running} onClick={alternar}>
        <span key={String(running)} className="foco-pausar-icone" aria-hidden="true">{running ? <Pause size={26} fill="currentColor" strokeWidth={0} /> : <Play size={26} fill="currentColor" strokeWidth={0} />}</span>
        <span className="sr-only">{running ? 'Pausar' : 'Retomar'}</span>
      </button>
      {etapas ? <button type="button" className="ds-botao foco-etapa-feita" data-tipo="primario" onClick={() => { vibrar([12, 30, 12]); onComplete(); }}><Check size={20} aria-hidden="true" />Concluir etapa</button>
        : <button ref={barra} type="button" className="foco-concluir" data-segurando={segurando}
          onPointerDown={comecarASegurar} onPointerUp={soltar} onPointerCancel={soltar} onLostPointerCapture={soltar}
          onContextMenu={(evento) => evento.preventDefault()} onClick={aoAtivar}>
          <span className="foco-concluir-fio" aria-hidden="true" />
          <span className="foco-concluir-texto"><span className="foco-concluir-rotulo">Concluir</span><small key={dica} className={dica ? 'foco-dica' : undefined}>Segure para concluir</small></span>
        </button>}
    </div>
    <p className="foco-nota">Pode bloquear a tela: o tempo continua contando.</p>
    <p className="sr-only" role="status">{anuncio}</p>
  </div>;
}
