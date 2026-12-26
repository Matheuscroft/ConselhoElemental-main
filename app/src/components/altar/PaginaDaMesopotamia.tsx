/** A Mesopotâmia (ADR-031, seção 48): uma cidade entre dois rios é o desenho e o índice, e cada lugar dela abre uma sala, uma por vez. Mora em `/altar?mesopotamia=…`, com o nome de uma sala ou de uma cena. Ler e respirar aqui não dão pontos. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ExternalLink, Sparkles, Wind } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { O_QUE_PESA, SALAS_DA_MESOPOTAMIA, SOPROS, TEXTOS_DA_MESOPOTAMIA, VENTOS, soproAgora, type SalaDaMesopotamiaId } from '@/lib/altar/guias/mesopotamia';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';
import './mesopotamia.css';

const cena = (id: string) => `/compendio/mesopotamia/cenas/${id}.webp`;
const DEPOIS = { sopro: RespirarComOVento, portoes: OQuePesa } as const;

export default function PaginaDaMesopotamia({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  // Sem pedido, começa pelo sopro.
  const pedida = acharSala(SALAS_DA_MESOPOTAMIA, aberta), sala = pedida ?? acharSala(SALAS_DA_MESOPOTAMIA, 'sopro')!;
  const abrir = (id: string) => setParams({ mesopotamia: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaDaMesopotamiaId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Mesopotâmia"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Mesopotâmia</h1><p>{TEXTOS_DA_MESOPOTAMIA.abertura}</p></header>

    <section aria-labelledby="mesopotamia-cidade">
      <h2 id="mesopotamia-cidade" className="ds-titulo-ornado">A cidade</h2>
      <nav className="casa-bruxa" aria-label="Escolher um lugar da cidade">
        <img src={cena('cidade')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DA_MESOPOTAMIA.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_MESOPOTAMIA.mapa}</p>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'tabuleta' ? <Tabuleta /> : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="mesopotamia-sala" aoAbrir={abrir} aoUsar={setUsar}
        nota={sala.id === 'sopro' ? 'Mais abaixo, respire com um dos ventos.' : sala.id === 'portoes' ? 'Mais abaixo, ache o seu portão de hoje.' : undefined} Depois={DEPOIS[sala.id as keyof typeof DEPOIS]} />}
    </div>

    <section className="ds-moldura" aria-labelledby="mesopotamia-cuidado">
      <h2 id="mesopotamia-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS_DA_MESOPOTAMIA.aviso}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?aba=rituais&modelo=sete-portoes">Ritual dos sete portões</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=quatro-ventos">Ritual dos quatro ventos</Link><Link className="ds-elo" to="/altar?egito=">Egito</Link><Link className="ds-elo" to="/altar?gnosticismo=mandeus">Os mandeus</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** Oito sopros com um vento: o barco anda quando o ar sai. O texto diz a hora de cada coisa, e o desenho só acompanha. Nada é guardado. */
function RespirarComOVento() {
  const [qual, setQual] = useState(VENTOS[0].id), [desde, setDesde] = useState<number | null>(null), [segundos, setSegundos] = useState(0);
  const vento = VENTOS.find(item => item.id === qual)!, agora = desde === null ? null : soproAgora(vento, segundos), correndo = !!agora && agora.fase !== 'fim', chegou = agora?.fase === 'fim';
  useEffect(() => { if (desde === null || !correndo) return; const relogio = setInterval(() => setSegundos((performance.now() - desde) / 1000), 200); return () => clearInterval(relogio); }, [desde, correndo]);
  const comecar = () => { setSegundos(0); setDesde(performance.now()); }, parar = () => { setDesde(null); setSegundos(0); };
  // O barco avança só na hora de soltar: ao inspirar, a vela enche e ele espera.
  const passo = !agora ? 0 : chegou ? 1 : (agora.volta + (agora.fase === 'soltar' ? 1 : 0)) / SOPROS, dura = agora?.fase === 'inspirar' ? vento.inspirar : vento.soltar;
  return <section className="ds-moldura" aria-labelledby="mesopotamia-respirar">
    <h2 id="mesopotamia-respirar" className="ds-titulo-ornado">Respirar com o vento</h2>
    <p>{TEXTOS_DA_MESOPOTAMIA.respirar}</p>
    <div className="cenas-gestos meso-ventos" role="group" aria-label="Escolher o vento">{VENTOS.map(item => <button key={item.id} type="button" aria-pressed={item.id === qual} disabled={correndo} onClick={() => { setQual(item.id); parar(); }}><strong>{item.nome}</strong><small>{item.para}</small></button>)}</div>
    <div className="meso-rio" data-fase={agora?.fase ?? 'parado'} style={{ '--passo': passo, '--dura': `${dura}s` } as CSSProperties} aria-hidden="true">
      <svg viewBox="0 0 320 130" focusable="false">
        <defs><linearGradient id="meso-ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2560" /><stop offset=".6" stopColor="#b0688a" /><stop offset="1" stopColor="#f2b47a" /></linearGradient><linearGradient id="meso-agua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3f7f9c" /><stop offset="1" stopColor="#12304f" /></linearGradient></defs>
        <rect width="320" height="92" fill="url(#meso-ceu)" /><circle cx="252" cy="58" r="15" fill="#ffe2a0" /><path d="M208 90V76h12V64h12V52h22v12h12v12h12v14Z" fill="#7a4458" /><rect y="88" width="320" height="42" fill="url(#meso-agua)" />
        <path d="M14 100h40M88 112h52M176 102h34M236 118h50" stroke="#bfe4ea" strokeOpacity=".5" strokeWidth="1.6" strokeLinecap="round" />
        <g className="meso-barco"><path className="meso-vela" d="M2 -50C26 -44 30 -20 4 -10Z" fill="#fff0cf" /><path d="M2 -54V0" stroke="#5a3324" strokeWidth="2.6" strokeLinecap="round" /><path d="M-24 -8C-18 10 20 10 28 -10C16 -2 -10 -1 -24 -8Z" fill="#8a4a2c" /></g>
      </svg>
    </div>
    <p className="altar-frase meso-guia" role="status">{chegou ? TEXTOS_DA_MESOPOTAMIA.chegou : correndo ? agora.fase === 'inspirar' ? 'Puxe o ar' : 'Solte o ar' : 'Quando quiser, comece.'}</p>
    {correndo && <p className="liceu-nota altar-quieto meso-conta" aria-hidden="true">{agora.resta} · sopro {agora.volta + 1} de {SOPROS}</p>}
    <div className="liceu-acoes liceu-acoes-centro">{correndo ? <button type="button" className="ds-botao" data-tipo="secundario" onClick={parar}>Parar</button> : <button type="button" className="ds-botao" data-tipo="secundario" onClick={comecar}><Wind size={16} aria-hidden="true" />{chegou ? 'Respirar de novo' : 'Começar'}</button>}</div>
    <p className="liceu-nota">{TEXTOS_DA_MESOPOTAMIA.respirarCuidado}</p>
    <nav className="compendio-ligacoes" aria-label="Respirar por mais tempo"><Link className="ds-elo" to="/chakras">Respirar por mais tempo, nos Chakras</Link></nav>
  </section>;
}

/** A frase que mais pesa hoje leva a um dos sete portões. Nada é guardado. */
function OQuePesa({ aoAbrir }: { aoAbrir: (id: string) => void }) {
  const [frase, setFrase] = useState(''), dita = O_QUE_PESA.find(item => item.frase === frase), portao = dita && acharSala(SALAS_DA_MESOPOTAMIA, 'portoes')!.cenas.find(item => item.id === dita.cena);
  return <section className="ds-moldura" aria-labelledby="mesopotamia-pesa">
    <h2 id="mesopotamia-pesa" className="ds-titulo-ornado">O que pesa hoje?</h2>
    <p>{TEXTOS_DA_MESOPOTAMIA.portoes}</p>
    <div className="cenas-gestos" role="group" aria-label="A frase de hoje">{O_QUE_PESA.map(item => <button key={item.frase} type="button" aria-pressed={item.frase === frase} onClick={() => setFrase(item.frase)}>{item.frase}</button>)}</div>
    <div role="status" className="elemental-hoje">{dita && portao && <>
      <img className="bruxaria-cena" src={cena(portao.id)} alt="" width={960} height={720} decoding="async" />
      <p className="altar-frase">{portao.nome}</p>
      <p>{dita.porque}</p>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoAbrir(portao.id)}><Sparkles size={16} aria-hidden="true" />Abrir este portão</button></div>
    </>}</div>
  </section>;
}

function Tabuleta() {
  const sala = acharSala(SALAS_DA_MESOPOTAMIA, 'tabuleta')!;
  return <section className="ds-moldura" aria-labelledby="mesopotamia-sala">
    <h2 id="mesopotamia-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <img className="bruxaria-cena" src={cena('tabuleta')} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <p>{sala.abertura}</p>
    <dl>{TEXTOS_DA_MESOPOTAMIA.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_MESOPOTAMIA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_MESOPOTAMIA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
    <p className="liceu-nota">{TEXTOS_DA_MESOPOTAMIA.deOnde}</p>
  </section>;
}
