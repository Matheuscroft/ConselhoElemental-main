import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Contagem } from '@/components/motion/Contagem';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { Mago } from '@/components/personagem/Mago';
import { tocarConquista, tocarToque } from '@/lib/audio';
import { DURATION } from '@/lib/motion/motion';
import type { DiaDaSemana, MomentoDoDia as Momento, ResumoDoDia } from '@/lib/ofensiva/dia';
import { lerPersonagem } from '@/lib/personagem/personagem';
import { useAppStore } from '@/stores/appStore';
import { DIAS_DO_BAU, diaDoBau, faltamParaOBau, type BauAberto, type ItemDaEstante } from '@/lib/ofensiva/reliquias';
import type { Lugar } from '@/components/reliquias/bau-cena';
import { CenaBau } from './CenaBau';
import type { CenaDaChama, FaseDaChama } from './chama-cena';
import './momento-do-dia.css';

export interface MomentoDoDiaProps {
  readonly momento: Momento;
  readonly semana: readonly DiaDaSemana[];
  readonly nome: string;
  /** The chest that opens with this moment, and the shelf with its relic already there. */
  readonly bau?: BauAberto | null;
  readonly estante?: readonly ItemDaEstante[];
  readonly onFechar: () => void;
}

/** One unit of the timelines: the conjure beat. Every offset below is a multiple of it. */
const U = DURATION.conjure;
/** The card stagger (~0.3 s). The CSS reads the same formula from the same token. */
const PASSO = Math.round(DURATION.settle * 0.72);

/** Resume scene: when the cards start, and when the button shows. */
const CARTOES_EM = Math.round(U * 2.5);
const BOTAO_RESUMO_EM = CARTOES_EM + PASSO * 3 + Math.round(U * 0.8);

/** Ofensiva scene: the embers gather, the flame lights, the week arrives. */
const T_COLAPSA = Math.round(U * 0.7);
const T_ACENDE = T_COLAPSA + Math.round(DURATION.settle * 1.7);
const T_ROTULO = T_ACENDE + Math.round(U * 0.9);
/** The week: the light starts running along the chain, one day per step. The CSS reads the same two from the tokens. */
const CORRE_EM = DURATION.settle;
const PASSO_DIA = Math.round(DURATION.press * 1.1);
/** The ember's flight from the flame to today's medallion, and how many sparks trail it. */
const VOO = Math.round(U * 0.9);
const RASTRO = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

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
        <linearGradient id="mdd-taca" x1=".1" y1="0" x2=".9" y2="1">
          <stop offset="0" stopColor="#f3d994" />
          <stop offset=".3" stopColor="#c59b46" />
          <stop offset=".68" stopColor="#7c581c" />
          <stop offset="1" stopColor="#4e3610" />
        </linearGradient>
        <radialGradient id="mdd-taca-luz" cx=".5" cy="0" r=".85">
          <stop offset="0" stopColor="#ffb04a" stopOpacity=".75" />
          <stop offset=".5" stopColor="#ff7a1c" stopOpacity=".22" />
          <stop offset="1" stopColor="#ff7a1c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mdd-labio" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b98f3f" />
          <stop offset=".3" stopColor="#f6dc9a" />
          <stop offset=".62" stopColor="#d4ad5a" />
          <stop offset="1" stopColor="#85601f" />
        </linearGradient>
        <radialGradient id="mdd-chao" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#ff9a3a" stopOpacity=".34" />
          <stop offset=".55" stopColor="#ff7a1c" stopOpacity=".1" />
          <stop offset="1" stopColor="#ff7a1c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mdd-ferro" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5d6879" />
          <stop offset=".45" stopColor="#353e4c" />
          <stop offset="1" stopColor="#1f2631" />
        </linearGradient>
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

/** Embers drifting up behind everything: gold dust, slow. */
const POEIRA = Array.from({ length: 18 }, (_, i) => ({
  x: (i * 53 + 11) % 100,
  t: 9 + ((i * 7) % 8),
  d: (i * 5) % 13,
  s: 2 + (i % 3),
}));

/** The drawn flame, one body in three temperatures: the still frame of reduced motion, and the fallback without WebGL. */
function ChamaSvg({ fase }: { fase: FaseDaChama }) {
  return (
    <svg className="mdd-chama-svg" data-fase={fase} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <linearGradient id="mdd-ch-f" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff8420" />
          <stop offset=".5" stopColor="#fb6a17" />
          <stop offset="1" stopColor="#cf2f0e" />
        </linearGradient>
        <linearGradient id="mdd-ch-m" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ffc445" />
          <stop offset="1" stopColor="#ff9a22" />
        </linearGradient>
        <linearGradient id="mdd-ch-i" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#fff6d8" />
          <stop offset="1" stopColor="#ffe084" />
        </linearGradient>
      </defs>
      <path className="mdd-ch-g mdd-ch-e" d="M100 152C82 152 70 146 68 132 66 118 59 108 63 90 66 78 73 70 70 54 81 62 85 72 86 82 90 62 99 44 92 8 108 26 116 48 114 70 119 64 121 56 119 44 131 60 132 78 128 92 138 104 138 116 133 130 130 146 118 152 100 152Z" fill="url(#mdd-ch-f)" />
      <path className="mdd-ch-g mdd-ch-c" d="M100 151C86 151 77 144 77 130 77 113 89 104 93 86 96 74 95 64 97 52 106 68 111 82 113 96 121 106 125 116 123 128 121 143 114 151 100 151Z" fill="url(#mdd-ch-m)" />
      <path className="mdd-ch-g mdd-ch-d" d="M100 150C90 150 85 142 86 131 87 118 97 110 100 92 105 108 115 117 115 131 115 142 110 150 100 150Z" fill="url(#mdd-ch-i)" />
    </svg>
  );
}

const BRASAS = [[76, 139, 7], [88, 142, 8], [101, 143, 9], [114, 142, 8], [125, 139, 6], [94, 137, 7], [109, 137, 7]] as const;

/** What is behind the fire: the rune ring on the ground, the far lip of the bowl and the coals. */
function BraseiroFundo() {
  return (
    <svg className="mdd-braseiro" viewBox="0 0 200 200" aria-hidden="true">
      <ellipse className="mdd-chao" cx="100" cy="189" rx="92" ry="15" fill="url(#mdd-chao)" />
      <ellipse className="mdd-anel" cx="100" cy="189" rx="78" ry="10" />
      <ellipse className="mdd-anel mdd-anel-2" cx="100" cy="189" rx="64" ry="7.6" />
      <ellipse cx="100" cy="138" rx="46" ry="10" fill="url(#mdd-latao)" stroke="#3a2810" strokeWidth=".8" />
      <ellipse cx="100" cy="138.6" rx="41.5" ry="7.8" fill="#140b06" />
      <g className="mdd-carvao">
        {BRASAS.map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.46} />)}
      </g>
      <g className="mdd-br-brasa">
        {BRASAS.map(([x, y, r]) => <ellipse key={x} cx={x} cy={y - 0.6} rx={r * 0.8} ry={r * 0.32} fill="url(#mdd-brasa)" />)}
      </g>
    </svg>
  );
}

const CANELURAS = [-30, -20, -10, 10, 20, 30];

/** What is in front of it: the near lip, the fluted bowl with the sign of fire, the stem and the foot. */
function BraseiroFrente() {
  const taca = 'M54 138A46 10 0 0 0 146 138C144 156 128 168 110 171H90C72 168 56 156 54 138Z';
  return (
    <svg className="mdd-braseiro mdd-braseiro-frente" viewBox="0 0 200 200" aria-hidden="true">
      <path className="mdd-br-traco" d="M70 194C72 187 86 186 92 181H108C114 186 128 187 130 194 118 198 82 198 70 194Z" fill="url(#mdd-latao)" />
      <path d="M74 192.6C90 195.8 110 195.8 126 192.6" fill="none" stroke="#f6dc9a" strokeWidth=".8" opacity=".6" />
      <path className="mdd-br-traco" d="M93 170H107L105 182H95Z" fill="url(#mdd-latao)" />
      <ellipse className="mdd-br-traco" cx="100" cy="176" rx="10" ry="3.6" fill="url(#mdd-ouro)" />
      <path className="mdd-br-traco" d={taca} fill="url(#mdd-taca)" />
      <g fill="none" stroke="#3a2810" strokeWidth="1.1" opacity=".4">
        {CANELURAS.map((x) => <path key={x} d={`M${100 + x * 1.28} 152Q${100 + x * 1.12} 163 ${100 + x * 0.34} 170.4`} />)}
      </g>
      <path d="M57.5 147A46 10 0 0 0 142.5 147" fill="none" stroke="#3a2810" strokeWidth="1" opacity=".5" />
      <path className="mdd-br-sigilo" d="M100 152.6 106.4 163.4H93.6Z" />
      <path className="mdd-br-luz" d={taca} fill="url(#mdd-taca-luz)" />
      <path d="M54 138A46 10 0 0 0 146 138" fill="none" stroke="url(#mdd-labio)" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M56 137.4A44.4 9 0 0 0 144 137.4" fill="none" stroke="#fff0c4" strokeWidth=".9" opacity=".8" />
    </svg>
  );
}

/** The flame: a WebGL canvas when it can, the SVG when it cannot (or when motion is reduced). */
function Chama({ fase, ignicao, reduzido, lancou }: { fase: FaseDaChama; ignicao: boolean; reduzido: boolean; lancou: boolean }) {
  const palco = useRef<HTMLDivElement>(null);
  const cena = useRef<CenaDaChama | null>(null);
  const faseRef = useRef(fase);
  const [modo, setModo] = useState<'svg' | 'webgl'>('svg');

  useEffect(() => { faseRef.current = fase; cena.current?.mudar(fase); }, [fase]);

  useEffect(() => { if (lancou) cena.current?.impulso(); }, [lancou]);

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
      <span className="mdd-halo" />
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

/**
 * The chest over the day it opens. It glows a little more with each day done, shakes on the eve, and says how
 * long is left; when its day is in the next week it waits over the last one shown, pointing on.
 */
function BauDaSemana({ falta, aberto, pronto, coluna, depois }: { falta: number; aberto: boolean; pronto: boolean; coluna: number; depois: boolean }) {
  const perto = (DIAS_DO_BAU - falta) / DIAS_DO_BAU;
  return (
    <span className="mdd-bau" data-aberto={aberto || undefined} data-vespera={falta === 1 || undefined} data-pronto={pronto || undefined} data-lado={coluna < 2 ? 'fim' : 'inicio'} style={{ '--perto': perto } as CSSProperties} aria-hidden="true">
      <img src={`/reliquias/bau-${aberto ? 'aberto' : 'fechado'}.webp`} alt="" draggable={false} />
      {falta > 0 && <small>{falta === 1 ? 'amanhã' : `em ${falta} dias`}{depois ? ' ›' : ''}</small>}
    </span>
  );
}

const FAISCAS_HOJE = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ a: i * 45 + 12, d: 24 + (i % 3) * 8 }));

/** One medallion: cold iron underneath, lit brass over it. Lighting is the second appearing, so nothing is repainted. */
function Medalhao({ letra, hoje }: { letra: string; hoje: boolean }) {
  const corpo = 'M22 2 41 13v22L22 46 3 35V13Z', filete = 'M22 6.4 37 15v18L22 41.6 7 33V15Z', esmalte = 'M22 9.5 34.3 16.7v14.6L22 38.5 9.7 31.3V16.7Z';
  return (
    <>
      <svg className="mdd-med-ferro" viewBox="0 0 44 48" aria-hidden="true">
        <path d={corpo} fill="url(#mdd-ferro)" stroke="#0c1118" />
        <path d={filete} fill="none" stroke="#8b97a9" strokeWidth=".8" opacity=".45" />
        <path d={esmalte} fill="#141a24" opacity=".7" />
      </svg>
      <span className="mdd-med-brilho" />
      <svg className="mdd-med-aceso" viewBox="0 0 44 48" aria-hidden="true">
        <path d={corpo} fill="url(#mdd-latao)" stroke="#2e1f08" />
        <path d={filete} fill="none" stroke="#f6dc9a" strokeWidth=".8" opacity=".8" />
        <path d={esmalte} fill="url(#mdd-brasa)" />
        <path d="M22 9.5 34.3 16.7 22 22 9.7 16.7Z" fill="#fff0c4" opacity=".16" />
      </svg>
      <svg className="mdd-med-onda" viewBox="0 0 44 48" aria-hidden="true"><path d={corpo} /></svg>
      {hoje && <svg className="mdd-med-aro" viewBox="0 0 44 48" aria-hidden="true"><path d="M22 -1.8 44.3 11.2v25.6L22 49.8 -.3 36.8V11.2Z" /><path d="M22 -4.2 24 -1.8 22 .6 20 -1.8ZM22 47.4 24 49.8 22 52.2 20 49.8Z" /></svg>}
      <b className="mdd-inicial" data-letra={letra} aria-hidden="true">{letra}</b>
    </>
  );
}

function CenaOfensiva({ de, para, acendeu, semana, despedida, reduzido, temBau, saindo, onBau, onFechar }: {
  de: number; para: number; acendeu: boolean; semana: readonly DiaDaSemana[]; despedida: string; reduzido: boolean;
  /** A chest waits at the end of this scene: instead of closing, it leaves for the middle of the screen. */
  temBau: boolean; saindo: boolean; onBau: (de: Lugar | null) => void; onFechar: () => void;
}) {
  const estatico = reduzido;
  const [numero, setNumero] = useState(acendeu && !estatico ? de : para);
  const [fase, setFase] = useState<FaseDaChama>(acendeu && !estatico ? 'apagada' : 'acesa');
  const [rotulo, setRotulo] = useState(estatico);
  const [lancou, setLancou] = useState(false);
  const [hoje, setHoje] = useState(estatico || !acendeu);
  const [texto, setTexto] = useState(estatico);
  const [flash, setFlash] = useState(false);
  const botaoRef = useRef<HTMLButtonElement>(null);
  const secao = useRef<HTMLElement>(null);
  const voo = useRef<HTMLSpanElement>(null);

  // Today always counts here: the moment exists because today did.
  const dias = semana.map((d) => ({ ...d, feito: d.feito || d.hoje }));
  const deHoje = Math.max(0, dias.findIndex((d) => d.hoje));
  const primeiro = Math.max(0, dias.findIndex((d) => d.feito));
  /** Where the running light stops: the last day done before today when today still has to be lit. */
  const ultimo = acendeu ? dias.reduce((fim, d, i) => (d.feito && !d.hoje ? i : fim), -1) : deHoje;

  useEffect(() => {
    if (estatico) return;
    const ids: number[] = [];
    const em = (ms: number, fn: () => void) => ids.push(window.setTimeout(fn, ms));
    const chega = acendeu ? T_ROTULO : Math.round(U * 0.9);
    const correu = chega + CORRE_EM + Math.max(0, ultimo) * PASSO_DIA;
    em(chega, () => setRotulo(true));
    if (acendeu) {
      const solta = correu + DURATION.reveal;
      em(T_COLAPSA, () => setFase('colapsa'));
      em(T_ACENDE, () => { setFase('acesa'); setNumero(para); setFlash(true); tocarConquista(); });
      em(solta, () => { setLancou(true); lancarBrasa(secao.current, voo.current); });
      em(solta + VOO, () => { setHoje(true); tocarToque(); });
      em(solta + VOO + Math.round(U * 0.8), () => setTexto(true));
    } else {
      em(Math.round(U * 0.4), () => setNumero(para));
      em(correu, () => tocarConquista());
      em(correu + Math.round(U * 0.8), () => setTexto(true));
    }
    return () => ids.forEach(window.clearTimeout);
  }, [estatico, acendeu, para, ultimo]);

  useEffect(() => { if (texto) botaoRef.current?.focus(); }, [texto]);

  const chamar = useCallback(() => {
    const base = secao.current?.getBoundingClientRect(), caixa = secao.current?.querySelector('.mdd-bau')?.getBoundingClientRect();
    onBau(base && caixa ? { x: caixa.left + caixa.width / 2 - base.left, y: caixa.bottom - base.top - 3, largura: caixa.width * 0.9 } : null);
  }, [onBau]);
  useEffect(() => { if (texto && temBau && !estatico) chamar(); }, [texto, temBau, estatico, chamar]);

  const falta = faltamParaOBau(para);
  const diaQueAbre = dias.findIndex((d) => d.chave === diaDoBau(para, dias[deHoje]?.chave ?? ''));
  const colunaDoBau = diaQueAbre < 0 ? dias.length - 1 : diaQueAbre;
  const plural = para === 1 ? 'dia de ofensiva' : 'dias de ofensiva';
  const aceso = (i: number) => dias[i].feito && (!dias[i].hoje || hoje);

  return (
    <section ref={secao} className="mdd-cena mdd-ofensiva" data-reduzido={estatico || undefined} data-acendeu={acendeu || undefined} data-saindo={saindo || undefined}>
      <div className="mdd-miolo">
        <div className="mdd-chama-bloco" data-fase={fase} data-ign={acendeu || undefined}>
          <BraseiroFundo />
          <Chama fase={fase} ignicao={acendeu} reduzido={estatico} lancou={lancou} />
          <BraseiroFrente />
          {flash && <span className="mdd-flash" aria-hidden="true" />}
        </div>
        <h2 id="mdd-titulo-ofensiva" className="mdd-numero-bloco">
          <span className="mdd-numero-linha">
            <Filete className="mdd-numero-filete" />
            <span className="mdd-numero" data-acesa={numero === para && fase === 'acesa' ? '' : undefined} data-apagada={fase !== 'acesa' ? '' : undefined}>
              {numero}
            </span>
            <Filete className="mdd-numero-filete mdd-numero-filete-d" />
          </span>
          <span className="mdd-numero-rotulo" data-visivel={rotulo || undefined}>{plural}</span>
        </h2>
        <div className="mdd-semana-palco" data-visivel={rotulo || undefined} data-onda={(acendeu && hoje) || undefined}
          style={{ '--ini': primeiro, '--fim': Math.max(primeiro, ultimo), '--hoje': deHoje } as CSSProperties}>
          {ultimo > primeiro && <span className="mdd-corre" aria-hidden="true" />}
          <ol className="mdd-semana" aria-label="Semana">
            {dias.map((d, i) => {
              const entrando = d.hoje && acendeu;
              const cheio = aceso(i);
              return (
                <li key={d.chave} className="mdd-dia" style={{ '--i': i } as CSSProperties}
                  data-hoje={d.hoje || undefined} data-feito={d.feito || undefined} data-futuro={d.futuro || undefined}
                  data-aceso={cheio || undefined} data-caiu={entrando || undefined} aria-label={`${d.rotulo}${d.hoje ? ', hoje' : ''}${d.feito ? ', feito' : ''}${i === diaQueAbre ? ', dia do baú' : ''}`}>
                  {i === colunaDoBau && <BauDaSemana falta={falta} aberto={falta === 0 && !temBau} pronto={temBau && texto} coluna={i} depois={diaQueAbre < 0} />}
                  {i > 0 && <span className="mdd-elo" data-on={(cheio && aceso(i - 1)) || undefined} />}
                  <span className="mdd-medalhao">
                    <Medalhao letra={d.rotulo.slice(0, 1).toLocaleUpperCase('pt-BR')} hoje={d.hoje} />
                    {d.hoje && cheio && !estatico && (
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
        </div>
        {falta > 0 && <p className="mdd-sr">{falta === 1 ? 'O baú abre amanhã.' : `O baú abre em ${falta} dias.`}</p>}
        <p className="mdd-texto" data-visivel={texto || undefined}>{textoDaOfensiva(para)}</p>
      </div>
      <span ref={voo} className="mdd-voo" aria-hidden="true">{RASTRO.map((i) => <i key={i} />)}</span>
      <div className="mdd-rodape" data-visivel={(texto && (!temBau || estatico)) || undefined}>
        <button ref={botaoRef} type="button" className="ds-botao" data-tipo="primario" tabIndex={texto && (!temBau || estatico) ? 0 : -1} onClick={temBau ? chamar : onFechar}>
          {temBau ? 'Ver o baú' : despedida}
        </button>
      </div>
    </section>
  );
}

/**
 * The flame throws an ember and it falls on today's medallion: one arc, measured when it leaves, with
 * a tail of smaller sparks on the same path a little later. Transform and opacity only.
 */
function lancarBrasa(secao: HTMLElement | null, voo: HTMLElement | null) {
  const chama = secao?.querySelector('.mdd-chama-bloco')?.getBoundingClientRect();
  const alvo = secao?.querySelector('.mdd-dia[data-hoje] .mdd-medalhao')?.getBoundingClientRect();
  if (!secao || !voo || !chama || !alvo || typeof voo.animate !== 'function') return;
  const base = secao.getBoundingClientRect();
  const de = { x: chama.left + chama.width / 2 - base.left, y: chama.top + chama.height * 0.3 - base.top + secao.scrollTop };
  const para = { x: alvo.left + alvo.width / 2 - base.left, y: alvo.top + alvo.height / 2 - base.top + secao.scrollTop };
  // It leaves upwards and to the side, so a day right under the flame still gets an arc.
  const lado = para.x >= de.x ? 1 : -1;
  const curva = { x: para.x + lado * chama.width * 0.22, y: de.y - chama.height * 0.62 };
  const passos = 24;
  [...voo.children].forEach((no, k) => {
    const quadros = Array.from({ length: passos + 1 }, (_, i) => {
      const t = (i / passos) ** 1.25, r = 1 - t;
      const x = r * r * de.x + 2 * r * t * curva.x + t * t * para.x;
      const y = r * r * de.y + 2 * r * t * curva.y + t * t * para.y;
      const porte = (1 - k * 0.085) * Math.min(1, 0.4 + (i / passos) * 3);
      return { transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${porte.toFixed(2)})`, opacity: i === 0 ? 0 : 1 - k * 0.095 };
    });
    no.animate(quadros, { duration: VOO, delay: k * DURATION.press * 0.055, easing: 'linear' });
  });
}

export function MomentoDoDia({ momento, semana, nome, bau = null, estante = [], onFechar }: MomentoDoDiaProps) {
  const reduzido = useMotionPreference();
  const [cena, setCena] = useState<'resumo' | 'ofensiva' | 'bau'>(momento.tipo === 'fechado' ? 'resumo' : 'ofensiva');
  const [anuncio, setAnuncio] = useState('');
  const raiz = useRef<HTMLDivElement>(null);
  const [deOnde, setDeOnde] = useState<Lugar | null>(null);
  const titulos = { resumo: 'mdd-titulo-resumo', ofensiva: 'mdd-titulo-ofensiva', bau: 'mdd-titulo-bau' } as const;
  const acendeu = momento.tipo === 'acesa' || momento.acendeu;
  const despedida = nome.trim() ? `Vai, ${nome.trim()}!` : 'Continuar';
  /** The week stays under the chest until the big one leaves it, and a moment more to fade. */
  const [semanaNaTela, setSemanaNaTela] = useState<'fica' | 'sai' | 'foi'>('fica');
  const bauChegou = useCallback(() => setSemanaNaTela('sai'), []);
  useEffect(() => {
    if (semanaNaTela !== 'sai') return;
    const id = window.setTimeout(() => setSemanaNaTela('foi'), reduzido ? 0 : DURATION.settle);
    return () => window.clearTimeout(id);
  }, [semanaNaTela, reduzido]);
  const abrirBau = useCallback((de: Lugar | null) => { setDeOnde(de); setCena('bau'); }, []);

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
    <div ref={raiz} className="mdd" data-reduzido={reduzido || undefined} role="dialog" aria-modal="true" aria-labelledby={titulos[cena]} tabIndex={-1} onKeyDown={aoTeclar}>
      <div className="mdd-sr" aria-live="polite" role="status">{anuncio}</div>
      <Defs />
      <div className="mdd-fundo" aria-hidden="true" />
      <div className="mdd-poeira" aria-hidden="true">
        {POEIRA.map((m, i) => <i key={i} style={{ '--x': `${m.x}%`, '--t': m.t, '--d': m.d, '--s': `${m.s}px` } as CSSProperties} />)}
      </div>
      {cena === 'resumo' && momento.tipo === 'fechado' && (
        <CenaResumo key="resumo" resumo={momento.resumo} nome={nome} reduzido={reduzido} onContinuar={() => setCena('ofensiva')} />
      )}
      {(cena === 'ofensiva' || (cena === 'bau' && semanaNaTela !== 'foi')) && (
        <CenaOfensiva
          key="ofensiva"
          de={momento.tipo === 'acesa' ? momento.de : momento.ofensiva - 1}
          para={total}
          acendeu={acendeu}
          semana={semana}
          despedida={despedida}
          reduzido={reduzido}
          temBau={acendeu && bau !== null}
          saindo={semanaNaTela === 'sai'}
          onBau={abrirBau}
          onFechar={onFechar}
        />
      )}
      {cena === 'bau' && bau && <CenaBau key="bau" bau={bau} itens={estante} de={deOnde} despedida={despedida} reduzido={reduzido} onChegar={bauChegou} onFechar={onFechar} />}
    </div>
  );
}

export default MomentoDoDia;
