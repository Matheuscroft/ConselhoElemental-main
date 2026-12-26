/** A magia elemental (ADR-031, seção 33): uma ilha é o desenho e o índice, e cada parte dela abre uma sala, uma por vez. Mora em `/altar?elemental=…`, com o nome de uma sala ou de uma cena. Ler e responder não dão pontos, e nada do que se responde aqui é guardado. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { DISCORDAM, FALTA_HOJE, PELO_MUNDO, PERGUNTAS_DO_ELEMENTO, RETRATOS, SALAS_ELEMENTAIS, TEXTOS_ELEMENTAIS, meuElemento, type RetratoDoElemento, type SalaElementalId } from '@/lib/altar/guias/elemental';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import type { ElementId } from '@/types';
import { CenasDaSala } from './CenasDaSala';
import { ComoEstouHoje } from './ComoEstouHoje';
import { UsarNaVida } from './UsarNaVida';

const cena = (id: string) => `/compendio/elemental/cenas/${id}.webp`;

export default function PaginaElemental({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<Pick<CenaDeSala, 'nome' | 'observe' | 'gestos'> | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  // Sem pedido, começa pelo fogo.
  const pedida = acharSala(SALAS_ELEMENTAIS, aberta), sala = pedida ?? acharSala(SALAS_ELEMENTAIS, 'fogo')!, retrato = Object.hasOwn(RETRATOS, sala.id) ? RETRATOS[sala.id as ElementId] : undefined;
  const abrir = (id: string) => setParams({ elemental: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaElementalId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da magia elemental"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Magia elemental</h1><p>{TEXTOS_ELEMENTAIS.abertura}</p></header>

    <section aria-labelledby="elemental-ilha">
      <h2 id="elemental-ilha" className="ds-titulo-ornado">A ilha</h2>
      <nav className="casa-bruxa" aria-label="Escolher a parte da ilha">
        <img src={cena('ilha')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_ELEMENTAIS.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_ELEMENTAIS.mapa}</p>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'historia' ? <Historia /> : sala.id === 'espelho' ? <Espelho aoAbrir={entrar} aoUsar={setUsar} /> : sala.id === 'estou' ? <ComoEstouHoje nome={sala.nome} abertura={sala.abertura} aoUsar={setUsar} /> : sala.id === 'mundo' ? <PeloMundo /> : <>
        <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="elemental-sala" aoAbrir={abrir} aoUsar={setUsar} />
        {retrato && <Retrato retrato={retrato} />}
      </>}
    </div>

    <section className="ds-moldura" aria-labelledby="elemental-cuidado">
      <h2 id="elemental-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS_ELEMENTAIS.aviso}</p>
      <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to="/altar?aba=rituais&modelo=quatro-elementos">Ritual dos quatro</Link></div>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?aba=rituais&modelo=o-que-falta-hoje">Chamar o que falta</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=espelho-dos-quatro">O espelho dos quatro</Link><Link className="ds-elo" to="/altar?bruxaria=">Bruxaria</Link><Link className="ds-elo" to="/pilares">Os quatro pilares</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** O que o elemento representa e onde ele aparece, tudo da mesma linha. */
function Retrato({ retrato }: { retrato: RetratoDoElemento }) {
  return <>
    <section className="ds-moldura" aria-labelledby="elemental-retrato">
      <h2 id="elemental-retrato" className="ds-titulo-ornado">{retrato.nome}</h2>
      <img className="bruxaria-cena" src={cena(retrato.id)} alt="" width={960} height={720} loading="lazy" decoding="async" />
      <p className="altar-frase">{retrato.qualidades}</p>
      <dl>{retrato.linhas.map(([nome, texto]) => <div key={nome}><dt>{nome}</dt><dd>{texto}</dd></div>)}</dl>
      <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to={retrato.pilar}>Abrir o pilar {retrato.nome}</Link></nav>
    </section>
    <section className="ds-moldura" aria-labelledby="elemental-aparece">
      <h2 id="elemental-aparece" className="ds-titulo-ornado">{TEXTOS_ELEMENTAIS.aparece}</h2>
      <dl>{retrato.aparece.map(([nome, texto]) => <div key={nome}><dt>{nome}</dt><dd>{texto}</dd></div>)}</dl>
      <p className="liceu-nota">{retrato.id === 'fogo' || retrato.id === 'ar' ? DISCORDAM.lamina : DISCORDAM.estacao}</p>
    </section>
  </>;
}

const nomes = (ids: readonly ElementId[]) => new Intl.ListFormat('pt-BR').format(ids.map(id => RETRATOS[id].nome));
const Cartoes = ({ ids, aoAbrir }: { ids: readonly ElementId[]; aoAbrir: (id: ElementId) => void }) => <ul className="bruxaria-achados">{ids.map(id => <li key={id}><button type="button" onClick={() => aoAbrir(id)}><img src={cena(id)} alt="" width={960} height={720} loading="lazy" decoding="async" /><strong>{RETRATOS[id].nome}</strong><small>{RETRATOS[id].linhas[0][1]}</small></button></li>)}</ul>;

/** Seis perguntas, e o que falta hoje. Fechou a página, acabou. */
function Espelho({ aoAbrir, aoUsar }: { aoAbrir: (id: ElementId) => void; aoUsar: (cena: CenaDeSala) => void }) {
  const [respostas, setRespostas] = useState<readonly (number | undefined)[]>([]), [frase, setFrase] = useState(''), sala = acharSala(SALAS_ELEMENTAIS, 'espelho')!, achado = meuElemento(respostas), hoje = FALTA_HOJE.find(item => item.frase === frase);
  const pratica = hoje && acharSala(SALAS_ELEMENTAIS, hoje.elemento)?.cenas.find(item => item.id === hoje.cena);
  return <>
    <section className="ds-moldura" aria-labelledby="elemental-sala">
      <h2 id="elemental-sala" className="ds-titulo-ornado">{sala.nome}</h2>
      <img className="bruxaria-cena" src={cena('espelho')} alt="" width={960} height={720} loading="lazy" decoding="async" />
      <p>{sala.abertura}</p>
      <div className="bruxaria-perguntas">{PERGUNTAS_DO_ELEMENTO.map(({ pergunta, respostas: opcoes }, i) => <div key={pergunta} role="group" aria-labelledby={`elemental-p${i}`}>
        <h3 id={`elemental-p${i}`}>{pergunta}</h3>
        <div className="ds-fichas">{opcoes.map((opcao, n) => <button key={opcao.texto} type="button" aria-pressed={respostas[i] === n} onClick={() => setRespostas(antes => PERGUNTAS_DO_ELEMENTO.map((_, j) => j === i ? n : antes[j]))}>{opcao.texto}</button>)}</div>
      </div>)}</div>
      <div role="status" className="elemental-hoje">{achado ? <>
        <p className="altar-frase">Hoje você se parece mais com {nomes(achado.mais)}.</p>
        <Cartoes ids={achado.mais} aoAbrir={aoAbrir} />
        <p className="altar-frase">{achado.menos.length > 1 ? 'Apareceram menos' : 'Apareceu menos'}: {nomes(achado.menos)}.</p>
        <Cartoes ids={achado.menos} aoAbrir={aoAbrir} />
        <p className="liceu-nota">{TEXTOS_ELEMENTAIS.espelho}</p>
      </> : <p className="liceu-nota altar-quieto">Responda às seis para ver.</p>}</div>
    </section>
    <section className="ds-moldura" aria-labelledby="elemental-hoje">
      <h2 id="elemental-hoje" className="ds-titulo-ornado">Que elemento falta hoje?</h2>
      <p>{TEXTOS_ELEMENTAIS.hoje}</p>
      <div className="cenas-gestos" role="group" aria-label="Como está o seu dia">{FALTA_HOJE.map(item => <button key={item.frase} type="button" aria-pressed={item.frase === frase} onClick={() => setFrase(item.frase)}>{item.frase}</button>)}</div>
      <div role="status" className="elemental-hoje">{hoje && pratica && <>
        <img className="bruxaria-cena" src={cena(pratica.id)} alt="" width={960} height={720} decoding="async" />
        <p className="altar-frase">{RETRATOS[hoje.elemento].nome}: {pratica.nome.toLowerCase()}</p>
        <p>{hoje.porque}</p>
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoUsar(pratica)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
      </>}</div>
    </section>
  </>;
}

/** Cada tradição com o que tem de parecido e de diferente. Quem já tem página ganha o caminho até ela. */
function PeloMundo() {
  const sala = acharSala(SALAS_ELEMENTAIS, 'mundo')!;
  return <>
    <section className="ds-moldura" aria-labelledby="elemental-sala">
      <h2 id="elemental-sala" className="ds-titulo-ornado">{sala.nome}</h2>
      <p>{sala.abertura}</p>
    </section>
    {PELO_MUNDO.map(grupo => <section key={grupo.id} className="ds-moldura" aria-labelledby={`elemental-${grupo.id}`}>
      <h2 id={`elemental-${grupo.id}`} className="ds-titulo-ornado">{grupo.nome}</h2>
      <p>{grupo.texto}</p>
      <ul className="budismo-escolas elemental-mundo">{grupo.itens.map(item => <li key={item.id}>
        <img className="bruxaria-cena" src={item.desenho} alt="" width={960} height={720} loading="lazy" decoding="async" />
        <h3>{item.nome}</h3>
        <p className="altar-frase">{item.conta}</p>
        <p>{item.texto}</p>
        <dl><div><dt>O que é parecido</dt><dd>{item.igual}</dd></div><div><dt>O que é diferente</dt><dd>{item.diferente}</dd></div></dl>
        {item.atalho && <nav className="compendio-ligacoes" aria-label={`Mais sobre ${item.nome}`}><Link className="ds-elo" to={item.atalho.para}>{item.atalho.rotulo}</Link></nav>}
      </li>)}</ul>
    </section>)}
  </>;
}

function Historia() {
  const listas = [['ficcao', 'Ficção e prática', TEXTOS_ELEMENTAIS.ficcao], ['historia', 'A história, sem mito', TEXTOS_ELEMENTAIS.historia]] as const;
  return <>{listas.map(([id, titulo, itens]) => <section key={id} className="ds-moldura" aria-labelledby={`elemental-${id}`}>
    <h2 id={`elemental-${id}`} className="ds-titulo-ornado">{titulo}</h2>
    {id === 'ficcao' && <img className="bruxaria-cena" src={cena('ficcao')} alt="" width={960} height={720} loading="lazy" decoding="async" />}
    <dl>{itens.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    {id === 'historia' && <>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_ELEMENTAIS.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_ELEMENTAIS.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_ELEMENTAIS.deOnde}</p>
    </>}
  </section>)}</>;
}
