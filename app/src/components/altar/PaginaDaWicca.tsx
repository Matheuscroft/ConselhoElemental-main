/** A Wicca (ADR-031, seção 19): o altar é o desenho e o índice, cada peça é uma cena que passa de lado, e depois vêm a Deusa e o Deus, o círculo, a Rede e a história. Mora em `/altar?wicca=…`. Ler não dá pontos. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { savedHemisphere } from '@/components/temporal/celestial/useHemisphereView';
import { useTrilhoDeCenas } from '@/components/ui/useTrilhoDeCenas';
import { CIRCULO, COMECO, ELEMENTO_DO_LADO, FACES, FORCA, LADOS, LINHAS, PECAS_DO_ALTAR, REDE, TEXTOS_DA_WICCA, type PecaId } from '@/lib/altar/guias/wicca';
import type { Atalho, Cena } from '@/lib/altar/guias/tipos';
import { rodaDe } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';

const IDS = PECAS_DO_ALTAR.map(peca => peca.id);
const HEMISFERIOS = [['south', 'Sul'], ['north', 'Norte']] as const;
/** Onde fica cada lado no desenho do círculo, visto do alto e com o Norte para cima. */
const NO_CIRCULO = { norte: [50, 14.2], leste: [85.8, 50], sul: [50, 83], oeste: [14.2, 50] } as const;
const cena = (id: string) => `/compendio/wicca/cenas/${id}.webp`;
const curto = (nome: string) => nome.replace(/^As duas velas$/, 'Velas').replace(/ das Sombras$/, '');
const doRitual = (modelo: string) => `/altar?aba=rituais&modelo=${modelo}`;
type ParaUsar = Pick<Cena, 'nome' | 'observe' | 'gestos' | 'atalho' | 'modelo'>;
const Elo = ({ atalho }: { atalho?: Atalho }) => atalho ? <Link className="ds-elo" to={atalho.para}>{atalho.rotulo}</Link> : null;

export default function PaginaDaWicca({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<ParaUsar | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), pecas = useRef<HTMLElement>(null), forca = useRef<HTMLElement>(null);
  const { trilho, atual, rolou, irPara } = useTrilhoDeCenas(IDS, aberta, id => setParams({ wicca: id }, { replace: true, state: MESMO_LUGAR }));
  const mostrar = (id: PecaId) => { irPara(IDS.indexOf(id)); pecas.current?.scrollIntoView({ block: 'start' }); };
  // Quem chega de fora com uma peça ou com a força pedida cai nela; sem nada, começa no altar.
  useEffect(() => { if (state?.mesmoLugar) return; const alvo = aberta === FORCA.id ? forca.current : IDS.some(id => id === aberta) ? pecas.current : null; if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Wicca"><VoltaDaPagina pagina="wicca" /></nav>
    <header className="ds-topo-guia"><h1>Wicca</h1><p>{TEXTOS_DA_WICCA.abertura}</p></header>

    <section aria-labelledby="wicca-altar">
      <h2 id="wicca-altar" className="ds-titulo-ornado">O altar</h2>
      <nav className="casa-bruxa" aria-label="Escolher a peça do altar">
        <img src={cena('altar')} alt="" width={960} height={1120} decoding="async" />
        {PECAS_DO_ALTAR.map((peca, i) => <button key={peca.id} type="button" aria-current={i === atual || undefined} aria-label={peca.nome} style={{ insetInlineStart: `${peca.x}%`, insetBlockStart: `${peca.y}%` } as CSSProperties} onClick={() => mostrar(peca.id)}><i aria-hidden="true" /><span aria-hidden="true">{curto(peca.nome)}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_WICCA.altar}</p>
    </section>

    <section ref={pecas} className="cenas" aria-labelledby="wicca-pecas">
      <h2 id="wicca-pecas" className="ds-titulo-ornado">As oito peças</h2>
      <div ref={trilho} className="cenas-trilho" onScroll={rolou}>{PECAS_DO_ALTAR.map((peca, i) => <article key={peca.id} inert={i !== atual} data-atual={i === atual || undefined}>
        <img className="bruxaria-cena" src={cena(peca.id)} alt="" width={960} height={720} loading="lazy" decoding="async" />
        <header><small>{i + 1} de {IDS.length}</small><h3>{peca.nome}</h3><p>{peca.tema}</p></header>
        <dl>
          <div><dt>O que é</dt><dd>{peca.oQueE}</dd></div>
          <div><dt>No rito</dt><dd>{peca.noRito}</dd></div>
          <div><dt>Sem ter a peça</dt><dd>{peca.semTer}</dd></div>
          <div><dt>Na vida real</dt><dd>{peca.naVida}</dd></div>
          <div><dt>Observe em você</dt><dd>{peca.observe}</dd></div>
          <div><dt>De onde vem</dt><dd>{peca.deOnde}</dd></div>
          {peca.cuidado && <div><dt>Cuidado</dt><dd>{peca.cuidado}</dd></div>}
        </dl>
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setUsar(peca)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
        {peca.atalho && <nav className="compendio-ligacoes" aria-label={`Mais sobre ${peca.nome}`}><Elo atalho={peca.atalho} /></nav>}
      </article>)}</div>
      <nav className="bruxaria-indice wicca-oito" aria-label="Passar de peça">{PECAS_DO_ALTAR.map((peca, i) => <button key={peca.id} type="button" aria-current={i === atual || undefined} aria-label={peca.nome} onClick={() => mostrar(peca.id)}><img src={cena(peca.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /></button>)}</nav>
    </section>

    <DeusaEDeus aoUsar={setUsar} />
    <Circulo />

    <section ref={forca} className="ds-moldura wicca-forca" aria-labelledby="wicca-forca">
      <h2 id="wicca-forca" className="ds-titulo-ornado">{FORCA.nome}</h2>
      <p>{FORCA.abertura}</p>
      <ol className="wicca-passos">{FORCA.passos.map(passo => <li key={passo.nome}><strong>{passo.nome}</strong><p>{passo.noRito}</p><small>No dia a dia: {passo.naVida[0].toLowerCase() + passo.naVida.slice(1)}</small></li>)}</ol>
      <h3 className="wicca-sub">{FORCA.chamada}</h3>
      <p>{FORCA.comoUsar}</p>
      <ul className="capas">{FORCA.elementos.map(item => <li key={item.id}><Link to={`/altar?elemental=${item.id}`}><img src={`/compendio/elemental/cenas/${item.cena}.webp`} alt="" width={960} height={720} loading="lazy" decoding="async" /><strong>{item.nome}</strong><small>{item.gesto}</small></Link></li>)}</ul>
      <p className="liceu-nota">{FORCA.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="Mais sobre a força"><Link className="ds-elo" to="/altar?ponte=energia">Quem mais fala dessa força</Link></nav>
    </section>

    <section className="ds-moldura" aria-labelledby="wicca-rede">
      <h2 id="wicca-rede" className="ds-titulo-ornado">A Rede</h2>
      <p className="altar-frase">{REDE.frase}</p>
      <p>{REDE.abertura}</p>
      <h3 className="wicca-sub">Antes de agir, pergunte</h3>
      <ol className="wicca-perguntas">{REDE.perguntas.map(pergunta => <li key={pergunta}>{pergunta}</li>)}</ol>
      <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to={doRitual(REDE.modelo)}>Pensar numa decisão</Link></div>
      <dl>{REDE.casos.map(caso => <div key={caso.nome}><dt>{caso.nome}</dt><dd>{caso.texto}<br /><Elo atalho={caso.atalho} /></dd></div>)}</dl>
      <p>{REDE.retorno}</p>
      <p className="liceu-nota">{REDE.deOnde}</p>
    </section>

    <section className="ds-moldura" aria-labelledby="wicca-comeco">
      <h2 id="wicca-comeco" className="ds-titulo-ornado">Começar sem pressa</h2>
      <p>{COMECO.abertura}</p>
      <dl>{COMECO.itens.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}{'atalho' in item && <><br /><Elo atalho={item.atalho} /></>}</dd></div>)}</dl>
      <p>{COMECO.grupo}</p>
    </section>

    <section className="ds-moldura" aria-labelledby="wicca-linhas">
      <h2 id="wicca-linhas" className="ds-titulo-ornado">As linhas</h2>
      <dl>{LINHAS.map(linha => <div key={linha.nome}><dt>{linha.nome}</dt><dd><small>{linha.quando}</small><br />{linha.texto}{'ficha' in linha && <><br /><Link className="ds-elo" to={`/altar?compendio=${linha.ficha}`}>Ler a ficha</Link></>}</dd></div>)}</dl>
    </section>

    <section className="ds-moldura" aria-labelledby="wicca-historia">
      <h2 id="wicca-historia" className="ds-titulo-ornado">A história, sem mito</h2>
      <dl>{TEXTOS_DA_WICCA.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_WICCA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_WICCA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DA_WICCA.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?compendio=wicca">A ficha da Wicca</Link><Link className="ds-elo" to="/altar?roda=">Roda do Ano</Link><Link className="ds-elo" to="/altar?bruxaria=">Bruxaria</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** As cinco faces: as imagens são os botões, e uma face aparece de cada vez. */
function DeusaEDeus({ aoUsar }: { aoUsar: (cena: ParaUsar) => void }) {
  const [id, setId] = useState(FACES[0].id), face = FACES.find(item => item.id === id)!;
  return <section className="cenas wicca-faces" aria-labelledby="wicca-faces">
    <h2 id="wicca-faces" className="ds-titulo-ornado">A Deusa e o Deus</h2>
    <p className="cenas-abertura">{TEXTOS_DA_WICCA.faces}</p>
    <div className="wicca-cinco" role="group" aria-label="Escolher a face">{FACES.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} aria-label={item.nome} onClick={() => setId(item.id)}><img src={cena(item.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /><span aria-hidden="true">{item.curto}</span></button>)}</div>
    <article aria-live="polite">
      <img className="bruxaria-cena" src={cena(face.id)} alt="" width={960} height={720} loading="lazy" decoding="async" />
      <header><small>{face.quem}</small><h3>{face.nome}</h3><p>{face.tema}</p></header>
      <dl>
        <div><dt>O que é</dt><dd>{face.oQueE}</dd></div>
        <div><dt>Quando aparece</dt><dd>{face.quando}.</dd></div>
        <div><dt>Na vida real</dt><dd>{face.naVida}</dd></div>
        <div><dt>Observe em você</dt><dd>{face.observe}</dd></div>
      </dl>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar(face)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
    </article>
  </section>;
}

/** O círculo visto do alto. O hemisfério começa no que a pessoa já escolheu, e trocar aqui não muda nada fora daqui. */
function Circulo() {
  const roda = useAppStore(state => rodaDe(state.altarItens)), [hemisferio, setHemisferio] = useState(() => roda?.hemisferio ?? savedHemisphere()), [aberto, setAberto] = useState<typeof LADOS[number]['id']>('leste');
  const doLado = (lado: typeof LADOS[number]) => ELEMENTO_DO_LADO[hemisferio === 'south' ? lado.sul : lado.norte], lado = LADOS.find(item => item.id === aberto)!, elemento = doLado(lado);
  return <section className="ds-moldura" aria-labelledby="wicca-circulo">
    <h2 id="wicca-circulo" className="ds-titulo-ornado">O círculo</h2>
    <p>{CIRCULO.abertura}</p>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Círculo de qual hemisfério">{HEMISFERIOS.map(([id, nome]) => <button key={id} type="button" aria-pressed={hemisferio === id} onClick={() => setHemisferio(id)}>{nome}</button>)}</div>
    <div className="wicca-circulo" role="group" aria-label="Os quatro lados">
      <img src={cena('circulo')} alt="" width={960} height={960} loading="lazy" decoding="async" />
      {LADOS.map(item => { const [x, y] = NO_CIRCULO[item.id], qual = hemisferio === 'south' ? item.sul : item.norte; return <button key={item.id} type="button" aria-pressed={item.id === aberto} aria-label={`${item.nome}: ${ELEMENTO_DO_LADO[qual].nome}`} style={{ insetInlineStart: `${x}%`, insetBlockStart: `${y}%`, '--cor': `var(--element-${qual})` } as CSSProperties} onClick={() => setAberto(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{ELEMENTO_DO_LADO[qual].nome}</span></button>; })}
    </div>
    <div className="wicca-lado" role="status"><strong>{lado.nome}: {elemento.nome}</strong><p>{elemento.texto} {elemento.gesto}</p></div>
    <p className="liceu-nota">{CIRCULO.giro[hemisferio]}</p>
    <h3 className="wicca-sub">Passo a passo</h3>
    <ol className="wicca-passos">{CIRCULO.passos.map(passo => <li key={passo.nome}><strong>{passo.nome}</strong><p>{passo.noRito}</p><small>No dia a dia: {passo.naVida[0].toLowerCase() + passo.naVida.slice(1)}</small></li>)}</ol>
    <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to={doRitual(CIRCULO.modelo)}>Fazer como ritual</Link></div>
    <p className="liceu-nota">{CIRCULO.deOnde}</p>
  </section>;
}
