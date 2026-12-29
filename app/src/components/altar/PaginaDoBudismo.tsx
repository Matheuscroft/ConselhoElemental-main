/** O Budismo (ADR-031, seção 23): o jardim de um templo é o desenho e o índice, e cada parte dele abre uma sala, uma por vez. Mora em `/altar?budismo=…`, com o nome de uma sala ou de uma cena. Ler não dá pontos, e nada do que se responde aqui é guardado. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { ANTES_DE_FALAR, SALAS_DO_JARDIM, SITUACOES_DO_BUDISMO, TEXTOS_DO_BUDISMO, possoFalar, type SalaDoJardimId } from '@/lib/altar/guias/budismo';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { RodaDoSamsara } from './RodaDoSamsara';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';

const cena = (id: string) => `/compendio/budismo/cenas/${id}.webp`;

export default function PaginaDoBudismo({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  // Sem pedido, começa pelo centro do ensino.
  const pedida = acharSala(SALAS_DO_JARDIM, aberta), sala = pedida ?? acharSala(SALAS_DO_JARDIM, 'verdades')!, abrir = (id: string) => setParams({ budismo: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaDoJardimId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação do Budismo"><VoltaDaPagina pagina="budismo" /></nav>
    <header className="ds-topo-guia"><h1>Budismo</h1><p>{TEXTOS_DO_BUDISMO.abertura}</p></header>

    <section aria-labelledby="budismo-jardim">
      <h2 id="budismo-jardim" className="ds-titulo-ornado">O jardim</h2>
      <nav className="casa-bruxa" aria-label="Escolher a parte do jardim">
        <img src={cena('jardim')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DO_JARDIM.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DO_BUDISMO.jardim}</p>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'historia' ? <Historia /> : sala.id === 'roda' ? <RodaDoSamsara aberta={aberta} desenho={cena} aoAbrir={abrir} aoUsar={setUsar} /> : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="budismo-sala" aoAbrir={abrir} aoUsar={setUsar}
        frases={sala.id === 'obstaculos' ? { titulo: TEXTOS_DO_BUDISMO.trava, itens: SITUACOES_DO_BUDISMO } : undefined} Depois={sala.id === 'caminho' ? AntesDeFalar : undefined} />}
    </div>

    <section className="ds-moldura" aria-labelledby="budismo-cuidado">
      <h2 id="budismo-cuidado" className="ds-titulo-ornado">Antes de meditar</h2>
      <p>{TEXTOS_DO_BUDISMO.aviso}</p>
      <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to="/altar?aba=rituais&modelo=sentar-e-voltar">Sentar e voltar, com tempo</Link></div>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?aba=rituais&modelo=desejar-o-bem">Desejar o bem</Link><Link className="ds-elo" to="/altar?compendio=budismo">A ficha do budismo</Link><Link className="ds-elo" to="/altar?compendio=budismo-zen-vipassana-metta">Zen, vipassana e metta</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** As cinco marcas da fala bem dita, em perguntas. Fechou a página, acabou. */
function AntesDeFalar() {
  const [respostas, setRespostas] = useState<Readonly<Record<string, boolean | undefined>>>({}), saida = possoFalar(respostas);
  return <section className="ds-moldura" aria-labelledby="budismo-falar">
    <h2 id="budismo-falar" className="ds-titulo-ornado">Antes de falar</h2>
    <p>{TEXTOS_DO_BUDISMO.falar}</p>
    <div className="bruxaria-perguntas">{ANTES_DE_FALAR.map(item => <div key={item.id} role="group" aria-labelledby={`budismo-${item.id}`}>
      <h3 id={`budismo-${item.id}`}>{item.pergunta}</h3>
      <div className="ds-fichas">{([[true, 'Sim'], [false, 'Ainda não']] as const).map(([valor, nome]) => <button key={nome} type="button" aria-pressed={respostas[item.id] === valor} onClick={() => setRespostas(antes => ({ ...antes, [item.id]: valor }))}>{nome}</button>)}</div>
    </div>)}</div>
    <div role="status">{saida && (saida.pode ? <p className="altar-frase">Pode falar.</p> : <><p className="altar-frase">Espere um pouco.</p><ul className="budismo-acertar">{saida.acertar.map(texto => <li key={texto}>{texto}</li>)}</ul></>)}</div>
  </section>;
}

function Historia() {
  return <>
    <section className="ds-moldura" aria-labelledby="budismo-sala">
      <h2 id="budismo-sala" className="ds-titulo-ornado">As três famílias de escolas</h2>
      <ul className="budismo-escolas">{TEXTOS_DO_BUDISMO.escolas.map(item => <li key={item.id}><img className="bruxaria-cena" src={cena(item.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /><h3>{item.nome}</h3><p>{item.texto}</p></li>)}</ul>
    </section>
    <section className="ds-moldura" aria-labelledby="budismo-historia">
      <h2 id="budismo-historia" className="ds-titulo-ornado">A história, sem mito</h2>
      <dl>{TEXTOS_DO_BUDISMO.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DO_BUDISMO.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DO_BUDISMO.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DO_BUDISMO.deOnde}</p>
    </section>
  </>;
}
