import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { HISTORIAS, LADOS_DO_AR, TEXTOS_DA_KUNDALINI, fioDe, historiaDe, ladoDe, type LadoId } from '@/lib/altar/guias/kundalini';
import type { CenaDeSala } from '@/lib/altar/guias/salas';
import { chakraPorId } from '@/lib/chakras/chakras';
import { CenasDaSala } from './CenasDaSala';
import { CorpoSutil } from './CorpoSutil';
import { UsarNaVida } from './UsarNaVida';

const cena = (id: string) => `/compendio/kundalini/cenas/${id}.webp`, MESMO_LUGAR = { mesmoLugar: true }, SECOES = ['ar', 'tantra', 'cuidado'];

/** A Kundalini e o corpo sutil: `/altar?kundalini=`, vazio, com um fio, um centro, uma das quatro histórias, `ar`, `tantra` ou `cuidado`. Nada aqui se guarda nem vale pontos. */
export default function PaginaDaKundalini({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), corpo = useRef<HTMLDivElement>(null), historias = useRef<HTMLDivElement>(null);
  const abrir = (id: string) => setParams({ kundalini: id }, { replace: true, state: MESMO_LUGAR });
  useEffect(() => {
    if (state?.mesmoLugar) return;
    const alvo = historiaDe(aberta) ? historias.current : fioDe(aberta) || chakraPorId(aberta) ? corpo.current : SECOES.includes(aberta) ? document.getElementById(`kundalini-${aberta}`) : null;
    if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Kundalini"><Link className="ds-elo" to="/altar?aba=caminhos"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Kundalini</h1><p>{TEXTOS_DA_KUNDALINI.abertura}</p></header>

    <div ref={corpo}><CorpoSutil aberta={aberta} desenho={cena('corpo')} aoAbrir={abrir} /></div>

    <div ref={historias} className="alquimia-sala"><CenasDaSala sala={HISTORIAS} aberta={historiaDe(aberta)?.id ?? ''} desenho={cena} rotulo="kundalini-historias" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <LuaOuSol />

    <section className="ds-moldura" aria-labelledby="kundalini-tantra">
      <h2 id="kundalini-tantra" className="ds-titulo-ornado">Tantra sem mito</h2>
      <img className="kund-cena" src={cena('tear')} alt="" width={960} height={720} loading="lazy" decoding="async" />
      <p>{TEXTOS_DA_KUNDALINI.tantra}</p>
      <dl className="kund-mitos">{TEXTOS_DA_KUNDALINI.mitos.map(item => <div key={item.mito}><dt>“{item.mito}”</dt><dd>{item.fato}</dd></div>)}</dl>
      <nav className="compendio-ligacoes" aria-label="Mais sobre o Tantra"><Link className="ds-elo" to="/altar?compendio=tantra">A ficha do Tantra</Link><Link className="ds-elo" to="/altar?hinduismo=">O hinduísmo por dentro</Link></nav>
    </section>

    <section className="ds-moldura" aria-labelledby="kundalini-cuidado">
      <h2 id="kundalini-cuidado" className="ds-titulo-ornado">Com calma</h2>
      <p>{TEXTOS_DA_KUNDALINI.calma}</p>
      <ul className="kund-calmas">{TEXTOS_DA_KUNDALINI.calmas.map(item => <li key={item.para}><Link to={item.para}><strong>{item.nome}</strong><small>{item.texto}</small></Link></li>)}</ul>
      <h3>Sinais de parar</h3>
      <p>{TEXTOS_DA_KUNDALINI.sentir}</p>
      <p>{TEXTOS_DA_KUNDALINI.pareSe}</p>
      <ul className="kund-parar">{TEXTOS_DA_KUNDALINI.parar.map(item => <li key={item}>{item}</li>)}</ul>
      <p><strong>{TEXTOS_DA_KUNDALINI.depois}</strong></p>
      <p>{TEXTOS_DA_KUNDALINI.antes}</p>
      <p className="liceu-nota">{TEXTOS_DA_KUNDALINI.socorro} Para conversar, a qualquer hora: <a href="tel:188">188</a> (CVV).</p>
    </section>

    <section className="ds-moldura" aria-labelledby="kundalini-historia">
      <h2 id="kundalini-historia" className="ds-titulo-ornado">História sem mito</h2>
      <dl>{TEXTOS_DA_KUNDALINI.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_KUNDALINI.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_KUNDALINI.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DA_KUNDALINI.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/chakras">Os chakras</Link><Link className="ds-elo" to="/altar?yoga=tipos">Kundalini Yoga e os outros tipos</Link></nav>
    </section>

    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** Por qual narina o ar passa mais agora, e o que a tradição lê nisso. */
function LuaOuSol() {
  const [escolhido, setEscolhido] = useState<LadoId>(), lado = ladoDe(escolhido);
  return <section className="ds-moldura" aria-labelledby="kundalini-ar">
    <h2 id="kundalini-ar" className="ds-titulo-ornado">Lua ou Sol?</h2>
    <img className="kund-cena" src={cena('rios')} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <p>{TEXTOS_DA_KUNDALINI.ar}</p>
    <div className="cenas-gestos kund-lados" role="group" aria-label="Por onde o ar passa mais">{LADOS_DO_AR.map(item => <button key={item.id} type="button" aria-pressed={item.id === escolhido} onClick={() => setEscolhido(item.id)}>{item.nome}</button>)}</div>
    <div className="kund-conta" aria-live="polite">{lado && <><h3>{lado.titulo}</h3><p>{lado.texto}</p><p>{lado.combina}</p></>}</div>
    <p className="liceu-nota">{TEXTOS_DA_KUNDALINI.ciencia}</p>
  </section>;
}
