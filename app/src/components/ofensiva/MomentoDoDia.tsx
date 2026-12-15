import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Contagem } from '@/components/motion/Contagem';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { Mago } from '@/components/personagem/Mago';
import { tocarConquista, tocarToque } from '@/lib/audio';
import { DURATION } from '@/lib/motion/motion';
import type { DiaDaSemana, MomentoDoDia as Momento, ResumoDoDia } from '@/lib/ofensiva/dia';
import { lerPersonagem } from '@/lib/personagem/personagem';
import { useAppStore } from '@/stores/appStore';
import type { CenaDaChama, FaseDaChama } from './chama-cena';
import './momento-do-dia.css';

export interface MomentoDoDiaProps {
  readonly momento: Momento;
  readonly semana: readonly DiaDaSemana[];
  readonly nome: string;
  readonly onFechar: () => void;
}

/** One unit of the timelines: the conjure beat. Every offset below is a multiple of it. */
const U = DURATION.conjure;
/** The card stagger (~0.3 s). The CSS reads the same formula from the same token. */
const PASSO = Math.round(DURATION.settle * 0.72);

/** Resume scene: when the cards start, and when the button shows. */
const CARTOES_EM = Math.round(U * 2.5);
const BOTAO_RESUMO_EM = CARTOES_EM + PASSO * 3 + Math.round(U * 0.8);

/** Ofensiva scene: collapse, ignition, label and week, today drops, text and button. */
const T_COLAPSA = Math.round(U * 0.9);
const T_ACENDE = Math.round(U * 1.9);
const T_ROTULO = T_ACENDE + Math.round(U * 1.2);
const T_HOJE = T_ROTULO + Math.round(U * 0.9);
const T_TEXTO = T_HOJE + Math.round(U * 1.4);

const textoDaOfensiva = (n: number): string => {
  if (n > 0 && n % 7 === 0) return 'Uma semana inteira de chama acesa!';
  if (n >= 2) return 'Que constância! Não deixe a chama apagar.';
  return 'A primeira chama do caminho. Volte amanhã para mantê-la acesa.';
};

const minutosEmTexto = (min: number): string => {
  const m = Math.max(0, Math.round(min));
  if (m >= 60) return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
  return `${m} min`;
};

function Icone({ nome }: { nome: 'raio' | 'check' | 'relogio' | 'conclusao' | 'chama' }) {
  const comum = { viewBox: '0 0 24 24', 'aria-hidden': true, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  switch (nome) {
    case 'raio': return <svg {...comum} fill="currentColor" strokeWidth={1}><path d="M13.5 2 5 13.5h5.5L9.5 22 19 9.5h-5.8z" /></svg>;
    case 'check': return <svg {...comum} strokeWidth={2.4}><circle cx="12" cy="12" r="9" /><path d="m7.8 12.4 3 3 5.4-6" /></svg>;
    case 'relogio': return <svg {...comum}><circle cx="12" cy="12" r="9" /><path d="M12 7v5.2l3.4 2" /></svg>;
    case 'conclusao': return <svg {...comum} strokeWidth={2.2}><path d="M4 12.5 9 17.5 20 6.5" /></svg>;
    default: return <svg {...comum} fill="currentColor" strokeWidth={1}><path d="M12 2c.6 3.6 5.6 6 5.6 11.4A5.6 5.6 0 0 1 12 19a5.6 5.6 0 0 1-5.6-5.6c0-2.6 1.6-3.8 2.2-6 1.2 1 1.8 1.8 2.4 1.6C11.8 7.6 11 5 12 2z" /></svg>;
  }
}

/** Shared gradients and the arch clip, referenced by id from every drawing below. */
function Defs() {
  return (
    <svg className="mdd-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="mdd-ouro" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0b8" />
          <stop offset=".45" stopColor="#e0bd6a" />
          <stop offset="1" stopColor="#9c7428" />
        </linearGradient>
        <linearGradient id="mdd-latao" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f1d58f" />
          <stop offset=".35" stopColor="#c39a45" />
          <stop offset=".65" stopColor="#85601f" />
          <stop offset="1" stopColor="#d4ad5a" />
        </linearGradient>
        <radialGradient id="mdd-brasa" cx=".5" cy=".6" r=".6">
          <stop offset="0" stopColor="#ffd98a" />
          <stop offset=".45" stopColor="#ff7a18" />
          <stop offset="1" stopColor="#8a2a08" />
        </radialGradient>
        <clipPath id="mdd-arco-clip" clipPathUnits="objectBoundingBox">
          <path d="M.08 .9398V.3835C.08 .2556 .3 .1353 .5 .0677C.7 .1353 .92 .2556 .92 .3835V.9398Z" />
        </clipPath>
      </defs>
    </svg>
  );
}

/** The thin brass rule with a diamond in the middle: — ◆ —. */
function Filete({ className }: { className?: string }) {
  return (
    <svg className={`mdd-filete${className ? ` ${className}` : ''}`} viewBox="0 0 160 12" aria-hidden="true">
      <path d="M2 6 64 5.2v1.6Z" />
      <path d="M158 6 96 5.2v1.6Z" />
      <path d="M68 6 70 4.4 72 6 70 7.6ZM88 6 90 4.4 92 6 90 7.6Z" />
      <path d="M80 .8 86.4 6 80 11.2 73.6 6Z" />
    </svg>
  );
}

const PEDRAS = [0, 1, 2, 3, 4, 5, 6];

/** Embers drifting up behind everything: gold dust, slow. */
const POEIRA = Array.from({ length: 18 }, (_, i) => ({
  x: (i * 53 + 11) % 100,
  t: 9 + ((i * 7) % 8),
  d: (i * 5) % 13,
  s: 2 + (i % 3),
}));

/** Flame (SVG): three tongues, layered, with a gold outline. Used while WebGL is off or loading. */
function ChamaSvg({ fase }: { fase: FaseDaChama }) {
  const centro = 'M100 28C106 58 128 78 128 108 128 128 116 142 100 142 84 142 72 128 72 108 72 90 84 80 90 62 94 52 98 44 100 28Z';
  const esq = 'M66 70C70 88 88 100 88 120 88 134 82 142 76 142 66 142 60 130 60 118 60 100 68 88 66 70Z';
  const dir = 'M136 62C132 84 112 98 112 120 112 134 118 142 124 142 134 142 142 130 142 116 142 96 134 84 136 62Z';
  const mini = (k: number, cx: number) => `translate(${cx} 142) scale(${k}) translate(${-cx} -142)`;
  return (
    <svg className="mdd-chama-svg" data-fase={fase} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <linearGradient id="mdd-ch-f" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#b8410f" />
          <stop offset=".5" stopColor="#ff7a1a" />
          <stop offset="1" stopColor="#d9531a" />
        </linearGradient>
        <linearGradient id="mdd-ch-m" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff8a1f" />
          <stop offset="1" stopColor="#ffbb38" />
        </linearGradient>
        <linearGradient id="mdd-ch-i" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ffe9a8" />
          <stop offset="1" stopColor="#fff8e0" />
        </linearGradient>
      </defs>
      <g className="mdd-ch-g mdd-ch-e">
        <path d={esq} fill="url(#mdd-ch-f)" stroke="#e8c26a" strokeWidth="1.3" />
        <path d={esq} transform={mini(0.55, 74)} fill="url(#mdd-ch-m)" />
      </g>
      <g className="mdd-ch-g mdd-ch-d">
        <path d={dir} fill="url(#mdd-ch-f)" stroke="#e8c26a" strokeWidth="1.3" />
        <path d={dir} transform={mini(0.55, 126)} fill="url(#mdd-ch-m)" />
      </g>
      <g className="mdd-ch-g mdd-ch-c">
        <path d={centro} fill="url(#mdd-ch-f)" stroke="#f0cf7e" strokeWidth="1.5" />
        <path d={centro} transform={mini(0.66, 100)} fill="url(#mdd-ch-m)" />
        <path d={centro} transform={mini(0.34, 100)} fill="url(#mdd-ch-i)" />
      </g>
    </svg>
  );
}

/** The brass brazier: crowned cup, laurels, rune ring on the ground. Smoke when out. */
function Braseiro() {
  const folhas = PEDRAS.slice(0, 5).map((i) => {
    const a = (200 + i * 17) * (Math.PI / 180);
    const x = 100 + Math.cos(a) * 46, y = 118 + Math.sin(a) * 34;
    return <ellipse key={i} cx={x} cy={y} rx="2.2" ry="5.4" transform={`rotate(${(a * 180) / Math.PI + 90} ${x} ${y})`} />;
  });
  return (
    <svg className="mdd-braseiro" viewBox="0 0 200 200" aria-hidden="true">
      <ellipse className="mdd-anel" cx="100" cy="186" rx="78" ry="10" />
      <ellipse className="mdd-anel mdd-anel-2" cx="100" cy="186" rx="64" ry="7.6" />
      <g className="mdd-louros-b" fill="url(#mdd-ouro)">
        <g>{folhas}</g>
        <g transform="translate(200 0) scale(-1 1)">{folhas}</g>
      </g>
      <path className="mdd-br-pe" d="M72 192C86 184 114 184 128 192v3H72Z" fill="url(#mdd-latao)" />
      <path className="mdd-br-haste" d="M94 168h12l2 17H92Z" fill="url(#mdd-latao)" />
      <path className="mdd-br-taca" d="M64 138h72c-1 16-14 26-28 30H92C78 164 65 154 64 138Z" fill="url(#mdd-latao)" />
      <path className="mdd-br-filete" d="M70 143h60c-3 10-12 17-22 20H92c-10-3-19-10-22-20Z" fill="none" stroke="#f6dc9a" strokeWidth=".8" opacity=".7" />
      <ellipse className="mdd-br-brasa" cx="100" cy="138" rx="32" ry="4.6" fill="url(#mdd-brasa)" />
      <path className="mdd-br-coroa" d="M66 139 70 128 78 135 85 124 92 134 100 122 108 134 115 124 122 135 130 128 134 139Z" fill="url(#mdd-ouro)" />
      <path className="mdd-br-aro" d="M62 139h76" stroke="#f6dc9a" strokeWidth="2.2" strokeLinecap="round" />
      <path className="mdd-pavio" d="M100 140v-9" />
      <circle className="mdd-pavio-brasa" cx="100" cy="130" r="1.8" />
      <path className="mdd-fumaca" d="M100 128C93 114 108 106 100 92 94 80 106 74 101 58" />
      <path className="mdd-fumaca mdd-fumaca-2" d="M101 126C108 116 95 108 102 98" />
    </svg>
  );
}

/** The flame: a WebGL canvas when it can, the SVG when it cannot (or when motion is reduced). */
function Chama({ fase, ignicao, reduzido }: { fase: FaseDaChama; ignicao: boolean; reduzido: boolean }) {
  const palco = useRef<HTMLDivElement>(null);
  const cena = useRef<CenaDaChama | null>(null);
  const faseRef = useRef(fase);
  const [modo, setModo] = useState<'svg' | 'webgl'>('svg');

  useEffect(() => { faseRef.current = fase; cena.current?.mudar(fase); }, [fase]);

  useEffect(() => {
    if (reduzido) return;
    const no = palco.current;
    if (!no) return;
    let vivo = true, quadro = 0;
    let criada: CenaDaChama | null = null;
    const laco = (agora: number) => { criada?.desenhar(agora); quadro = requestAnimationFrame(laco); };
    const parar = () => { cancelAnimationFrame(quadro); quadro = 0; };
    const seguir = () => { if (!document.hidden && !quadro && criada) quadro = requestAnimationFrame(laco); else if (document.hidden) parar(); };
    import('./chama-cena').then(({ criarCenaDaChama }) => {
      if (!vivo) return;
      criada = criarCenaDaChama({ palco: no, fase: faseRef.current, ignicao, aoPerder: () => { parar(); criada?.dispose(); criada = null; cena.current = null; setModo('svg'); } });
      if (!criada) return;
      cena.current = criada;
      setModo('webgl');
      seguir();
    }).catch(() => {});
    document.addEventListener('visibilitychange', seguir);
    return () => {
      vivo = false;
      parar();
      document.removeEventListener('visibilitychange', seguir);
      criada?.dispose();
      cena.current = null;
    };
  }, [reduzido, ignicao]);

  return (
    <div ref={palco} className="mdd-chama" data-modo={modo} data-fase={fase}>
      <ChamaSvg fase={fase} />
    </div>
  );
}

/** The mage's bust inside a double gold gothic arch, or a seal with the flame when there is no character yet. */
function Figura({ nome }: { nome: string }) {
  const personagem = useAppStore((s) => s.user.personagem);
  const mago = lerPersonagem(personagem);
  return (
    <div className="mdd-mago-moldura">
      <div className="mdd-retrato">
        {mago
          ? <Mago escolhas={mago} quadro="busto" rotulo={`${nome ? `${nome}, ` : ''}seu mago`} />
          : <span className="mdd-selo" aria-hidden="true"><Icone nome="chama" /></span>}
      </div>
      <svg className="mdd-arco" viewBox="0 0 100 133" aria-hidden="true">
        <path d="M3 130V52C3 33 27 14 50 3c23 11 47 30 47 49v78Z" fill="none" stroke="url(#mdd-ouro)" strokeWidth="1.8" />
        <path d="M8 125V51C8 34 30 18 50 9c20 9 42 25 42 42v74Z" fill="none" stroke="url(#mdd-ouro)" strokeWidth=".8" />
        <path d="M50 -1.6 54 2.6 50 6.8 46 2.6Z" fill="url(#mdd-ouro)" />
        <path d="M3 47 5.6 52 3 57 .4 52ZM97 47l2.6 5-2.6 5-2.6-5Z" fill="url(#mdd-ouro)" />
        <path d="M3 121c-5 0-7-4-5-8M97 121c5 0 7-4 5-8" fill="none" stroke="url(#mdd-ouro)" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M12 127.5h76" stroke="url(#mdd-ouro)" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/** Gold dust and four-point sparks, bursting from the portrait and drifting up. */
const FAISCAS = Array.from({ length: 28 }, (_, i) => {
  const ang = (i / 28) * Math.PI * 2 + (i % 3) * 0.3;
  const forca = 110 + ((i * 37) % 100);
  return {
    x: Math.round(Math.cos(ang) * forca * 1.2),
    y: Math.round(Math.sin(ang) * forca * 0.9 - 50),
    cor: ['#f3dc9a', '#ffd27a', '#fff3cf', '#e0b85a'][i % 4],
    atraso: i % 5,
    estrela: i % 3 === 0,
  };
});

function Cartao({ indice, rotulo, cor, icone, children, revelado }: { indice: number; rotulo: string; cor: string; icone: 'raio' | 'check' | 'relogio' | 'conclusao'; children: ReactNode; revelado: boolean }) {
  return (
    <div className="mdd-cartao ds-pane" data-revelado={revelado || undefined} style={{ '--i': indice, '--cor': cor } as CSSProperties}>
      <span className="mdd-cartao-esmalte">
        <span className="mdd-cartao-icone"><Icone nome={icone} /></span>
        <span className="mdd-cartao-valor">{children}</span>
        <span className="mdd-cartao-aba">{rotulo}</span>
      </span>
    </div>
  );
}

function CenaResumo({ resumo, nome, reduzido, onContinuar }: { resumo: ResumoDoDia; nome: string; reduzido: boolean; onContinuar: () => void }) {
  const [reveladas, setReveladas] = useState(reduzido ? 3 : 0);
  const [botao, setBotao] = useState(reduzido);
  const botaoRef = useRef<HTMLButtonElement>(null);
  const tempo = resumo.minutos > 0;

  useEffect(() => {
    if (reduzido) return;
    const ids = [0, 1, 2].map((i) => window.setTimeout(() => { setReveladas(i + 1); tocarToque(); }, CARTOES_EM + i * PASSO));
    ids.push(window.setTimeout(() => setBotao(true), BOTAO_RESUMO_EM));
    return () => ids.forEach(window.clearTimeout);
  }, [reduzido]);

  useEffect(() => { if (botao) botaoRef.current?.focus(); }, [botao]);

  const valor = (i: number, real: number) => (reveladas > i ? real : 0);
  const num = (v: number) => (Number.isInteger(v) ? String(Math.round(v)) : v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }));

  return (
    <section className="mdd-cena mdd-resumo" data-reduzido={reduzido || undefined}>
      {!reduzido && <div className="mdd-faixa" aria-hidden="true" />}
      {!reduzido && (
        <div className="mdd-faiscas" aria-hidden="true">
          {FAISCAS.map((c, i) => (
            <i key={i} data-estrela={c.estrela || undefined} style={{ '--x': `${c.x}px`, '--y': `${c.y}px`, '--c': c.cor, '--a': c.atraso } as CSSProperties} />
          ))}
        </div>
      )}
      <div className="mdd-miolo">
        <div className="mdd-topo">
          <div className="mdd-mago-palco"><Figura nome={nome} /></div>
          <h2 id="mdd-titulo-resumo" className="mdd-titulo">Dia fechado!</h2>
          <Filete className="mdd-titulo-filete" />
          <p className="mdd-sub">Tudo o que era de hoje, feito</p>
        </div>
        <div className="mdd-cartoes">
          <Cartao indice={0} rotulo="XP do dia" cor="#9a6a1a" icone="raio" revelado={reveladas > 0}>
            <Contagem valor={valor(0, resumo.xp)} formatar={num} />
          </Cartao>
          <Cartao indice={1} rotulo="Rituais" cor="#2f5f9e" icone="check" revelado={reveladas > 1}>
            <Contagem valor={valor(1, resumo.feitos)} formatar={(v) => String(Math.round(v))} />
            <small>/{resumo.previstos}</small>
          </Cartao>
          {tempo
            ? <Cartao indice={2} rotulo="Tempo" cor="#5f3f99" icone="relogio" revelado={reveladas > 2}>
                <Contagem valor={valor(2, resumo.minutos)} formatar={minutosEmTexto} />
              </Cartao>
            : <Cartao indice={2} rotulo="Conclusões" cor="#5f3f99" icone="conclusao" revelado={reveladas > 2}>
                <Contagem valor={valor(2, resumo.conclusoes)} formatar={(v) => String(Math.round(v))} />
              </Cartao>}
        </div>
      </div>
      <div className="mdd-rodape" data-visivel={botao || undefined}>
        <button ref={botaoRef} type="button" className="ds-botao" data-tipo="primario" tabIndex={botao ? 0 : -1} onClick={onContinuar}>Continuar</button>
      </div>
    </section>
  );
}

/** Wreath of laurel leaves hugging a medallion. */
function Louros() {
  const folhas = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const a = (100 + i * 19) * (Math.PI / 180);
    const x = 30 + Math.cos(a) * 25, y = 30 + Math.sin(a) * 25;
    return <ellipse key={i} cx={x} cy={y} rx="2.3" ry="5" transform={`rotate(${(a * 180) / Math.PI + 90} ${x} ${y})`} />;
  });
  return (
    <svg className="mdd-louros" viewBox="0 0 60 60" aria-hidden="true">
      <g fill="url(#mdd-ouro)">{folhas}<g transform="translate(60 0) scale(-1 1)">{folhas}</g></g>
    </svg>
  );
}

/** The week's reward seal: a small brass chest, closed. Visual only. */
function Bau() {
  return (
    <svg className="mdd-bau" viewBox="0 0 36 30" aria-hidden="true">
      <path d="M4 13h28v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" fill="url(#mdd-latao)" />
      <path d="M4 13C4 6 9 2 18 2s14 4 14 11Z" fill="url(#mdd-latao)" />
      <path d="M11 3v26M25 3v26" stroke="#4a3412" strokeWidth="2" opacity=".55" />
      <path d="M4 13h28" stroke="#f6dc9a" strokeWidth="1" opacity=".8" />
      <path d="M18 11l3.2 3.4v4.2h-6.4v-4.2Z" fill="url(#mdd-ouro)" stroke="#4a3412" strokeWidth=".6" />
    </svg>
  );
}

/** Where each day sits in its run of done days is read from the neighbours: a gold thread joins done days. */
const FAISCAS_HOJE = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ a: i * 51 + 12, d: 22 + (i % 3) * 7 }));

function CenaOfensiva({ de, para, acendeu, semana, nome, reduzido, onFechar }: {
  de: number; para: number; acendeu: boolean; semana: readonly DiaDaSemana[]; nome: string; reduzido: boolean; onFechar: () => void;
}) {
  const estatico = reduzido;
  const [numero, setNumero] = useState(acendeu && !estatico ? de : para);
  const [fase, setFase] = useState<FaseDaChama>(acendeu && !estatico ? 'apagada' : 'acesa');
  const [rotulo, setRotulo] = useState(estatico);
  const [hoje, setHoje] = useState(estatico || !acendeu);
  const [texto, setTexto] = useState(estatico);
  const [flash, setFlash] = useState(false);
  const botaoRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (estatico) return;
    const ids: number[] = [];
    const em = (ms: number, fn: () => void) => ids.push(window.setTimeout(fn, ms));
    if (acendeu) {
      em(T_COLAPSA, () => setFase('colapsa'));
      em(T_ACENDE, () => { setFase('acesa'); setNumero(para); setFlash(true); tocarConquista(); });
    } else {
      em(Math.round(U * 0.4), () => setNumero(para));
    }
    em(acendeu ? T_ROTULO : Math.round(U * 1.2), () => setRotulo(true));
    em(acendeu ? T_HOJE : Math.round(U * 1.8), () => { setHoje(true); if (!acendeu) tocarConquista(); });
    em(acendeu ? T_TEXTO : Math.round(U * 3), () => setTexto(true));
    return () => ids.forEach(window.clearTimeout);
  }, [estatico, acendeu, para]);

  useEffect(() => { if (texto) botaoRef.current?.focus(); }, [texto]);

  // Today always counts here: the moment exists because today did.
  const dias = semana.map((d) => ({ ...d, feito: d.feito || d.hoje }));
  const plural = para === 1 ? 'dia de ofensiva' : 'dias de ofensiva';
  const visivel = (i: number) => {
    const d = dias[i];
    return d.feito && (!(d.hoje && acendeu) || hoje);
  };

  return (
    <section className="mdd-cena mdd-ofensiva" data-reduzido={estatico || undefined} data-acendeu={acendeu || undefined}>
      <div className="mdd-miolo">
        <div className="mdd-chama-bloco" data-fase={fase} data-ign={acendeu || undefined}>
          <span className="mdd-halo" aria-hidden="true" />
          <Braseiro />
          <Chama fase={fase} ignicao={acendeu} reduzido={estatico} />
          {flash && <span className="mdd-flash" aria-hidden="true" />}
        </div>
        <h2 id="mdd-titulo-ofensiva" className="mdd-numero-bloco">
          <span className="mdd-numero-linha">
            <Filete className="mdd-numero-filete" />
            <span className="mdd-numero" data-acesa={numero === para && fase === 'acesa' ? '' : undefined} data-apagada={fase !== 'acesa' ? '' : undefined}>
              <Contagem valor={numero} />
            </span>
            <Filete className="mdd-numero-filete mdd-numero-filete-d" />
          </span>
          <span className="mdd-numero-rotulo" data-visivel={rotulo || undefined}>{plural}</span>
        </h2>
        <ol className="mdd-semana" aria-label="Semana" data-visivel={rotulo || undefined}>
          {dias.map((d, i) => {
            const entrando = d.hoje && acendeu;
            const feito = visivel(i);
            const eloE = feito && i > 0 && visivel(i - 1);
            const eloD = feito && i < dias.length - 1 && visivel(i + 1);
            const ultimo = i === dias.length - 1;
            return (
              <li key={d.chave} className="mdd-dia" data-hoje={d.hoje || undefined} data-feito={d.feito || undefined} data-futuro={d.futuro || undefined}
                data-entrou={entrando && hoje ? '' : undefined} aria-label={`${d.rotulo}${d.hoje ? ', hoje' : ''}${d.feito ? ', feito' : ''}`}>
                {ultimo && <Bau />}
                <span className="mdd-elo mdd-elo-e" data-on={eloE || undefined} />
                <span className="mdd-elo mdd-elo-d" data-on={eloD || undefined} />
                <span className="mdd-medalhao" data-feito={feito || undefined} data-cai={entrando ? (hoje ? 'acende' : 'espera') : undefined}>
                  <svg viewBox="0 0 44 48" aria-hidden="true">
                    <path className="mdd-med-latao" d="M22 2 41 13v22L22 46 3 35V13Z" fill="url(#mdd-latao)" />
                    <path className="mdd-med-filete" d="M22 7 36.5 15.5v17L22 41 7.5 32.5v-17Z" fill="none" />
                    <path className="mdd-med-brasa" d="M22 9.5 34.3 16.7v14.6L22 38.5 9.7 31.3V16.7Z" fill="url(#mdd-brasa)" />
                  </svg>
                  <b className="mdd-inicial" aria-hidden="true">{d.rotulo.slice(0, 1).toLocaleUpperCase('pt-BR')}</b>
                  {d.hoje && feito && !acendeu && <Louros />}
                  {entrando && hoje && (
                    <span className="mdd-faiscas-dia" aria-hidden="true">
                      {FAISCAS_HOJE.map((f, k) => <i key={k} style={{ '--ang': `${f.a}deg`, '--dist': `${f.d}px` } as CSSProperties} />)}
                    </span>
                  )}
                </span>
                <span className="mdd-dia-rotulo">{d.rotulo}</span>
              </li>
            );
          })}
        </ol>
        <p className="mdd-texto" data-visivel={texto || undefined}>{textoDaOfensiva(para)}</p>
      </div>
      <div className="mdd-rodape" data-visivel={texto || undefined}>
        <button ref={botaoRef} type="button" className="ds-botao" data-tipo="primario" tabIndex={texto ? 0 : -1} onClick={onFechar}>
          {nome.trim() ? `Vai, ${nome.trim()}!` : 'Continuar'}
        </button>
      </div>
    </section>
  );
}

export function MomentoDoDia({ momento, semana, nome, onFechar }: MomentoDoDiaProps) {
  const reduzido = useMotionPreference();
  const [cena, setCena] = useState<'resumo' | 'ofensiva'>(momento.tipo === 'fechado' ? 'resumo' : 'ofensiva');
  const [anuncio, setAnuncio] = useState('');
  const raiz = useRef<HTMLDivElement>(null);
  const idResumo = 'mdd-titulo-resumo', idOfensiva = 'mdd-titulo-ofensiva';

  const total = momento.tipo === 'fechado' ? momento.ofensiva : momento.para;
  const frase = cena === 'resumo' && momento.tipo === 'fechado'
    ? `Dia fechado: ${momento.resumo.xp} XP, ${momento.resumo.feitos} de ${momento.resumo.previstos} rituais`
    : `Ofensiva de ${total} ${total === 1 ? 'dia' : 'dias'}`;

  // The text lands a beat after the region exists, so screen readers announce it.
  useEffect(() => {
    const id = window.setTimeout(() => setAnuncio(frase), DURATION.press);
    return () => window.clearTimeout(id);
  }, [frase]);

  useEffect(() => { raiz.current?.focus(); }, []);

  const fechar = useCallback(() => onFechar(), [onFechar]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); fechar(); } };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [fechar]);

  // Only one thing can take focus, so Tab stays on it.
  const aoTeclar = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const botao = raiz.current?.querySelector<HTMLButtonElement>('button:not([tabindex="-1"])');
    (botao ?? raiz.current)?.focus();
  };

  return (
    <div ref={raiz} className="mdd" data-reduzido={reduzido || undefined} role="dialog" aria-modal="true" aria-labelledby={cena === 'resumo' ? idResumo : idOfensiva} tabIndex={-1} onKeyDown={aoTeclar}>
      <div className="mdd-sr" aria-live="polite" role="status">{anuncio}</div>
      <Defs />
      <div className="mdd-fundo" aria-hidden="true" />
      <div className="mdd-poeira" aria-hidden="true">
        {POEIRA.map((m, i) => <i key={i} style={{ '--x': `${m.x}%`, '--t': m.t, '--d': m.d, '--s': `${m.s}px` } as CSSProperties} />)}
      </div>
      {cena === 'resumo' && momento.tipo === 'fechado' && (
        <CenaResumo key="resumo" resumo={momento.resumo} nome={nome} reduzido={reduzido} onContinuar={() => setCena('ofensiva')} />
      )}
      {cena === 'ofensiva' && (
        <CenaOfensiva
          key="ofensiva"
          de={momento.tipo === 'acesa' ? momento.de : momento.ofensiva - 1}
          para={total}
          acendeu={momento.tipo === 'acesa' || momento.acendeu}
          semana={semana}
          nome={nome}
          reduzido={reduzido}
          onFechar={onFechar}
        />
      )}
    </div>
  );
}

export default MomentoDoDia;
