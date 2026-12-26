/** O Hinduísmo (ADR-031, seção 26): a escadaria de um rio é o desenho e o índice, e cada parte dela abre uma sala, uma por vez. Mora em `/altar?hinduismo=…`, com o nome de uma sala ou de uma cena. Ler não dá pontos, e nada do que se responde aqui é guardado. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { COMO_ESTA_O_DIA, SALAS_DO_RIO, SITUACOES_DO_HINDUISMO, TEXTOS_DO_HINDUISMO, fioDoDia, type GunaId, type SalaDoRioId } from '@/lib/altar/guias/hinduismo';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';

const cena = (id: string) => `/compendio/hinduismo/cenas/${id}.webp`;

export default function PaginaDoHinduismo({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  // Sem pedido, começa pelos objetivos da vida, que situam o resto.
  const pedida = acharSala(SALAS_DO_RIO, aberta), sala = pedida ?? acharSala(SALAS_DO_RIO, 'objetivos')!, abrir = (id: string) => setParams({ hinduismo: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaDoRioId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação do Hinduísmo"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Hinduísmo</h1><p>{TEXTOS_DO_HINDUISMO.abertura}</p></header>

    <section aria-labelledby="hinduismo-rio">
      <h2 id="hinduismo-rio" className="ds-titulo-ornado">A margem do rio</h2>
      <nav className="casa-bruxa" aria-label="Escolher a parte da margem">
        <img src={cena('rio')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DO_RIO.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DO_HINDUISMO.rio}</p>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'historia' ? <Historia /> : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="hinduismo-sala" aoAbrir={abrir} aoUsar={setUsar}
        frases={sala.id === 'caminhos' ? { titulo: TEXTOS_DO_HINDUISMO.caminhos, itens: SITUACOES_DO_HINDUISMO } : undefined} Depois={sala.id === 'gunas' ? ComoEstaODia : undefined} />}
    </div>

    <section className="ds-moldura" aria-labelledby="hinduismo-cuidado">
      <h2 id="hinduismo-cuidado" className="ds-titulo-ornado">Com respeito</h2>
      <p>{TEXTOS_DO_HINDUISMO.aviso}</p>
      <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to="/altar?aba=rituais&modelo=uma-luz-e-um-obrigado">Uma luz e um obrigado</Link></div>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?aba=rituais&modelo=fazer-e-soltar">Fazer e soltar</Link><Link className="ds-elo" to="/altar?yoga=">O yoga por dentro</Link><Link className="ds-elo" to="/altar?kundalini=">A Kundalini</Link><Link className="ds-elo" to="/chakras">Os chakras</Link><Link className="ds-elo" to="/altar?compendio=hinduismo">A ficha do hinduísmo</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** Os três fios, em perguntas. Fechou a página, acabou. */
function ComoEstaODia({ aoAbrir }: { aoAbrir: (id: string) => void }) {
  const [respostas, setRespostas] = useState<Readonly<Record<string, GunaId | undefined>>>({}), fio = fioDoDia(respostas);
  return <section className="ds-moldura" aria-labelledby="hinduismo-dia">
    <h2 id="hinduismo-dia" className="ds-titulo-ornado">Como está o seu dia?</h2>
    <p>{TEXTOS_DO_HINDUISMO.dia}</p>
    <div className="bruxaria-perguntas">{COMO_ESTA_O_DIA.map(item => <div key={item.id} role="group" aria-labelledby={`hinduismo-${item.id}`}>
      <h3 id={`hinduismo-${item.id}`}>{item.pergunta}</h3>
      <div className="ds-fichas">{item.respostas.map(({ guna, nome }) => <button key={guna} type="button" aria-pressed={respostas[item.id] === guna} onClick={() => setRespostas(antes => ({ ...antes, [item.id]: guna }))}>{nome}</button>)}</div>
    </div>)}</div>
    <div role="status">{fio && <><p className="altar-frase">{TEXTOS_DO_HINDUISMO.fios[fio].nome}</p><p>{TEXTOS_DO_HINDUISMO.fios[fio].texto}</p></>}</div>
    {fio && fio !== 'mistura' && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoAbrir(fio)}>Ver este fio</button></div>}
  </section>;
}

function Historia() {
  const listas = [['correntes', 'As quatro grandes correntes', TEXTOS_DO_HINDUISMO.correntes], ['vedas', 'Os quatro Vedas', TEXTOS_DO_HINDUISMO.vedas], ['historia', 'A história, sem mito', TEXTOS_DO_HINDUISMO.historia]] as const;
  return <>
    <section className="ds-moldura" aria-labelledby="hinduismo-sala">
      <h2 id="hinduismo-sala" className="ds-titulo-ornado">Três festas</h2>
      <ul className="budismo-escolas">{TEXTOS_DO_HINDUISMO.festas.map(item => <li key={item.id}><img className="bruxaria-cena" src={cena(item.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /><h3>{item.nome}</h3><p>{item.texto}</p></li>)}</ul>
    </section>
    {listas.map(([id, titulo, itens]) => <section key={id} className="ds-moldura" aria-labelledby={`hinduismo-${id}`}>
      <h2 id={`hinduismo-${id}`} className="ds-titulo-ornado">{titulo}</h2>
      <dl>{itens.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      {id === 'historia' && <>
        <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DO_HINDUISMO.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DO_HINDUISMO.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
        <p className="liceu-nota">{TEXTOS_DO_HINDUISMO.deOnde}</p>
      </>}
    </section>)}
  </>;
}
