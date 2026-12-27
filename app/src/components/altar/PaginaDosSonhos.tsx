/** Sonhos e viagem astral (ADR-031, seção 53): um campo à noite é o desenho e o índice, e cada lugar dele abre uma sala, uma por vez. Mora em `/altar?sonhos=…`, com o nome de uma sala ou de uma cena. O diário é o do Repouso, e daqui só se lê o que mais se repete nele. Ler e tocar não dão pontos. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { FASES, FIGURAS, MINUTOS_DA_NOITE, QUE_SONHO, SALAS_DOS_SONHOS, TEXTOS_DOS_SONHOS, degrausDaNoite, faseNoMinuto, voltaNoMinuto, type SalaDosSonhosId } from '@/lib/altar/guias/sonhos';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { etiquetasMaisUsadas } from '@/lib/repouso/sonhos';
import { useAppStore } from '@/stores/appStore';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';
import './sonhos.css';

const cena = (id: string) => `/compendio/sonhos/cenas/${id}.webp`;
const DEPOIS = { noite: UmaNoite, lembrar: OsSeusSinais, lucido: OsSeusSinais, jung: ConversarComOSonho } as const;
const NOTAS: Partial<Record<SalaDosSonhosId, string>> = { noite: 'Mais abaixo, passeie por uma noite inteira.', lembrar: 'Mais abaixo, o que mais se repete no seu diário.', lucido: 'Mais abaixo, os seus sinais de sonho.', jung: 'Mais abaixo, uma pergunta para o que apareceu no seu sonho.' };
const FRASES = { titulo: TEXTOS_DOS_SONHOS.frases, itens: QUE_SONHO };

export default function PaginaDosSonhos({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  // Sem pedido, começa pela cama.
  const pedida = acharSala(SALAS_DOS_SONHOS, aberta), sala = pedida ?? acharSala(SALAS_DOS_SONHOS, 'noite')!;
  const abrir = (id: string) => setParams({ sonhos: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaDosSonhosId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação dos sonhos"><VoltaDaPagina pagina="sonhos" /></nav>
    <header className="ds-topo-guia"><h1>Sonhos e viagem astral</h1><p>{TEXTOS_DOS_SONHOS.abertura}</p></header>

    <section aria-labelledby="sonhos-campo">
      <h2 id="sonhos-campo" className="ds-titulo-ornado">O campo da noite</h2>
      <nav className="casa-bruxa" aria-label="Escolher um lugar do campo">
        <img src={cena('campo')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DOS_SONHOS.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DOS_SONHOS.mapa}</p>
      <nav className="compendio-ligacoes" aria-label="O seu diário"><Link className="ds-elo" to="/repouso?aba=sonhos&novo=1">Anotar um sonho</Link><Link className="ds-elo" to="/repouso?aba=sonhos">Meu diário de sonhos</Link></nav>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'estante' ? <Estante /> : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="sonhos-sala" aoAbrir={abrir} aoUsar={setUsar}
        frases={sala.id === 'tipos' ? FRASES : undefined} nota={NOTAS[sala.id]} Depois={DEPOIS[sala.id as keyof typeof DEPOIS]} />}
    </div>

    <section className="ds-moldura" aria-labelledby="sonhos-cuidado">
      <h2 id="sonhos-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS_DOS_SONHOS.aviso}</p>
      <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/altar?aba=rituais&modelo=pergunta-ao-sonho">Ritual da pergunta</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=partir-e-voltar">Ritual de partir e voltar</Link><Link className="ds-elo" to="/sopro?momento=dormir">Práticas da noite, no Sopro</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

const hora = (minuto: number) => { const total = (23 * 60 + minuto) % 1440; return `${Math.floor(total / 60)}h${String(total % 60).padStart(2, '0')}`; };

/** A noite média em degraus, com um dedo que passeia por ela. Quem se deita às 23h serve de exemplo. */
function UmaNoite({ aoAbrir }: { aoAbrir: (id: string) => void }) {
  const [minuto, setMinuto] = useState(45), id = faseNoMinuto(minuto), fase = FASES[id], volta = voltaNoMinuto(minuto), x = minuto / MINUTOS_DA_NOITE * 320, y = fase.altura / 4 * 100;
  return <section className="ds-moldura" aria-labelledby="sonhos-noite">
    <h2 id="sonhos-noite" className="ds-titulo-ornado">Uma noite inteira</h2>
    <p>{TEXTOS_DOS_SONHOS.noite}</p>
    <svg className="sonhos-noite" viewBox="-8 -10 336 120" aria-hidden="true">
      <path className="sonhos-chao" d={`${degrausDaNoite(320, 100)}V108H0Z`} /><path className="sonhos-linha" d={degrausDaNoite(320, 100)} />
      <line x1={x} x2={x} y1={y} y2={108} /><circle cx={x} cy={y} r={7} />
    </svg>
    <label className="ds-campo"><span>A hora, para quem se deita às 23h</span><input type="range" className="sonhos-hora" min={0} max={MINUTOS_DA_NOITE - 1} step={5} value={minuto} aria-valuetext={`${hora(minuto)}, ${fase.nome}`} onChange={e => setMinuto(Number(e.target.value))} /></label>
    <div className="sonhos-agora">
      <p><strong>{hora(minuto)}, {fase.nome.toLowerCase()}</strong></p>
      <p>{id === 'acordar' ? 'Fim da noite' : `${volta}ª volta da noite`}</p>
      <p>{fase.agora}</p>
      <button type="button" className="ds-elo" onClick={() => aoAbrir(id)}>Ler sobre esta fase</button>
    </div>
    <p className="liceu-nota">{TEXTOS_DOS_SONHOS.noiteNota}</p>
  </section>;
}

/** As etiquetas que mais voltam no diário do Repouso. Só lê: nada é guardado aqui. */
function OsSeusSinais() {
  const registros = useAppStore(state => state.sleepEntries), sinais = etiquetasMaisUsadas(registros, 6).filter(item => item.vezes > 1);
  return <section className="ds-moldura" aria-labelledby="sonhos-sinais">
    <h2 id="sonhos-sinais" className="ds-titulo-ornado">Os seus sinais</h2>
    <p>{sinais.length ? TEXTOS_DOS_SONHOS.sinais : TEXTOS_DOS_SONHOS.sinaisVazio}</p>
    {sinais.length > 0 && <ul className="sonhos-sinais">{sinais.map(item => <li key={item.etiqueta}><strong>{item.etiqueta}</strong><span>{item.vezes} sonhos</span></li>)}</ul>}
    <nav className="compendio-ligacoes" aria-label="O diário"><Link className="ds-elo" to="/repouso?aba=sonhos">{sinais.length ? 'Abrir o diário de sonhos' : 'Começar o diário de sonhos'}</Link></nav>
    {sinais.length > 0 && <p className="liceu-nota">{TEXTOS_DOS_SONHOS.sinaisNota}</p>}
  </section>;
}

/** O que apareceu no sonho vira uma pergunta, e nunca um sentido pronto. */
function ConversarComOSonho() {
  const [qual, setQual] = useState<string | null>(null), [vez, setVez] = useState(0), figura = FIGURAS.find(item => item.id === qual);
  return <section className="ds-moldura" aria-labelledby="sonhos-conversar">
    <h2 id="sonhos-conversar" className="ds-titulo-ornado">Conversar com o sonho</h2>
    <p>{TEXTOS_DOS_SONHOS.figuras}</p>
    <div className="cenas-gestos sonhos-figuras" role="group" aria-label="O que apareceu">{FIGURAS.map(item => <button key={item.id} type="button" aria-pressed={item.id === qual} onClick={() => { setQual(item.id); setVez(0); }}>{item.nome}</button>)}</div>
    <div role="status" className="sonhos-agora">{figura && <p className="altar-frase">{figura.perguntas[vez]}</p>}</div>
    {figura && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setVez((vez + 1) % figura.perguntas.length)}>Outra pergunta</button></div>}
    {figura && <nav className="compendio-ligacoes" aria-label="Responder"><Link className="ds-elo" to="/diario">Responder no Meu diário</Link></nav>}
    <nav className="compendio-ligacoes" aria-label="Mais sobre Jung"><Link className="ds-elo" to="/altar?jung=">Jung e o inconsciente, a página inteira</Link></nav>
    <p className="liceu-nota">{TEXTOS_DOS_SONHOS.figurasNota}</p>
  </section>;
}

function Estante() {
  const sala = acharSala(SALAS_DOS_SONHOS, 'estante')!;
  return <section className="ds-moldura" aria-labelledby="sonhos-sala">
    <h2 id="sonhos-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <img className="bruxaria-cena" src={cena('estante')} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <p>{sala.abertura}</p>
    <dl>{TEXTOS_DOS_SONHOS.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DOS_SONHOS.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DOS_SONHOS.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
    <p className="liceu-nota">{TEXTOS_DOS_SONHOS.deOnde}</p>
  </section>;
}
