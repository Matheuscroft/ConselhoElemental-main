import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Folha } from '@/components/ui/Folha';
import { COSTUMES, ESPERAR, OLHARES, PECAS, PERGUNTAS, QUATRO_VELAS, TEXTOS_DA_MAGIA, olharDe, porOndeComecar, type Costume, type OlharId, type PecaId, type RespostasDeComeco, type VelaId } from '@/lib/altar/guias/magia';
import type { CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';

const cena = (id: string) => `/compendio/magia/cenas/${id}.webp`, MESMO_LUGAR = { mesmoLugar: true };
/** Onde cada raio chega na borda do desenho, que tem 1200 de lado. */
const RAIOS = [20, 262, 505, 747, 990];
const NOME_DA_PECA: Readonly<Record<PecaId, string>> = { intencao: 'A intenção', simbolo: 'O símbolo', gesto: 'O gesto', palavra: 'A palavra', momento: 'A hora e o lugar' };

/** O que é magia: a porta de entrada do Altar. Nada aqui se guarda nem vale pontos. */
export default function PaginaDaMagia({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [costume, setCostume] = useState<Costume | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), pecas = useRef<HTMLDivElement>(null), respostas = useRef<HTMLElement>(null);
  const olhar = olharDe(aberta), abrir = (id: string) => setParams({ magia: id }, { replace: true, state: MESMO_LUGAR });
  useEffect(() => {
    if (state?.mesmoLugar) return;
    if (PECAS.cenas.some(item => item.id === aberta)) pecas.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else if (olhar) respostas.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação de O que é magia"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>O que é magia</h1><p>{TEXTOS_DA_MAGIA.abertura}</p></header>

    <section ref={respostas} className="magia-respostas" aria-labelledby="magia-respostas">
      <h2 id="magia-respostas" className="ds-titulo-ornado">Cinco respostas</h2>
      <Prisma olhar={olhar?.id} aoAbrir={abrir} />
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_MAGIA.prisma}</p>
      <div className="magia-olhar" aria-live="polite">{olhar && <article className="ds-moldura" key={olhar.id} style={{ '--cor': olhar.cor } as CSSProperties}>
        <header><h3>{olhar.nome}</h3><p>{olhar.tema}</p></header>
        <dl>{olhar.linhas.map(([nome, texto]) => <div key={nome}><dt>{nome}</dt><dd>{texto}</dd></div>)}</dl>
        <p className="altar-frase">{olhar.observe}</p>
      </article>}</div>
      <div className="ds-campo"><span>O que é magia para você?</span><div className="cenas-gestos" role="group" aria-label="O que é magia para você?">{OLHARES.map(item => <button key={item.id} type="button" aria-pressed={item.id === olhar?.id} onClick={() => { abrir(item.id); respostas.current?.scrollIntoView({ block: 'start' }); }}>{item.frase}</button>)}</div></div>
    </section>

    <div ref={pecas} className="alquimia-sala"><CenasDaSala sala={PECAS} aberta={aberta} desenho={id => cena(`peca-${id}`)} rotulo="magia-pecas" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <section className="ds-moldura" aria-labelledby="magia-costumes">
      <h2 id="magia-costumes" className="ds-titulo-ornado">Você já faz</h2>
      <p>{TEXTOS_DA_MAGIA.jaFaz}</p>
      <div className="magia-costumes" role="group" aria-label="Costumes">{COSTUMES.map(item => <button key={item.id} type="button" onClick={() => setCostume(item)}><img src={cena(`costume-${item.id}`)} alt="" width={600} height={450} loading="lazy" decoding="async" /><span>{item.nome}</span></button>)}</div>
    </section>

    <Velas />

    <section className="ds-moldura" aria-labelledby="magia-esperar">
      <h2 id="magia-esperar" className="ds-titulo-ornado">O que esperar</h2>
      <p>{TEXTOS_DA_MAGIA.esperar}</p>
      <div className="magia-esperar">
        <div><h3>Pode dar</h3><ul className="budismo-acertar">{ESPERAR.da.map(item => <li key={item}>{item}</li>)}</ul></div>
        <div><h3>Não substitui</h3><ul className="budismo-acertar">{ESPERAR.naoSubstitui.map(item => <li key={item}>{item}</li>)}</ul></div>
      </div>
    </section>

    <PorOndeComecar />

    <section className="ds-moldura" aria-labelledby="magia-historia">
      <h2 id="magia-historia" className="ds-titulo-ornado">História sem mito</h2>
      <dl>{TEXTOS_DA_MAGIA.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_MAGIA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_MAGIA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DA_MAGIA.deOnde}</p>
    </section>
    <section className="ds-moldura" aria-labelledby="magia-cuidado">
      <h2 id="magia-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <ul className="budismo-acertar">{TEXTOS_DA_MAGIA.cuidados.map(item => <li key={item}>{item}</li>)}</ul>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?aba=rituais">Montar um ritual</Link><Link className="ds-elo" to="/altar?aba=caminhos">Todos os caminhos</Link><Link className="ds-elo" to="/altar?compendio">O Compêndio</Link></nav>
    </section>

    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
    {costume && <Folha titulo={costume.nome} descricao="As cinco peças estão aqui." aoFechar={() => setCostume(null)} className="liceu modulo-altar"><div className="altar-folha-corpo magia-costume">
      <img src={cena(`costume-${costume.id}`)} alt="" width={600} height={450} decoding="async" />
      <dl>{(Object.keys(NOME_DA_PECA) as PecaId[]).map(id => <div key={id}><dt>{NOME_DA_PECA[id]}</dt><dd>{costume.pecas[id]}</dd></div>)}</dl>
      <p className="liceu-nota">{costume.nota}</p>
    </div></Folha>}
  </div>;
}

/** Uma luz entra e sai em cinco cores. O raio escolhido acende, e os outros recuam. */
function Prisma({ olhar, aoAbrir }: { olhar?: OlharId; aoAbrir: (id: OlharId) => void }) {
  return <div className="magia-prisma" role="group" aria-label="Quem responde">
    <img src={cena('prisma')} alt="" width={960} height={960} decoding="async" />
    <svg viewBox="0 0 1200 1200" aria-hidden="true">
      <defs>{OLHARES.map(item => <linearGradient key={item.id} id={`magia-raio-${item.id}`} x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".16" stopColor={item.cor} /><stop offset="1" stopColor={item.cor} stopOpacity=".72" /></linearGradient>)}</defs>
      {OLHARES.map((item, i) => <path key={item.id} data-aceso={item.id === olhar || undefined} data-quieto={(olhar && item.id !== olhar) || undefined} fill={`url(#magia-raio-${item.id})`} d={`M492 ${508 + i * 9}L1200 ${RAIOS[i] - 58}V${RAIOS[i] + 58}L494 ${517 + i * 9}Z`} />)}
    </svg>
    {OLHARES.map((item, i) => <button key={item.id} type="button" aria-pressed={item.id === olhar} style={{ '--cor': item.cor, insetBlockStart: `${8.7 + i * 16.9}%` } as CSSProperties} onClick={() => aoAbrir(item.id)}><span><i aria-hidden="true" />{item.curto}</span></button>)}
  </div>;
}

function Velas() {
  const [escolhida, setEscolhida] = useState<VelaId>('magia'), vela = QUATRO_VELAS.find(item => item.id === escolhida)!;
  return <section className="ds-moldura" aria-labelledby="magia-velas">
    <h2 id="magia-velas" className="ds-titulo-ornado">Quatro velas</h2>
    <p>{TEXTOS_DA_MAGIA.velas}</p>
    <div className="magia-velas" role="group" aria-label="Escolher uma vela">
      <img src={cena('velas')} alt="" width={960} height={576} loading="lazy" decoding="async" />
      {QUATRO_VELAS.map(item => <button key={item.id} type="button" aria-label={item.nome} aria-pressed={item.id === escolhida} onClick={() => setEscolhida(item.id)} />)}
    </div>
    <div className="magia-vela" aria-live="polite"><h3>{vela.nome}</h3><p className="altar-frase">“{vela.uso}”</p><p>{vela.texto}</p></div>
    <p className="liceu-nota">{TEXTOS_DA_MAGIA.fronteira}</p>
  </section>;
}

function PorOndeComecar() {
  const [respostas, setRespostas] = useState<RespostasDeComeco>({}), palpites = porOndeComecar(respostas), faltam = PERGUNTAS.filter(item => !respostas[item.id]).length;
  return <section className="ds-moldura" aria-labelledby="magia-comecar">
    <h2 id="magia-comecar" className="ds-titulo-ornado">Por onde começar</h2>
    <p>{TEXTOS_DA_MAGIA.comecar}</p>
    {PERGUNTAS.map(item => <div key={item.id} className="ds-campo"><span>{item.pergunta}</span><div className="cenas-gestos magia-opcoes" role="group" aria-label={item.pergunta}>{item.opcoes.map(opcao => <button key={opcao.id} type="button" aria-pressed={respostas[item.id] === opcao.id} onClick={() => setRespostas({ ...respostas, [item.id]: opcao.id })}>{opcao.nome}</button>)}</div></div>)}
    <div className="magia-palpites" aria-live="polite">{palpites.length ? <>
      <h3>Experimente</h3>
      <ul className="liceu-lista liceu-fios">{palpites.map(item => <li key={item.id}><Link className="altar-pratica" to={item.para}><strong>{item.nome}</strong><small>{item.texto}</small></Link></li>)}</ul>
      <p className="liceu-nota">É só um palpite. Se outro caminho te chamar, vá por ele.</p>
    </> : <p className="liceu-nota altar-quieto">{faltam === 1 ? 'Falta uma resposta.' : `Faltam ${faltam} respostas.`}</p>}</div>
  </section>;
}
