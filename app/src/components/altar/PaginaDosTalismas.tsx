/** Velas, nós e talismãs (ADR-031, seção 66): uma oficina é o desenho e o índice, e cada lugar dela abre uma fila de cenas, uma por vez. Mora em `/altar?talismas=…`, com o nome de um lugar ou de uma cena. Na bancada, a pessoa monta o talismã dela. Ler, tocar e montar não dão pontos. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { SALAS_DOS_TALISMAS, TEXTOS_DOS_TALISMAS, type SalaDosTalismasId } from '@/lib/altar/guias/talismas';
import { CenasDaSala } from './CenasDaSala';
import { OficinaDoTalisma } from './OficinaDoTalisma';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';
import './protecao.css';
import './talismas.css';

const cena = (id: string) => `/compendio/talismas/cenas/${id}.webp`;

export default function PaginaDosTalismas({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  // Sem pedido, começa pela bancada: é o que se veio fazer.
  const pedida = acharSala(SALAS_DOS_TALISMAS, aberta), sala = pedida ?? acharSala(SALAS_DOS_TALISMAS, 'bancada')!;
  const abrir = (id: string) => setParams({ talismas: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaDosTalismasId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação dos Talismãs"><VoltaDaPagina pagina="talismas" /></nav>
    <header className="ds-topo-guia"><h1>Velas, nós e talismãs</h1><p>{TEXTOS_DOS_TALISMAS.abertura}</p></header>

    <section aria-labelledby="talismas-mapa">
      <h2 id="talismas-mapa" className="ds-titulo-ornado">A oficina</h2>
      <nav className="casa-bruxa" aria-label="Escolher um lugar da oficina">
        <img src={cena('oficina')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DOS_TALISMAS.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DOS_TALISMAS.mapa}</p>
      <nav className="compendio-ligacoes" aria-label="No resto do app"><Link className="ds-elo" to="/altar?aba=objetos">Os seus objetos</Link><Link className="ds-elo" to="/altar?protecao=">Proteção e limpeza</Link><Link className="ds-elo" to="/altar?popular=">Magia popular</Link><Link className="ds-elo" to="/altar?caos=">Sigilos</Link></nav>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'bancada' && <OficinaDoTalisma />}
      {sala.id === 'estante' ? <OCadernoDaOficina /> : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="talismas-sala" aoAbrir={abrir} aoUsar={setUsar} />}
    </div>

    <section className="ds-moldura" aria-labelledby="talismas-cuidado">
      <h2 id="talismas-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS_DOS_TALISMAS.aviso}</p>
      <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/altar?aba=rituais&modelo=fazer-um-talisma">Ritual de fazer um talismã</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=uma-vela-com-hora">Ritual de uma vela com hora</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

function OCadernoDaOficina() {
  const sala = acharSala(SALAS_DOS_TALISMAS, 'estante')!;
  return <section className="ds-moldura" aria-labelledby="talismas-sala">
    <h2 id="talismas-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <img className="bruxaria-cena" src={cena('estante')} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <p>{sala.abertura}</p>
    <dl>{TEXTOS_DOS_TALISMAS.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DOS_TALISMAS.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DOS_TALISMAS.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
    <p className="liceu-nota">{TEXTOS_DOS_TALISMAS.deOnde}</p>
  </section>;
}
