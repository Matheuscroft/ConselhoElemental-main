/** O gnosticismo (ADR-031, seção 42): um mapa que desce da luz até o deserto é o desenho e o índice, e cada lugar dele abre uma sala, uma por vez. Mora em `/altar?gnosticismo=…`, com o nome de uma sala ou de uma cena. Ler não dá pontos. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { QUEM_FALA, SALAS_DO_GNOSTICISMO, TEXTOS_DO_GNOSTICISMO, type SalaDoGnosticismoId } from '@/lib/altar/guias/gnosticismo';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';

const cena = (id: string) => `/compendio/gnosticismo/cenas/${id}.webp`;

export default function PaginaDoGnosticismo({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  // Sem pedido, começa pela história de Sofia.
  const pedida = acharSala(SALAS_DO_GNOSTICISMO, aberta), sala = pedida ?? acharSala(SALAS_DO_GNOSTICISMO, 'mito')!;
  const abrir = (id: string) => setParams({ gnosticismo: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaDoGnosticismoId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação do gnosticismo"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Gnosticismo</h1><p>{TEXTOS_DO_GNOSTICISMO.abertura}</p></header>

    <section aria-labelledby="gnosticismo-mapa">
      <h2 id="gnosticismo-mapa" className="ds-titulo-ornado">O mapa da luz</h2>
      <nav className="casa-bruxa" aria-label="Escolher um lugar do mapa">
        <img src={cena('mapa')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DO_GNOSTICISMO.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DO_GNOSTICISMO.mapa}</p>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'jarro' ? <Jarro /> : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="gnosticismo-sala" aoAbrir={abrir} aoUsar={setUsar}
        nota={sala.id === 'subida' ? 'Mais abaixo, ache a voz que fala em você.' : undefined} Depois={sala.id === 'subida' || sala.id === 'mito' ? QuemFala : undefined} />}
    </div>

    <section className="ds-moldura" aria-labelledby="gnosticismo-cuidado">
      <h2 id="gnosticismo-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS_DO_GNOSTICISMO.aviso}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?aba=rituais&modelo=sete-respostas">Ritual das sete respostas</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=cantar-em-silencio">Ritual de cantar em silêncio</Link><Link className="ds-elo" to="/altar?compendio=hermetismo">Hermetismo</Link><Link className="ds-elo" to="/altar?compendio=cabala-hermetica">Árvore da Vida</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** A frase que a pessoa mais ouve por dentro leva a uma das sete vozes, com a resposta. */
function QuemFala({ aoAbrir }: { aoAbrir: (id: string) => void }) {
  const [frase, setFrase] = useState(''), [params, setParams] = useSearchParams(), dita = QUEM_FALA.find(item => item.frase === frase), voz = dita && acharSala(SALAS_DO_GNOSTICISMO, dita.cena)?.cenas.find(item => item.id === dita.cena);
  // Na própria Subida, o trilho passa até a voz; de Sofia, a sala troca.
  const naSubida = acharSala(SALAS_DO_GNOSTICISMO, params.get('gnosticismo') ?? '')?.id === 'subida', ver = (id: string) => naSubida ? aoAbrir(id) : setParams({ gnosticismo: id });
  return <section className="ds-moldura" aria-labelledby="gnosticismo-voz">
    <h2 id="gnosticismo-voz" className="ds-titulo-ornado">Que voz é essa?</h2>
    <p>{TEXTOS_DO_GNOSTICISMO.voz}</p>
    <div className="cenas-gestos" role="group" aria-label="O que você tem ouvido">{QUEM_FALA.map(item => <button key={item.frase} type="button" aria-pressed={item.frase === frase} onClick={() => setFrase(item.frase)}>{item.frase}</button>)}</div>
    <div role="status" className="elemental-hoje">{dita && voz && <>
      <img className="bruxaria-cena" src={cena(voz.id)} alt="" width={960} height={720} decoding="async" />
      <p className="altar-frase">{voz.nome}</p>
      <p>{dita.porque}</p>
      {voz.cuidado && <p><strong>Cuidado:</strong> {voz.cuidado}</p>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => ver(voz.id)}><Sparkles size={16} aria-hidden="true" />Ver o que responder</button></div>
    </>}</div>
  </section>;
}

function Jarro() {
  const sala = acharSala(SALAS_DO_GNOSTICISMO, 'jarro')!;
  return <section className="ds-moldura" aria-labelledby="gnosticismo-sala">
    <h2 id="gnosticismo-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <img className="bruxaria-cena" src={cena('jarro')} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <p>{sala.abertura}</p>
    <dl>{TEXTOS_DO_GNOSTICISMO.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DO_GNOSTICISMO.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DO_GNOSTICISMO.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
    <p className="liceu-nota">{TEXTOS_DO_GNOSTICISMO.deOnde}</p>
  </section>;
}
