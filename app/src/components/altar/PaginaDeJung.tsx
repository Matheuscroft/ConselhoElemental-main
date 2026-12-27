/** Jung e o inconsciente (ADR-031, seção 55): uma ilha no mar é o desenho e o índice, e cada lugar dela abre uma sala, uma por vez. Mora em `/altar?jung=…`, com o nome de uma sala ou de uma cena. O jogo das palavras, a pergunta e o círculo não guardam nada. Ler e tocar não dão pontos. */
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { O_QUE_IRRITA, PALAVRAS_DO_JOGO, QUE_NO, SALAS_DE_JUNG, TEXTOS_DE_JUNG, asQueDemoraram, emRoda, type SalaDeJungId } from '@/lib/altar/guias/jung';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';
import './jung.css';

const cena = (id: string) => `/compendio/jung/cenas/${id}.webp`;
const DEPOIS = { mata: OQueIrrita, nos: JogoDasPalavras, mergulho: RiscarOCirculo } as const;
const NOTAS: Partial<Record<SalaDeJungId, string>> = { mata: 'Mais abaixo, uma pergunta sobre quem irrita você.', nos: 'Mais abaixo, o jogo das palavras.', mergulho: 'Mais abaixo, um círculo para riscar com o dedo.' };
const FRASES = { titulo: TEXTOS_DE_JUNG.frases, itens: QUE_NO };

export default function PaginaDeJung({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  // Sem pedido, começa pelo farol.
  const pedida = acharSala(SALAS_DE_JUNG, aberta), sala = pedida ?? acharSala(SALAS_DE_JUNG, 'farol')!;
  const abrir = (id: string) => setParams({ jung: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaDeJungId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação de Jung"><VoltaDaPagina pagina="jung" /></nav>
    <header className="ds-topo-guia"><h1>Jung e o inconsciente</h1><p>{TEXTOS_DE_JUNG.abertura}</p></header>

    <section aria-labelledby="jung-ilha">
      <h2 id="jung-ilha" className="ds-titulo-ornado">A ilha e o mar</h2>
      <nav className="casa-bruxa" aria-label="Escolher um lugar da ilha">
        <img src={cena('ilha')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DE_JUNG.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DE_JUNG.mapa}</p>
      <nav className="compendio-ligacoes" aria-label="O que é seu"><Link className="ds-elo" to="/altar?aba=diario">As minhas Sombras</Link><Link className="ds-elo" to="/altar?sonhos=">Sonhos e viagem astral</Link></nav>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'estante' ? <Cabana /> : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="jung-sala" aoAbrir={abrir} aoUsar={setUsar}
        frases={sala.id === 'nos' ? FRASES : undefined} nota={NOTAS[sala.id]} Depois={DEPOIS[sala.id as keyof typeof DEPOIS]} />}
    </div>

    <section className="ds-moldura" aria-labelledby="jung-cuidado">
      <h2 id="jung-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS_DE_JUNG.aviso}</p>
      <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/altar?aba=rituais&modelo=conversar-com-a-imagem">Ritual de conversar com uma imagem</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=circulo-do-dia">Ritual do círculo do dia</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=integrar-sombra">Ritual de integrar a sombra</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** O teste de 1904, como brincadeira. A primeira palavra é só aquecimento e não entra na conta. */
function JogoDasPalavras() {
  const [vez, setVez] = useState(-1), [tempos, setTempos] = useState<number[]>([]), desde = useRef(0), fim = vez >= PALAVRAS_DO_JOGO.length;
  const comecar = () => { setTempos([]); desde.current = performance.now(); setVez(0); };
  const proxima = () => { const agora = performance.now(); const demora = agora - desde.current; setTempos(antes => [...antes, demora]); desde.current = agora; setVez(vez + 1); };
  const lentas = fim ? asQueDemoraram(tempos.slice(1), PALAVRAS_DO_JOGO.slice(1)) : [];
  return <section className="ds-moldura" aria-labelledby="jung-palavras">
    <h2 id="jung-palavras" className="ds-titulo-ornado">O jogo das palavras</h2>
    {!fim && <p>{TEXTOS_DE_JUNG.jogo}</p>}
    {vez >= 0 && !fim && <button type="button" className="jung-palavra" onClick={proxima}><small>{vez + 1} de {PALAVRAS_DO_JOGO.length}</small><strong aria-live="polite">{PALAVRAS_DO_JOGO[vez]}</strong><small>Toque quando outra palavra vier</small></button>}
    <div role="status" className="jung-agora">{fim && <><p>{lentas.length ? TEXTOS_DE_JUNG.jogoFim : TEXTOS_DE_JUNG.jogoLiso}</p>{lentas.length > 0 && <ul className="jung-lentas">{lentas.map(palavra => <li key={palavra}>{palavra}</li>)}</ul>}</>}</div>
    {(vez < 0 || fim) && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={comecar}><Play size={16} aria-hidden="true" />{fim ? 'Jogar de novo' : 'Começar'}</button></div>}
    {fim && lentas.length > 0 && <nav className="compendio-ligacoes" aria-label="Continuar"><Link className="ds-elo" to="/diario">Escrever no Meu diário</Link><Link className="ds-elo" to="/altar?aba=diario">Abrir as Sombras</Link></nav>}
    <p className="liceu-nota">{TEXTOS_DE_JUNG.jogoNota}</p>
  </section>;
}

/** O que irrita no outro vira uma pergunta sobre si, sem acusar. */
function OQueIrrita() {
  const [qual, setQual] = useState<string | null>(null), item = O_QUE_IRRITA.find(opcao => opcao.id === qual);
  return <section className="ds-moldura" aria-labelledby="jung-irrita">
    <h2 id="jung-irrita" className="ds-titulo-ornado">Quem me irrita</h2>
    <p>{TEXTOS_DE_JUNG.irrita}</p>
    <div className="cenas-gestos jung-irrita" role="group" aria-label="O que mais incomoda">{O_QUE_IRRITA.map(opcao => <button key={opcao.id} type="button" aria-pressed={opcao.id === qual} onClick={() => setQual(opcao.id)}>{opcao.nome}</button>)}</div>
    <div role="status" className="jung-agora">{item && <><p className="altar-frase">{item.pergunta}</p><p>O dom que pode estar aí: <strong>{item.dom}</strong>.</p></>}</div>
    {item && <nav className="compendio-ligacoes" aria-label="Continuar"><Link className="ds-elo" to="/altar?aba=diario">Levar para as Sombras</Link></nav>}
    <p className="liceu-nota">{TEXTOS_DE_JUNG.irritaNota}</p>
  </section>;
}

type Ponto = readonly [number, number];
interface Traco { pontos: readonly Ponto[]; cor: string; gomos: number }
const CORES = [['Ouro', '#ffcf5a'], ['Coral', '#ff7f6e'], ['Rosa', '#ff9ad0'], ['Verde', '#6fdca8'], ['Azul', '#7ab8ff'], ['Lilás', '#b79cff']] as const, GOMOS = [6, 8, 12] as const;
/** Um traço de sorte, para quem não pode ou não quer arrastar o dedo. */
const tracoDeSorte = (): Ponto[] => { const a = Math.random() * Math.PI * 2, de = 10 + Math.random() * 40, vai = 20 + Math.random() * 36, curva = (Math.random() - .5) * 1.6; return Array.from({ length: 15 }, (_, i) => { const t = i / 14, r = Math.min(94, de + vai * t), b = a + curva * t + Math.sin(t * Math.PI) * .25; return [Math.cos(b) * r, Math.sin(b) * r] as const; }); };

/** O círculo que se risca. O traço se repete em roda, e nada é guardado. */
function RiscarOCirculo() {
  const [tracos, setTracos] = useState<readonly Traco[]>([]), [cor, setCor] = useState<string>(CORES[0][1]), [gomos, setGomos] = useState<number>(8), [riscando, setRiscando] = useState(false);
  const onde = (evento: PointerEvent<SVGSVGElement>): Ponto => { const caixa = evento.currentTarget.getBoundingClientRect(); return [(evento.clientX - caixa.left) / caixa.width * 208 - 104, (evento.clientY - caixa.top) / caixa.height * 208 - 104]; };
  const descer = (evento: PointerEvent<SVGSVGElement>) => { const ponto = onde(evento); if (Math.hypot(...ponto) > 100) return; evento.currentTarget.setPointerCapture(evento.pointerId); setRiscando(true); setTracos(antes => [...antes, { pontos: [ponto, [ponto[0] + .1, ponto[1]]], cor, gomos }]); };
  const mover = (evento: PointerEvent<SVGSVGElement>) => { if (!riscando) return; const ponto = onde(evento); if (Math.hypot(...ponto) > 98) return; setTracos(antes => { const ultimo = antes.at(-1)!, fim = ultimo.pontos.at(-1)!; return Math.hypot(ponto[0] - fim[0], ponto[1] - fim[1]) < 2 ? antes : [...antes.slice(0, -1), { ...ultimo, pontos: [...ultimo.pontos, ponto] }]; }); };
  return <section className="ds-moldura" aria-labelledby="jung-circulo">
    <h2 id="jung-circulo" className="ds-titulo-ornado">Riscar o meu círculo</h2>
    <p>{TEXTOS_DE_JUNG.mandala}</p>
    <svg className="jung-circulo" viewBox="-104 -104 208 208" role="img" aria-label={tracos.length ? `Círculo com ${tracos.length} ${tracos.length === 1 ? 'traço' : 'traços'}` : 'Círculo vazio'} onPointerDown={descer} onPointerMove={mover} onPointerUp={() => setRiscando(false)} onPointerCancel={() => setRiscando(false)}>
      <circle className="jung-fundo" r={100} />{[33, 66].map(r => <circle key={r} className="jung-guia" r={r} />)}<circle className="jung-guia" r={2} />
      {tracos.map((traco, i) => <path key={i} d={emRoda(traco.pontos, traco.gomos).join('')} stroke={traco.cor} />)}
    </svg>
    <div className="jung-cores" role="group" aria-label="Cor do traço">{CORES.map(([nome, valor]) => <button key={valor} type="button" aria-label={nome} aria-pressed={valor === cor} style={{ '--cor': valor } as CSSProperties} onClick={() => setCor(valor)}><i aria-hidden="true" /></button>)}</div>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Quantas voltas">{GOMOS.map(n => <button key={n} type="button" aria-pressed={n === gomos} onClick={() => setGomos(n)}>{n} voltas</button>)}</div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setTracos(antes => [...antes, { pontos: tracoDeSorte(), cor, gomos }])}>Traço de sorte</button><button type="button" className="ds-botao" data-tipo="secundario" disabled={!tracos.length} onClick={() => setTracos(antes => antes.slice(0, -1))}>Desfazer</button><button type="button" className="ds-botao" data-tipo="secundario" disabled={!tracos.length} onClick={() => setTracos([])}>Limpar</button></div>
    <p className="liceu-nota">{TEXTOS_DE_JUNG.mandalaNota}</p>
  </section>;
}

function Cabana() {
  const sala = acharSala(SALAS_DE_JUNG, 'estante')!;
  return <section className="ds-moldura" aria-labelledby="jung-sala">
    <h2 id="jung-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <img className="bruxaria-cena" src={cena('estante')} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <p>{sala.abertura}</p>
    <dl>{TEXTOS_DE_JUNG.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DE_JUNG.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DE_JUNG.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
    <p className="liceu-nota">{TEXTOS_DE_JUNG.deOnde}</p>
  </section>;
}
