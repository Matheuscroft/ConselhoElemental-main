/** Adivinhação e vidência (ADR-031, seção 63): uma sala à noite é o desenho e o índice, e cada lugar dela abre uma fila de cenas, uma por vez. Mora em `/altar?videncia=…`, com o nome de um lugar ou de uma cena. Olhar a água, a borra sorteada, o símbolo e a troca de pergunta não guardam nada: quem quer registrar vai ao Oráculo. Ler e tocar não dão pontos. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { MINUTOS_DE_OLHAR, OUTRAS_PERGUNTAS, SALAS_DA_VIDENCIA, SIMBOLOS_DO_TESTE, TEXTOS_DA_VIDENCIA, VISTOS, LEITURA_DO_SIMBOLO, sortearBorra, type SalaDaVidenciaId } from '@/lib/altar/guias/videncia';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';
import './protecao.css';
import './videncia.css';

const cena = (id: string) => `/compendio/videncia/cenas/${id}.webp`;
const DEPOIS = { agua: OlharAAgua, xicara: MinhaXicara, cadeira: OSimbolo, porta: OutraPergunta } as const;
const NOTAS: Partial<Record<SalaDaVidenciaId, string>> = { agua: 'Mais abaixo, uma tigela para olhar.', xicara: 'Mais abaixo, uma xícara para você ler.', cadeira: 'Mais abaixo, um símbolo que lê você.', porta: 'Mais abaixo, troque a sua pergunta por outra.' };

export default function PaginaDaVidencia({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  // Sem pedido, começa pela água: foi o primeiro espelho.
  const pedida = acharSala(SALAS_DA_VIDENCIA, aberta), sala = pedida ?? acharSala(SALAS_DA_VIDENCIA, 'agua')!;
  const abrir = (id: string) => setParams({ videncia: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaDaVidenciaId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Adivinhação"><VoltaDaPagina pagina="videncia" /></nav>
    <header className="ds-topo-guia"><h1>Adivinhação e vidência</h1><p>{TEXTOS_DA_VIDENCIA.abertura}</p></header>

    <section aria-labelledby="videncia-mapa">
      <h2 id="videncia-mapa" className="ds-titulo-ornado">A sala</h2>
      <nav className="casa-bruxa" aria-label="Escolher um lugar da sala">
        <img src={cena('sala')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DA_VIDENCIA.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_VIDENCIA.mapa}</p>
      <nav className="compendio-ligacoes" aria-label="No resto do app"><Link className="ds-elo" to="/oraculo">Abrir o Oráculo</Link><Link className="ds-elo" to="/altar?geomancia=">Geomancia</Link><Link className="ds-elo" to="/altar?iching=">I Ching</Link><Link className="ds-elo" to="/altar?compendio=runas">Runas</Link></nav>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'estante' ? <OsLivrosDaSala /> : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="videncia-sala" aoAbrir={abrir} aoUsar={setUsar} nota={NOTAS[sala.id]} Depois={DEPOIS[sala.id as keyof typeof DEPOIS]} />}
    </div>

    <section className="ds-moldura" aria-labelledby="videncia-cuidado">
      <h2 id="videncia-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS_DA_VIDENCIA.aviso}</p>
      <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/altar?aba=rituais&modelo=olhar-na-agua">Ritual de olhar na água</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=uma-boa-pergunta">Ritual de uma boa pergunta</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** Uma tigela escura e um tempo curto. O relógio segue a hora do aparelho, para não atrasar com a tela em segundo plano. */
function OlharAAgua() {
  const [minutos, setMinutos] = useState<number>(3), [ate, setAte] = useState<number | null>(null), [falta, setFalta] = useState(0), [acabou, setAcabou] = useState(false);
  useEffect(() => {
    if (ate === null) return;
    const ver = () => { const resta = Math.max(0, Math.ceil((ate - Date.now()) / 1000)); setFalta(resta); if (!resta) { setAte(null); setAcabou(true); } };
    ver(); const relogio = window.setInterval(ver, 500); return () => window.clearInterval(relogio);
  }, [ate]);
  const comecar = () => { setAcabou(false); setFalta(minutos * 60); setAte(Date.now() + minutos * 60_000); }, parar = () => { setAte(null); setAcabou(true); }, olhando = ate !== null;
  return <section className="ds-moldura" aria-labelledby="videncia-olhar">
    <h2 id="videncia-olhar" className="ds-titulo-ornado">Olhar a água</h2>
    <p>{TEXTOS_DA_VIDENCIA.olhar}</p>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Quanto tempo">{MINUTOS_DE_OLHAR.map(n => <button key={n} type="button" disabled={olhando} aria-pressed={n === minutos} onClick={() => setMinutos(n)}>{n} min</button>)}</div>
    <div className="videncia-tigela" data-olhando={olhando || undefined} aria-hidden="true"><i /><i /><i /></div>
    {olhando && <p className="liceu-nota altar-quieto" role="timer">{Math.floor(falta / 60)}:{String(falta % 60).padStart(2, '0')}</p>}
    <div role="status" className="protecao-agora">{acabou && <p className="altar-frase">{TEXTOS_DA_VIDENCIA.olharFim}</p>}</div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={olhando ? parar : comecar}>{olhando ? 'Parar' : acabou ? 'Olhar de novo' : 'Começar a olhar'}</button></div>
    {acabou && <nav className="compendio-ligacoes" aria-label="Guardar"><Link className="ds-elo" to="/oraculo?arte=espelho">Registrar o que veio, no Oráculo</Link></nav>}
    <p className="liceu-nota">{TEXTOS_DA_VIDENCIA.olharNota}</p>
  </section>;
}

/** Pó sorteado. O que se vê nele vem de quem olha. */
function MinhaXicara() {
  const [borra, setBorra] = useState(() => sortearBorra()), [visto, setVisto] = useState<string | null>(null), item = VISTOS.find(opcao => opcao.id === visto);
  return <section className="ds-moldura" aria-labelledby="videncia-xicara">
    <h2 id="videncia-xicara" className="ds-titulo-ornado">O que você vê?</h2>
    <p>{TEXTOS_DA_VIDENCIA.borra}</p>
    <svg className="videncia-xicara" viewBox="-118 -110 256 220" role="img" aria-label="Uma xícara vista de cima, com manchas de pó no fundo"><circle className="videncia-asa" cx={104} r={22} /><circle className="videncia-louca" r={102} /><circle className="videncia-fundo" r={90} />{borra.map((mancha, i) => <circle key={i} className="videncia-po" cx={mancha.x} cy={mancha.y} r={mancha.r} />)}</svg>
    <div className="cenas-gestos protecao-dois" role="group" aria-label="O que parece">{VISTOS.map(opcao => <button key={opcao.id} type="button" aria-pressed={opcao.id === visto} onClick={() => setVisto(opcao.id)}>{opcao.nome}</button>)}</div>
    <div role="status" className="protecao-agora">{item && <><p className="altar-frase">{item.pergunta}</p><p>{TEXTOS_DA_VIDENCIA.borraResposta}</p></>}</div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { setBorra(sortearBorra()); setVisto(null); }}>Virar outra xícara</button></div>
    <p className="liceu-nota">{TEXTOS_DA_VIDENCIA.borraNota}</p>
  </section>;
}

/** Quatro símbolos e um texto só: mostra por que uma frase larga parece certa. */
function OSimbolo() {
  const [qual, setQual] = useState<string | null>(null), [contou, setContou] = useState(false);
  return <section className="ds-moldura" aria-labelledby="videncia-simbolo">
    <h2 id="videncia-simbolo" className="ds-titulo-ornado">O símbolo que lê você</h2>
    <p>{TEXTOS_DA_VIDENCIA.teste}</p>
    <div className="cenas-gestos protecao-dois" role="group" aria-label="Escolher um símbolo">{SIMBOLOS_DO_TESTE.map(item => <button key={item.id} type="button" aria-pressed={item.id === qual} onClick={() => setQual(item.id)}>{item.nome}</button>)}</div>
    <div role="status" className="protecao-agora">{qual && <p>{LEITURA_DO_SIMBOLO}</p>}{qual && contou && <p className="altar-frase">{TEXTOS_DA_VIDENCIA.testeRevela}</p>}</div>
    {qual && !contou && <div className="ds-campo"><span>Parece com você?</span><div className="ds-fichas ds-fichas--linha" role="group" aria-label="Parece com você?">{['Muito', 'Um pouco', 'Nada'].map(nome => <button key={nome} type="button" aria-pressed={false} onClick={() => setContou(true)}>{nome}</button>)}</div></div>}
    <p className="liceu-nota">{TEXTOS_DA_VIDENCIA.testeNota}</p>
  </section>;
}

/** A pergunta que deixa esperando, e outra que devolve um passo. */
function OutraPergunta() {
  const [qual, setQual] = useState<string | null>(null), item = OUTRAS_PERGUNTAS.find(opcao => opcao.id === qual);
  return <section className="ds-moldura" aria-labelledby="videncia-pergunta">
    <h2 id="videncia-pergunta" className="ds-titulo-ornado">Outra pergunta</h2>
    <p>{TEXTOS_DA_VIDENCIA.pergunta}</p>
    <div className="cenas-gestos" role="group" aria-label="A sua pergunta">{OUTRAS_PERGUNTAS.map(opcao => <button key={opcao.id} type="button" aria-pressed={opcao.id === qual} onClick={() => setQual(opcao.id)}>{opcao.antes}</button>)}</div>
    <div role="status">{item && <dl className="protecao-frases"><div><dt>Pergunte assim</dt><dd>“{item.depois}”</dd></div><div><dt>Um passo</dt><dd>{item.passo}</dd></div></dl>}</div>
    <p className="liceu-nota">{TEXTOS_DA_VIDENCIA.perguntaNota}</p>
  </section>;
}

function OsLivrosDaSala() {
  const sala = acharSala(SALAS_DA_VIDENCIA, 'estante')!;
  return <section className="ds-moldura" aria-labelledby="videncia-sala">
    <h2 id="videncia-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <img className="bruxaria-cena" src={cena('estante')} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <p>{sala.abertura}</p>
    <dl>{TEXTOS_DA_VIDENCIA.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_VIDENCIA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_VIDENCIA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
    <p className="liceu-nota">{TEXTOS_DA_VIDENCIA.deOnde}</p>
  </section>;
}
