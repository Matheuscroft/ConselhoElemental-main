/** A tradição celta (ADR-031, seção 32): um bosque é o desenho e o índice, e cada parte dele abre uma sala, uma por vez. Mora em `/altar?celta=…`, com o nome de uma sala ou de uma cena. Ler não dá pontos, e nada do que se escreve aqui é guardado. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { MAXIMO_DO_OGHAM, OGHAM, SALAS_DO_BOSQUE, SITUACOES_DO_BOSQUE, TEXTOS_DO_BOSQUE, escreverEmOgham, type LetraDoOgham, type SalaDoBosqueId } from '@/lib/altar/guias/celta';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';

const cena = (id: string) => `/compendio/celta/cenas/${id}.webp`;

export default function PaginaCelta({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  // Sem pedido, começa pelas árvores, que é por onde se entra num bosque.
  const pedida = acharSala(SALAS_DO_BOSQUE, aberta), sala = pedida ?? acharSala(SALAS_DO_BOSQUE, 'arvores')!, abrir = (id: string) => setParams({ celta: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaDoBosqueId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da tradição celta"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Tradição celta</h1><p>{TEXTOS_DO_BOSQUE.abertura}</p></header>

    <section aria-labelledby="celta-bosque">
      <h2 id="celta-bosque" className="ds-titulo-ornado">O bosque</h2>
      <nav className="casa-bruxa" aria-label="Escolher a parte do bosque">
        <img src={cena('bosque')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DO_BOSQUE.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DO_BOSQUE.mapa}</p>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'historia' ? <Historia /> : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="celta-sala" aoAbrir={abrir} aoUsar={setUsar}
        frases={sala.id === 'direcoes' ? { titulo: TEXTOS_DO_BOSQUE.direcoes, itens: SITUACOES_DO_BOSQUE } : undefined} Depois={sala.id === 'arvores' ? NomeNaPedra : undefined} />}
    </div>

    <section className="ds-moldura" aria-labelledby="celta-cuidado">
      <h2 id="celta-cuidado" className="ds-titulo-ornado">Com respeito</h2>
      <p>{TEXTOS_DO_BOSQUE.aviso}</p>
      <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to="/altar?aba=rituais&modelo=tres-velas">Três velas</Link></div>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?aba=rituais&modelo=cinco-riachos">Os cinco riachos</Link><Link className="ds-elo" to="/altar?roda=">A Roda do Ano</Link><Link className="ds-elo" to="/altar?compendio=paganismo-celta">Paganismo celta</Link><Link className="ds-elo" to="/altar?compendio=druidismo-moderno">Druidismo moderno</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

const PASSO = 9, FOLGA = 14, EIXO = 60;
/** Os riscos de uma letra, de baixo para cima: de um lado, do outro, atravessados ou curtos, conforme a família. */
const RISCO: Record<LetraDoOgham['familia'], (y: number) => string> = { 1: y => `M${EIXO} ${y}h30`, 2: y => `M${EIXO} ${y}h-30`, 3: y => `M${EIXO - 26} ${y + 9}L${EIXO + 26} ${y - 9}`, 4: y => `M${EIXO - 9} ${y}h18` };

/** As letras na aresta de uma pedra. */
function Ogham({ letras, nome }: { letras: readonly LetraDoOgham[]; nome: string }) {
  const altura = letras.reduce((soma, item) => soma + item.riscos * PASSO + FOLGA, 0) + 44, riscos: string[] = [];
  let y = altura - 28;
  for (const item of letras) { for (let i = 0; i < item.riscos; i++, y -= PASSO) riscos.push(RISCO[item.familia](y)); y -= FOLGA; }
  return <svg className="celta-pedra" viewBox={`0 0 ${EIXO * 2} ${altura}`} style={{ aspectRatio: `${EIXO * 2} / ${altura}` }} role="img" aria-label={`${nome} em ogham: ${letras.map(item => item.nome).join(', ')}`}>
    <path className="celta-rocha" d={`M10 ${altura - 4}L6 ${altura * .4}Q8 14 42 5Q${EIXO + 8} -1 ${EIXO + 28} 9Q${EIXO * 2 - 8} 18 ${EIXO * 2 - 6} ${altura * .36}L${EIXO * 2 - 9} ${altura - 4}Z`} />
    <path className="celta-aresta" d={`M${EIXO} ${altura - 12}V16`} /><path className="celta-riscos" d={riscos.join('')} />
  </svg>;
}

/** O nome da pessoa em ogham. Fechou a página, acabou. */
function NomeNaPedra() {
  const [nome, setNome] = useState(''), letras = escreverEmOgham(nome);
  return <section className="ds-moldura" aria-labelledby="celta-ogham">
    <h2 id="celta-ogham" className="ds-titulo-ornado">Seu nome na pedra</h2>
    <p>{TEXTOS_DO_BOSQUE.ogham}</p>
    <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={MAXIMO_DO_OGHAM} autoComplete="off" onChange={evento => setNome(evento.target.value)} /></label>
    {letras.length > 0 && <>
      <Ogham letras={letras} nome={nome.trim()} />
      <dl className="celta-letras">{letras.map((item, i) => <div key={i}><dt>{item.letra}, {item.nome}</dt><dd>{item.sentido}</dd></div>)}</dl>
    </>}
    <details className="altar-grupo"><summary>As vinte letras <small>{OGHAM.length}</small></summary>
      <dl className="celta-letras">{OGHAM.map(item => <div key={item.letra}><dt>{item.letra}, {item.nome}</dt><dd>{item.sentido}. Árvore: {item.arvore}</dd></div>)}</dl>
      <p className="liceu-nota">O primeiro sentido é o dos estudiosos. A árvore é a da tradição medieval.</p>
    </details>
    <p className="liceu-nota">O ogham não tem J, K, P, V, W, X nem Y. Usamos a letra mais próxima.</p>
  </section>;
}

function Historia() {
  const listas = [['hoje', 'Como se vive hoje', TEXTOS_DO_BOSQUE.hoje], ['historia', 'A história, sem mito', TEXTOS_DO_BOSQUE.historia]] as const;
  return <>
    <section className="ds-moldura" aria-labelledby="celta-sala">
      <h2 id="celta-sala" className="ds-titulo-ornado">Quatro festas da Irlanda</h2>
      <ul className="budismo-escolas">{TEXTOS_DO_BOSQUE.festas.map(item => <li key={item.id}><img className="bruxaria-cena" src={cena(item.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /><h3>{item.nome}</h3><p>{item.texto}</p></li>)}</ul>
      <nav className="compendio-ligacoes" aria-label="As datas das festas"><Link className="ds-elo" to="/altar?roda=">As datas no seu hemisfério</Link></nav>
    </section>
    {listas.map(([id, titulo, itens]) => <section key={id} className="ds-moldura" aria-labelledby={`celta-${id}`}>
      <h2 id={`celta-${id}`} className="ds-titulo-ornado">{titulo}</h2>
      <dl>{itens.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      {id === 'historia' && <>
        <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DO_BOSQUE.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DO_BOSQUE.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
        <p className="liceu-nota">{TEXTOS_DO_BOSQUE.deOnde}</p>
      </>}
    </section>)}
  </>;
}
