/** O feng shui (ADR-031, seção 36): uma casa vista de cima é o desenho e o índice, e cada lugar dela abre uma sala, uma por vez. Mora em `/altar?fengshui=…`, com o nome de uma sala ou de uma cena. Os cômodos levam à lista de cada um na Morada, sem começar a faxina. Ler e montar a planta não dão pontos, e a planta não é guardada. */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { BAGUA, CASA_HOJE, COMODOS_DO_FENG_SHUI, PORTAS, SALAS_DO_FENG_SHUI, TEXTOS_DO_FENG_SHUI, atalhoDaMorada, naMinhaPlanta, type PortaId, type SalaDoFengShuiId } from '@/lib/altar/guias/fengshui';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { useAppStore } from '@/stores/appStore';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';

const cena = (id: string) => `/compendio/fengshui/cenas/${id}.webp`;
/** "A cozinha" vira "Cozinha". */
const semArtigo = (nome: string) => nome.replace(/^[AO] (.)/, (_, letra: string) => letra.toUpperCase());

export default function PaginaDoFengShui({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null), itens = useAppStore(loja => loja.moradaItens);
  // Sem pedido, começa pelos cômodos.
  const pedida = acharSala(SALAS_DO_FENG_SHUI, aberta), sala = pedida ?? acharSala(SALAS_DO_FENG_SHUI, 'comodos')!;
  const mostrada = useMemo(() => sala.id !== 'comodos' ? sala : { ...sala, cenas: sala.cenas.map(item => item.atalho ? { ...item, atalho: atalhoDaMorada(item.id, itens) } : item) }, [sala, itens]);
  const abrir = (id: string) => setParams({ fengshui: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaDoFengShuiId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação do feng shui"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Feng shui</h1><p>{TEXTOS_DO_FENG_SHUI.abertura}</p></header>

    <section aria-labelledby="fengshui-casa">
      <h2 id="fengshui-casa" className="ds-titulo-ornado">A casa</h2>
      <nav className="casa-bruxa" aria-label="Escolher um lugar da casa">
        <img src={cena('casa')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DO_FENG_SHUI.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DO_FENG_SHUI.mapa}</p>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'historia' ? <Historia /> : <CenasDaSala key={sala.id} sala={mostrada} aberta={aberta} desenho={cena} rotulo="fengshui-sala" aoAbrir={abrir} aoUsar={setUsar}
        nota={sala.id === 'bagua' ? 'Mais abaixo, ponha a sua casa neste mapa.' : undefined} Depois={sala.id === 'bagua' ? Planta : undefined} />}
      {(sala.id === 'comodos' || sala.id === 'travas') && <CasaHoje aoUsar={setUsar} />}
    </div>

    <section className="ds-moldura" aria-labelledby="fengshui-cuidado">
      <h2 id="fengshui-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS_DO_FENG_SHUI.aviso}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar e na casa"><Link className="ds-elo" to="/altar?aba=rituais&modelo=abrir-a-casa">Ritual de abrir a casa</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=uma-gaveta">Ritual de uma gaveta</Link><Link className="ds-elo" to="/morada">Morada</Link><Link className="ds-elo" to="/altar?taoismo=">Taoismo</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** O mapa de nove quadrados sobre a casa da pessoa: a porta fica embaixo, e cada quadrado recebe um cômodo. */
function Planta({ aoAbrir }: { aoAbrir: (id: string) => void }) {
  const [porta, setPorta] = useState<PortaId>('meio'), [casa, setCasa] = useState<Readonly<Record<string, string>>>({}), [tocada, setTocada] = useState(''), itens = useAppStore(loja => loja.moradaItens);
  const area = BAGUA.find(item => item.id === tocada), resposta = naMinhaPlanta(tocada, casa[tocada]), comodoDe = (id: string) => COMODOS_DO_FENG_SHUI.find(item => item.id === casa[id]), entrada = BAGUA.find(item => item.id === PORTAS.find(item => item.id === porta)!.area)!;
  return <section className="ds-moldura" aria-labelledby="fengshui-planta">
    <h2 id="fengshui-planta" className="ds-titulo-ornado">A sua casa no mapa</h2>
    <p>{TEXTOS_DO_FENG_SHUI.planta}</p>
    <h3 id="fengshui-porta" className="popular-rotulo">Onde fica a porta de entrada?</h3>
    <div className="ds-fichas" data-colunas="3" role="group" aria-labelledby="fengshui-porta">{PORTAS.map(item => <button key={item.id} type="button" aria-pressed={item.id === porta} onClick={() => setPorta(item.id)}>{item.nome}</button>)}</div>
    <p className="liceu-nota">Você entra pela área {entrada.nome}.</p>
    <div className="fengshui-planta" data-porta={porta} role="group" aria-label="Os nove quadrados da casa">
      {BAGUA.map(item => <button key={item.id} type="button" aria-pressed={item.id === tocada} aria-label={`${item.nome}: ${comodoDe(item.id)?.nome ?? 'sem cômodo'}`} style={{ '--area': item.cor } as CSSProperties} onClick={() => setTocada(item.id)}><strong>{item.curto}</strong><small>{semArtigo(comodoDe(item.id)?.nome ?? 'Tocar')}</small></button>)}
      <i aria-hidden="true" />
    </div>
    {area && <>
      <h3 id="fengshui-comodo" className="popular-rotulo">{area.nome}: que cômodo cai aqui?</h3>
      <div className="ds-fichas" role="group" aria-labelledby="fengshui-comodo">{COMODOS_DO_FENG_SHUI.map(item => <button key={item.id} type="button" aria-pressed={casa[area.id] === item.id} onClick={() => setCasa(antes => ({ ...antes, [area.id]: antes[area.id] === item.id ? '' : item.id }))}>{semArtigo(item.nome)}</button>)}</div>
    </>}
    <div role="status" className="elemental-hoje">{resposta && <>
      <p className="altar-frase">{resposta.comodo.nome} em {resposta.area.nome}</p>
      <p>{resposta.frase}</p>
      <p>{resposta.area.observe}</p>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoAbrir(resposta.area.id)}>Ver esta área</button></div>
      {resposta.comodo.atalho && <nav className="compendio-ligacoes" aria-label="Na Morada"><Link className="ds-elo" to={atalhoDaMorada(resposta.comodo.id, itens).para}>{atalhoDaMorada(resposta.comodo.id, itens).rotulo}</Link></nav>}
    </>}</div>
    <p className="liceu-nota">{TEXTOS_DO_FENG_SHUI.plantaNota}</p>
  </section>;
}

function CasaHoje({ aoUsar }: { aoUsar: (cena: CenaDeSala) => void }) {
  const [frase, setFrase] = useState(''), hoje = CASA_HOJE.find(item => item.frase === frase), gesto = hoje && acharSala(SALAS_DO_FENG_SHUI, hoje.cena)?.cenas.find(item => item.id === hoje.cena);
  return <section className="ds-moldura" aria-labelledby="fengshui-hoje">
    <h2 id="fengshui-hoje" className="ds-titulo-ornado">Por onde começar?</h2>
    <p>{TEXTOS_DO_FENG_SHUI.hoje}</p>
    <div className="cenas-gestos" role="group" aria-label="Como está a sua casa">{CASA_HOJE.map(item => <button key={item.frase} type="button" aria-pressed={item.frase === frase} onClick={() => setFrase(item.frase)}>{item.frase}</button>)}</div>
    <div role="status" className="elemental-hoje">{hoje && gesto && <>
      <img className="bruxaria-cena" src={cena(gesto.id)} alt="" width={960} height={720} decoding="async" />
      <p className="altar-frase">{gesto.nome}</p>
      <p>{hoje.porque}</p>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar(gesto)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
    </>}</div>
  </section>;
}

function Historia() {
  const sala = acharSala(SALAS_DO_FENG_SHUI, 'historia')!;
  return <section className="ds-moldura" aria-labelledby="fengshui-sala">
    <h2 id="fengshui-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <img className="bruxaria-cena" src={cena('historia')} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <p>{sala.abertura}</p>
    <dl>{TEXTOS_DO_FENG_SHUI.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DO_FENG_SHUI.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DO_FENG_SHUI.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
    <p className="liceu-nota">{TEXTOS_DO_FENG_SHUI.deOnde}</p>
  </section>;
}
