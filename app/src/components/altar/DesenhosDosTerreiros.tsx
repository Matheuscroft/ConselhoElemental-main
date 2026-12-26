/** O que se toca em Umbanda, Candomblé e Quimbanda: o desenho que anda por passos, a paisagem dos orixás, as respostas, o lado a lado e o respeito. Nada aqui se guarda nem toca sozinho. */
import { useState, type ReactNode } from 'react';
import { ArrowRight, ExternalLink, Phone, RotateCcw } from 'lucide-react';
import { ORIXAS, PAISAGEM, lugarDoOrixa } from '@/lib/altar/guias/candomble';
import { RESPEITO, acharResposta, type PassoDoDesenho, type Resposta } from '@/lib/altar/guias/umbanda';

type Desenho = (id: string) => string;
interface Escolha { aberta: string; aoAbrir: (id: string) => void }

/** Um desenho por passo, todos no mesmo lugar: o próximo aparece por cima. */
export function EmPassos({ passos, desenho, rotulo, seguir }: { passos: readonly PassoDoDesenho[]; desenho: Desenho; rotulo: string; /** O que diz o botão. */ seguir: string }) {
  const [atual, setAtual] = useState(0), passo = passos[atual], fim = atual === passos.length - 1;
  return <div className="goe-abertura">
    <div className="terr-passos">{passos.map((item, i) => <img key={item.id} src={desenho(item.id)} alt="" width={960} height={720} data-visto={i <= atual || undefined} decoding="async" />)}</div>
    <div className="cenas-gestos goe-fichas" role="group" aria-label={rotulo}>{passos.map((item, i) => <button key={item.id} type="button" aria-pressed={i === atual} onClick={() => setAtual(i)}>{item.nome}</button>)}</div>
    <p className="goe-fala" aria-live="polite">{passo.texto}</p>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo={fim ? undefined : 'primario'} onClick={() => setAtual(fim ? 0 : atual + 1)}>{fim ? <><RotateCcw size={16} aria-hidden="true" />Do começo</> : <>{seguir}<ArrowRight size={16} aria-hidden="true" /></>}</button></div>
  </div>;
}

/** Doze lugares para tocar. O botão leva à cena do orixá. */
export function PaisagemDosOrixas({ aberta, desenho, aoConhecer }: { aberta: string; desenho: Desenho; aoConhecer: (id: string) => void }) {
  const [tocado, setTocado] = useState<string | null>(lugarDoOrixa(aberta)?.id ?? null), lugar = lugarDoOrixa(tocado), nome = ORIXAS.cenas.find(item => item.id === tocado)?.nome;
  return <div className="goe-abertura">
    <div className="terr-paisagem" role="group" aria-label="Doze lugares da natureza"><img src={desenho('paisagem')} alt="" width={960} height={1280} decoding="async" />
      {PAISAGEM.map(item => <button key={item.id} type="button" aria-pressed={item.id === tocado} aria-label={item.lugar} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` }} onClick={() => setTocado(item.id)}><i aria-hidden="true" /></button>)}
    </div>
    <div className="goe-conta terr-lugar" aria-live="polite">{lugar && nome ? <><h3>{nome}</h3><p className="goe-tema">{lugar.lugar}</p><p>{lugar.frase}</p></> : <p>São doze lugares, e doze orixás.</p>}</div>
    {lugar && nome && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoConhecer(lugar.id)}>Conhecer {nome}<ArrowRight size={16} aria-hidden="true" /></button></div>}
  </div>;
}

/** Fichas ou frases que se tocam, com a resposta embaixo. */
export function Respostas({ itens, rotulo, frases = false, aberta, aoAbrir }: Escolha & { itens: readonly Resposta[]; rotulo: string; /** Frases inteiras ficam uma por linha. */ frases?: boolean }) {
  const item = acharResposta(itens, aberta);
  return <>
    <div className={`cenas-gestos${frases ? ' terr-frases' : ' goe-fichas'}`} role="group" aria-label={rotulo}>{itens.map(({ id, nome }) => <button key={id} type="button" aria-pressed={id === item?.id} onClick={() => aoAbrir(id)}>{nome}</button>)}</div>
    <div className="goe-conta terr-resposta" aria-live="polite">{item && <><h3>{item.marca ?? item.nome}</h3><p>{item.texto}</p></>}</div>
  </>;
}

export function LadoALado({ titulos, linhas }: { titulos: readonly [string, string]; linhas: readonly (readonly [nome: string, um: string, outro: string])[] }) {
  return <table className="terr-lado"><thead><tr><td /><th scope="col">{titulos[0]}</th><th scope="col">{titulos[1]}</th></tr></thead><tbody>{linhas.map(([nome, um, outro]) => <tr key={nome}><th scope="row">{nome}</th><td>{um}</td><td>{outro}</td></tr>)}</tbody></table>;
}

/** O fim das três páginas: o respeito, o limite, as fontes e os caminhos. */
export function RespeitoEFontes({ id, limite, deOnde, fontes, children }: { id: string; limite: string; deOnde: string; fontes: readonly { nome: string; url: string }[]; children: ReactNode }) {
  const todas = [...fontes, RESPEITO.fonte];
  return <section className="ds-moldura" aria-labelledby={`${id}-respeito`}>
    <h2 id={`${id}-respeito`} className="ds-titulo-ornado">Respeito</h2>
    <p>{RESPEITO.texto}</p>
    <p>{RESPEITO.ajuda}</p>
    <div className="liceu-acoes liceu-acoes-centro"><a className="ds-botao" href="tel:100"><Phone size={16} aria-hidden="true" />Ligar para o Disque 100</a></div>
    <p className="altar-nota altar-aviso">{limite}</p>
    <details className="altar-grupo"><summary>Fontes <small>{todas.length}</small></summary><p className="compendio-fontes">{todas.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
    <p className="liceu-nota">{deOnde}</p>
    <nav className="compendio-ligacoes" aria-label="No Altar">{children}</nav>
  </section>;
}
