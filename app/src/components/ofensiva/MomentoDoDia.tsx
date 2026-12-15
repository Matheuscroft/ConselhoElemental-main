import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Contagem } from '@/components/motion/Contagem';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { Mago } from '@/components/personagem/Mago';
import { tocarConquista, tocarToque } from '@/lib/audio';
import { ACENTO } from '@/lib/design/palette';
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

function Icone({ nome }: { nome: 'raio' | 'check' | 'relogio' | 'conclusao' | 'chama' | 'estrela' }) {
  const comum = { viewBox: '0 0 24 24', 'aria-hidden': true, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  switch (nome) {
    case 'raio': return <svg {...comum} fill="currentColor" strokeWidth={1}><path d="M13.5 2 5 13.5h5.5L9.5 22 19 9.5h-5.8z" /></svg>;
    case 'check': return <svg {...comum} strokeWidth={3}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
    case 'relogio': return <svg {...comum}><circle cx="12" cy="12" r="9" /><path d="M12 7v5.2l3.4 2" /></svg>;
    case 'conclusao': return <svg {...comum}><path d="M4 12.5 9 17.5 20 6.5" /><path d="m4 6 3 3" opacity=".5" /></svg>;
    case 'estrela': return <svg {...comum} fill="currentColor" strokeWidth={1}><path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" /></svg>;
    default: return <svg {...comum} fill="currentColor" strokeWidth={1}><path d="M12 2c.6 3.6 5.6 6 5.6 11.4A5.6 5.6 0 0 1 12 19a5.6 5.6 0 0 1-5.6-5.6c0-2.6 1.6-3.8 2.2-6 1.2 1 1.8 1.8 2.4 1.6C11.8 7.6 11 5 12 2z" /></svg>;
  }
}

/** The flame as drawn art (no WebGL, reduced motion, or while the chunk loads). */
function ChamaSvg({ fase }: { fase: FaseDaChama }) {
  const id = useId();
  return (
    <svg className="mdd-chama-svg" data-fase={fase} viewBox="0 0 120 160" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff7a18" />
          <stop offset=".55" stopColor="#ffb11f" />
          <stop offset="1" stopColor="#ffd66b" />
        </linearGradient>
        <linearGradient id={`${id}i`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ffe9a0" />
          <stop offset="1" stopColor="#fff7d6" />
        </linearGradient>
      </defs>
      <path className="mdd-chama-fora" fill={`url(#${id}f)`} d="M60 6c4 28 38 50 38 92 0 34-16 56-38 56S22 132 22 98c0-26 16-36 22-58 6 12 10 14 12 10 4-12 2-28 4-44z" />
      <path className="mdd-chama-dentro" fill={`url(#${id}i)`} d="M60 74c3 16 22 28 22 50 0 16-10 26-22 26s-22-10-22-26c0-14 10-20 14-32 3 6 6 7 8 4 2-6 0-14 0-22z" />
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

/** The mage's bust, or a seal with the flame when there is no character yet. */
function Figura({ nome }: { nome: string }) {
  const personagem = useAppStore((s) => s.user.personagem);
  const mago = lerPersonagem(personagem);
  return (
    <div className="mdd-mago-moldura">
      {mago
        ? <Mago escolhas={mago} quadro="busto" rotulo={`${nome ? `${nome}, ` : ''}seu mago`} />
        : <span className="mdd-selo" aria-hidden="true"><Icone nome="chama" /></span>}
    </div>
  );
}

const CONFETES = Array.from({ length: 24 }, (_, i) => {
  const ang = (i / 24) * Math.PI * 2 + (i % 3) * 0.3;
  const forca = 120 + ((i * 37) % 90);
  return {
    x: Math.round(Math.cos(ang) * forca * 1.2),
    y: Math.round(Math.sin(ang) * forca * 0.9 - 40),
    giro: ((i * 83) % 360) - 180,
    cor: ['#f3dc9a', '#ffb11f', '#8bcee3', '#ff7a18', '#fff3cf'][i % 5],
    atraso: i % 4,
  };
});

function Cartao({ indice, rotulo, cor, icone, children, revelado }: { indice: number; rotulo: string; cor: string; icone: 'raio' | 'check' | 'relogio' | 'conclusao'; children: ReactNode; revelado: boolean }) {
  return (
    <div className="mdd-cartao ds-pane" data-revelado={revelado || undefined} style={{ '--i': indice, '--cor': cor } as CSSProperties}>
      <span className="mdd-cartao-aba">{rotulo}</span>
      <span className="mdd-cartao-corpo">
        <span className="mdd-cartao-icone"><Icone nome={icone} /></span>
        <span className="mdd-cartao-valor">{children}</span>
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
        <div className="mdd-confetes" aria-hidden="true">
          {CONFETES.map((c, i) => (
            <i key={i} style={{ '--x': `${c.x}px`, '--y': `${c.y}px`, '--r': `${c.giro}deg`, '--c': c.cor, '--a': c.atraso } as CSSProperties} />
          ))}
        </div>
      )}
      <div className="mdd-topo">
        <div className="mdd-mago-palco"><Figura nome={nome} /></div>
        <h2 id="mdd-titulo-resumo" className="mdd-titulo">
          <svg className="mdd-raios" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18 9 12M4 8l6 2M10 3l1.5 5" /></svg>
          Dia fechado!
          <svg className="mdd-raios mdd-raios-d" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18 9 12M4 8l6 2M10 3l1.5 5" /></svg>
        </h2>
        <p className="mdd-sub">Tudo o que era de hoje, feito.</p>
      </div>
      <div className="mdd-cartoes">
        <Cartao indice={0} rotulo="XP do dia" cor="#ffc233" icone="raio" revelado={reveladas > 0}>
          <Contagem valor={valor(0, resumo.xp)} formatar={num} />
        </Cartao>
        <Cartao indice={1} rotulo="Rituais" cor={ACENTO.agua} icone="check" revelado={reveladas > 1}>
          <Contagem valor={valor(1, resumo.feitos)} formatar={(v) => String(Math.round(v))} />
          <small>/{resumo.previstos}</small>
        </Cartao>
        {tempo
          ? <Cartao indice={2} rotulo="Tempo" cor="#c9a8f0" icone="relogio" revelado={reveladas > 2}>
              <Contagem valor={valor(2, resumo.minutos)} formatar={minutosEmTexto} />
            </Cartao>
          : <Cartao indice={2} rotulo="Conclusões" cor="#c9a8f0" icone="conclusao" revelado={reveladas > 2}>
              <Contagem valor={valor(2, resumo.conclusoes)} formatar={(v) => String(Math.round(v))} />
            </Cartao>}
      </div>
      <div className="mdd-rodape" data-visivel={botao || undefined}>
        <button ref={botaoRef} type="button" className="ds-botao" data-tipo="primario" tabIndex={botao ? 0 : -1} onClick={onContinuar}>Continuar</button>
      </div>
    </section>
  );
}

/** Where each day sits in its run of done days, so the gold pill reads as one piece. */
const posicaoNaPilula = (dias: readonly { feito: boolean }[], i: number): 'ini' | 'meio' | 'fim' | 'so' => {
  const antes = i > 0 && dias[i - 1].feito, depois = i < dias.length - 1 && dias[i + 1].feito;
  return antes && depois ? 'meio' : antes ? 'fim' : depois ? 'ini' : 'so';
};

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

  // Today is always part of the pill here: the moment exists because today counted.
  const dias = semana.map((d) => ({ ...d, feito: d.feito || d.hoje }));
  const plural = para === 1 ? 'dia de ofensiva' : 'dias de ofensiva';

  return (
    <section className="mdd-cena mdd-ofensiva" data-reduzido={estatico || undefined} data-acendeu={acendeu || undefined}>
      <div className="mdd-chama-bloco">
        <Chama fase={fase} ignicao={acendeu} reduzido={estatico} />
        {flash && <span className="mdd-flash" aria-hidden="true" />}
      </div>
      <h2 id="mdd-titulo-ofensiva" className="mdd-numero-bloco">
        <span className="mdd-numero" data-acesa={numero === para && fase === 'acesa' ? '' : undefined} data-apagada={fase !== 'acesa' ? '' : undefined}>
          <Contagem valor={numero} />
        </span>
        <span className="mdd-numero-rotulo" data-visivel={rotulo || undefined}>{plural}</span>
      </h2>
      <ol className="mdd-semana" aria-label="Semana" data-visivel={rotulo || undefined}>
        {dias.map((d, i) => {
          const entrando = d.hoje && acendeu;
          const feito = d.feito && (!entrando || hoje);
          return (
            <li key={d.chave} className="mdd-dia" data-hoje={d.hoje || undefined} data-feito={d.feito || undefined} data-futuro={d.futuro || undefined}
              data-entrou={entrando && hoje ? '' : undefined} aria-label={`${d.rotulo}${d.hoje ? ', hoje' : ''}${d.feito ? ', feito' : ''}`}>
              <span className="mdd-dia-rotulo">{d.rotulo}</span>
              <span className="mdd-dia-faixa" data-pos={posicaoNaPilula(dias, i)} data-on={d.feito && (!entrando || hoje) ? '' : undefined}>
                <span className="mdd-dia-bola" data-feito={feito || undefined} data-cai={entrando ? (hoje ? 'cai' : 'espera') : undefined}>
                  {feito && <Icone nome="check" />}
                </span>
              </span>
              {d.hoje && !acendeu && hoje && <span className="mdd-coroa" aria-hidden="true"><Icone nome="estrela" /></span>}
            </li>
          );
        })}
      </ol>
      <p className="mdd-texto" data-visivel={texto || undefined}>{textoDaOfensiva(para)}</p>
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
    <div ref={raiz} className="mdd" role="dialog" aria-modal="true" aria-labelledby={cena === 'resumo' ? idResumo : idOfensiva} tabIndex={-1} onKeyDown={aoTeclar}>
      <div className="mdd-sr" aria-live="polite" role="status">{anuncio}</div>
      <div className="mdd-fundo" aria-hidden="true" />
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
