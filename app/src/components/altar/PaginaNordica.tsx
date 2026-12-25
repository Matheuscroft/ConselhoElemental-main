/** A tradição nórdica (ADR-031, seção 29): a árvore Yggdrasil é o desenho e o índice, e cada parte dela abre uma sala, uma por vez. Mora em `/altar?nordica=…`, com o nome de uma sala ou de uma cena. Ler não dá pontos, e nada do que se responde aqui é guardado. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { ANTES_DE_PROMETER, SALAS_DA_ARVORE, SITUACOES_DA_NORDICA, TEXTOS_DA_NORDICA, valePrometer, type SalaDaArvoreId } from '@/lib/altar/guias/nordica';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';

const cena = (id: string) => `/compendio/nordica/cenas/${id}.webp`;

export default function PaginaNordica({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  // Sem pedido, começa pelos nove mundos, que situam o resto.
  const pedida = acharSala(SALAS_DA_ARVORE, aberta), sala = pedida ?? acharSala(SALAS_DA_ARVORE, 'mundos')!, abrir = (id: string) => setParams({ nordica: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaDaArvoreId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da tradição nórdica"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Tradição nórdica</h1><p>{TEXTOS_DA_NORDICA.abertura}</p></header>

    <section aria-labelledby="nordica-arvore">
      <h2 id="nordica-arvore" className="ds-titulo-ornado">A árvore dos mundos</h2>
      <nav className="casa-bruxa" aria-label="Escolher a parte da árvore">
        <img src={cena('yggdrasil')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DA_ARVORE.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_NORDICA.mapa}</p>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'historia' ? <Historia /> : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="nordica-sala" aoAbrir={abrir} aoUsar={setUsar}
        frases={sala.id === 'conselhos' ? { titulo: TEXTOS_DA_NORDICA.conselhos, itens: SITUACOES_DA_NORDICA } : undefined} Depois={sala.id === 'nornas' ? AntesDePrometer : undefined} />}
    </div>

    <section className="ds-moldura" aria-labelledby="nordica-cuidado">
      <h2 id="nordica-cuidado" className="ds-titulo-ornado">Com respeito</h2>
      <p>{TEXTOS_DA_NORDICA.aviso}</p>
      <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to="/altar?aba=rituais&modelo=tres-brindes">Três brindes</Link></div>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?aba=rituais&modelo=a-raiz-e-a-copa">A raiz e a copa</Link><Link className="ds-elo" to="/altar?compendio=runas">As 24 runas</Link><Link className="ds-elo" to="/altar?roda=">A Roda do Ano</Link><Link className="ds-elo" to="/altar?compendio=paganismo-nordico-heathenry-asatru">A ficha da tradição</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** Cinco perguntas antes de dar a palavra. Fechou a página, acabou. */
function AntesDePrometer() {
  const [respostas, setRespostas] = useState<Readonly<Record<string, boolean | undefined>>>({}), juizo = valePrometer(respostas);
  return <section className="ds-moldura" aria-labelledby="nordica-prometer">
    <h2 id="nordica-prometer" className="ds-titulo-ornado">Antes de prometer</h2>
    <p>{TEXTOS_DA_NORDICA.prometer}</p>
    <div className="bruxaria-perguntas">{ANTES_DE_PROMETER.map(item => <div key={item.id} role="group" aria-labelledby={`nordica-${item.id}`}>
      <h3 id={`nordica-${item.id}`}>{item.pergunta}</h3>
      <div className="ds-fichas">{([[true, 'Sim'], [false, 'Não']] as const).map(([valor, nome]) => <button key={nome} type="button" aria-pressed={respostas[item.id] === valor} onClick={() => setRespostas(antes => ({ ...antes, [item.id]: valor }))}>{nome}</button>)}</div>
    </div>)}</div>
    <div role="status">{juizo && (juizo.pode ? <><p className="altar-frase">Pode prometer</p><p>Diga em voz alta, para alguém que vá cobrar.</p></> : <><p className="altar-frase">Ainda não</p><ul className="budismo-acertar">{juizo.acertar.map(item => <li key={item}>{item}</li>)}</ul></>)}</div>
  </section>;
}

function Historia() {
  const listas = [['ritos', 'Como se celebra', TEXTOS_DA_NORDICA.ritos], ['historia', 'A história, sem mito', TEXTOS_DA_NORDICA.historia]] as const;
  return <>
    <section className="ds-moldura" aria-labelledby="nordica-sala">
      <h2 id="nordica-sala" className="ds-titulo-ornado">Três festas antigas</h2>
      <ul className="budismo-escolas">{TEXTOS_DA_NORDICA.festas.map(item => <li key={item.id}><img className="bruxaria-cena" src={cena(item.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /><h3>{item.nome}</h3><p>{item.texto}</p></li>)}</ul>
    </section>
    {listas.map(([id, titulo, itens]) => <section key={id} className="ds-moldura" aria-labelledby={`nordica-${id}`}>
      <h2 id={`nordica-${id}`} className="ds-titulo-ornado">{titulo}</h2>
      <dl>{itens.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      {id === 'historia' && <>
        <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_NORDICA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_NORDICA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
        <p className="liceu-nota">{TEXTOS_DA_NORDICA.deOnde}</p>
      </>}
    </section>)}
  </>;
}
