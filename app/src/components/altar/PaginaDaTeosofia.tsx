/** A Teosofia (ADR-031, seção 22): os sete corpos são o desenho e o índice, cada um é uma cena que passa de lado, e depois vêm as formas dos sentimentos, os planos, os raios, a viagem, o emblema, as práticas e a história. Mora em `/altar?teosofia=…`. Ler não dá pontos e nada do que se toca aqui é guardado. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { useTrilhoDeCenas } from '@/components/ui/useTrilhoDeCenas';
import { CORPOS_DA_TEOSOFIA, EMBLEMA, FORMAS, PLANOS, PRATICAS, RAIOS, SUASTICA, TEXTOS_DA_TEOSOFIA, TEXTO_DOS_RAIOS, VIAGEM, type CorpoSutilId } from '@/lib/altar/guias/teosofia';
import type { Cena } from '@/lib/altar/guias/tipos';
import { UsarNaVida } from './UsarNaVida';

const IDS = CORPOS_DA_TEOSOFIA.map(corpo => corpo.id);
const cena = (id: string) => `/compendio/teosofia/cenas/${id}.webp`;
type ParaUsar = Pick<Cena, 'nome' | 'observe' | 'gestos' | 'atalho'>;
const no = (x: number, y: number) => ({ insetInlineStart: `${x}%`, insetBlockStart: `${y}%` }) as CSSProperties;

export default function PaginaDaTeosofia({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<ParaUsar | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), corpos = useRef<HTMLElement>(null);
  const { trilho, atual, rolou, irPara } = useTrilhoDeCenas(IDS, aberta, id => setParams({ teosofia: id }, { replace: true, state: MESMO_LUGAR }));
  const mostrar = (id: CorpoSutilId) => { irPara(IDS.indexOf(id)); corpos.current?.scrollIntoView({ block: 'start' }); };
  // Quem chega de fora com um corpo pedido cai nele; sem corpo, começa no desenho.
  useEffect(() => { if (state?.mesmoLugar) return; if (IDS.some(id => id === aberta)) corpos.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Teosofia"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Teosofia</h1><p>{TEXTOS_DA_TEOSOFIA.abertura}</p></header>

    <section aria-labelledby="teosofia-corpos">
      <h2 id="teosofia-corpos" className="ds-titulo-ornado">Os sete corpos</h2>
      <nav className="casa-bruxa" aria-label="Escolher o corpo">
        <img src={cena('corpos')} alt="" width={960} height={1120} decoding="async" />
        {CORPOS_DA_TEOSOFIA.map((corpo, i) => <button key={corpo.id} type="button" aria-current={i === atual || undefined} aria-label={corpo.nome} style={no(corpo.x, corpo.y)} onClick={() => mostrar(corpo.id)}><i aria-hidden="true" /><span aria-hidden="true">{corpo.nome}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_TEOSOFIA.corpos}</p>
    </section>

    <section ref={corpos} className="cenas" aria-labelledby="teosofia-cenas">
      <h2 id="teosofia-cenas" className="ds-titulo-ornado">De dentro para fora</h2>
      <div ref={trilho} className="cenas-trilho" onScroll={rolou}>{CORPOS_DA_TEOSOFIA.map((corpo, i) => <article key={corpo.id} inert={i !== atual} data-atual={i === atual || undefined}>
        <img className="bruxaria-cena" src={cena(corpo.id)} alt="" width={960} height={720} loading="lazy" decoding="async" />
        <header><small>{i + 1} de {IDS.length}</small><h3>{corpo.nome}</h3><p>{corpo.tema}</p></header>
        <dl>
          <div><dt>O que é</dt><dd>{corpo.oQueE}</dd></div>
          <div><dt>Como seria</dt><dd>{corpo.comoSeria}</dd></div>
          <div><dt>Na vida real</dt><dd>{corpo.naVida}</dd></div>
          <div><dt>Observe em você</dt><dd>{corpo.observe}</dd></div>
          <div><dt>Nome antigo</dt><dd>{corpo.nomeAntigo}</dd></div>
          <div><dt>Plano</dt><dd>{corpo.plano}</dd></div>
          {corpo.cuidado && <div><dt>Cuidado</dt><dd>{corpo.cuidado}</dd></div>}
        </dl>
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setUsar(corpo)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
        <nav className="compendio-ligacoes" aria-label={`Mais sobre o corpo ${corpo.nome.toLowerCase()}`}><Link className="ds-elo" to={corpo.atalho.para}>{corpo.atalho.rotulo}</Link></nav>
      </article>)}</div>
      <nav className="bruxaria-indice" aria-label="Passar de corpo">{CORPOS_DA_TEOSOFIA.map((corpo, i) => <button key={corpo.id} type="button" aria-current={i === atual || undefined} aria-label={corpo.nome} onClick={() => mostrar(corpo.id)}><img src={cena(corpo.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /></button>)}</nav>
      <nav className="compendio-ligacoes" aria-label="Os seus corpos"><Link className="ds-elo" to="/corpos">Ver os meus corpos no app</Link></nav>
    </section>

    <Formas aoUsar={setUsar} />
    <Planos />
    <Raios />

    <section className="ds-moldura" aria-labelledby="teosofia-viagem">
      <h2 id="teosofia-viagem" className="ds-titulo-ornado">Carma e volta</h2>
      <img className="bruxaria-cena" src={cena('viagem')} alt="" width={960} height={720} loading="lazy" decoding="async" />
      <p>{VIAGEM.abertura}</p>
      <ol className="wicca-passos">{VIAGEM.passos.map(passo => <li key={passo.nome}><strong>{passo.nome}</strong><p>{passo.texto}</p><small>No dia a dia: {passo.naVida[0].toLowerCase() + passo.naVida.slice(1)}</small></li>)}</ol>
      <p>{VIAGEM.limite}</p>
    </section>

    <Emblema />

    <section className="ds-moldura" aria-labelledby="teosofia-praticas">
      <h2 id="teosofia-praticas" className="ds-titulo-ornado">Para praticar</h2>
      <p>{PRATICAS.abertura}</p>
      <dl>{PRATICAS.itens.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}{'atalho' in item && <><br /><Link className="ds-elo" to={item.atalho.para}>{item.atalho.rotulo}</Link></>}</dd></div>)}</dl>
      <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to={`/altar?aba=rituais&modelo=${PRATICAS.modelo}`}>Subir pelos sete corpos</Link></div>
    </section>

    <section className="ds-moldura" aria-labelledby="teosofia-historia">
      <h2 id="teosofia-historia" className="ds-titulo-ornado">A história, sem mito</h2>
      <dl>{TEXTOS_DA_TEOSOFIA.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_TEOSOFIA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_TEOSOFIA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DA_TEOSOFIA.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?compendio=teosofia">A ficha da Teosofia</Link><Link className="ds-elo" to="/chakras">Chakras</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** Os sentimentos e a forma de cada um: as imagens são os botões, e uma forma aparece de cada vez. */
function Formas({ aoUsar }: { aoUsar: (cena: ParaUsar) => void }) {
  const [id, setId] = useState(FORMAS[0].id), forma = FORMAS.find(item => item.id === id)!;
  return <section className="cenas wicca-faces" aria-labelledby="teosofia-formas">
    <h2 id="teosofia-formas" className="ds-titulo-ornado">Sentimento e forma</h2>
    <p className="cenas-abertura">{TEXTOS_DA_TEOSOFIA.formas}</p>
    <div className="wicca-cinco" role="group" aria-label="Escolher o sentimento">{FORMAS.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} aria-label={item.nome} onClick={() => setId(item.id)}><img src={cena(`forma-${item.id}`)} alt="" width={600} height={600} loading="lazy" decoding="async" /></button>)}</div>
    <article aria-live="polite">
      <img className="bruxaria-cena" src={cena(`forma-${forma.id}`)} alt="" width={600} height={600} loading="lazy" decoding="async" />
      <header><h3>{forma.nome}</h3><p>{forma.tema}</p></header>
      <dl>
        <div><dt>O que é</dt><dd>{forma.oQueE}</dd></div>
        <div><dt>Por que é assim</dt><dd>{forma.porQue}</dd></div>
        <div><dt>Na vida real</dt><dd>{forma.naVida}</dd></div>
        <div><dt>Observe em você</dt><dd>{forma.observe}</dd></div>
        {forma.cuidado && <div><dt>Cuidado</dt><dd>{forma.cuidado}</dd></div>}
      </dl>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoUsar(forma)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
    </article>
    <p className="liceu-nota altar-quieto">{TEXTOS_DA_TEOSOFIA.regras} {TEXTOS_DA_TEOSOFIA.formasDeOnde}</p>
  </section>;
}

/** A subida: sete degraus, do mais denso, embaixo, ao mais fino, no alto. */
function Planos() {
  const [id, setId] = useState('fisico'), plano = PLANOS.find(item => item.id === id)!;
  return <section className="ds-moldura" aria-labelledby="teosofia-planos">
    <h2 id="teosofia-planos" className="ds-titulo-ornado">Os sete planos</h2>
    <p>{TEXTOS_DA_TEOSOFIA.planos}</p>
    <div className="teosofia-planos" role="group" aria-label="Escolher o plano">{PLANOS.map((item, i) => <button key={item.id} type="button" aria-pressed={item.id === id} style={{ '--cor': item.cor, '--degrau': i } as CSSProperties} onClick={() => setId(item.id)}>{item.nome}</button>)}</div>
    <div className="wicca-lado teosofia-lado" role="status"><strong>{plano.nome}</strong><p>{plano.texto}</p><small>{plano.corpos}. {plano.antigo}.</small></div>
  </section>;
}

/** O leque: cada luz é um raio. A frase escolhida também leva a um, e nada fica guardado. */
function Raios() {
  const [numero, setNumero] = useState(1), raio = RAIOS[numero - 1], cartao = useRef<HTMLDivElement>(null);
  const abrir = (qual: number) => { setNumero(qual); cartao.current?.scrollIntoView({ block: 'center' }); };
  return <section className="ds-moldura" aria-labelledby="teosofia-raios">
    <h2 id="teosofia-raios" className="ds-titulo-ornado">Os sete raios</h2>
    <p>{TEXTO_DOS_RAIOS.abertura}</p>
    <div className="wicca-circulo teosofia-mapa teosofia-raios" role="group" aria-label="Escolher o raio">
      <img src={cena('raios')} alt="" width={960} height={720} loading="lazy" decoding="async" />
      {/* As luzes ficam num arco de raio 500 em torno de (600, 760), num desenho de 1200 por 900. */}
      {RAIOS.map((item, i) => { const angulo = Math.PI * (1 + (i + .5) / 7); return <button key={item.numero} type="button" aria-pressed={item.numero === numero} aria-label={`${item.numero}º raio, ${item.nome}`} style={no((600 + Math.cos(angulo) * 500) / 12, (760 + Math.sin(angulo) * 500) / 9)} onClick={() => setNumero(item.numero)}><i aria-hidden="true">{item.numero}</i></button>; })}
    </div>
    <div ref={cartao} className="wicca-lado teosofia-lado" role="status"><strong>{raio.numero}º raio: {raio.nome}</strong><p>{raio.texto}</p>
      <small>Busca: {raio.ideal.toLowerCase()}. Onde aparece: {raio.campo}.<br />Quando passa da conta: {raio.passa[0].toLowerCase() + raio.passa.slice(1)}</small></div>
    <h3 className="wicca-sub">{TEXTO_DOS_RAIOS.pergunta}</h3>
    <div className="cenas-gestos" role="group" aria-label={TEXTO_DOS_RAIOS.pergunta}>{RAIOS.map(item => <button key={item.numero} type="button" aria-pressed={item.numero === numero} onClick={() => abrir(item.numero)}>{item.frase}</button>)}</div>
    <p className="liceu-nota">{TEXTO_DOS_RAIOS.deOnde}</p>
  </section>;
}

function Emblema() {
  const [id, setId] = useState('serpente'), simbolo = EMBLEMA.find(item => item.id === id)!;
  return <section className="ds-moldura" aria-labelledby="teosofia-emblema">
    <h2 id="teosofia-emblema" className="ds-titulo-ornado">O emblema</h2>
    <div className="wicca-circulo teosofia-mapa teosofia-emblema" role="group" aria-label="Os símbolos do emblema">
      <img src={cena('emblema')} alt="" width={960} height={960} loading="lazy" decoding="async" />
      {EMBLEMA.map(item => <button key={item.id} type="button" data-simbolo={item.id} aria-pressed={item.id === id} aria-label={item.nome} style={no(item.x, item.y)} onClick={() => setId(item.id)}><i aria-hidden="true" /></button>)}
    </div>
    <div className="wicca-lado teosofia-lado" role="status"><strong>{simbolo.nome}</strong><p>{simbolo.texto}</p></div>
    <p className="liceu-nota">{SUASTICA}</p>
  </section>;
}
