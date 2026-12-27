/** A roda do samsara, dentro do Budismo (Matheus, 27/12/2026): toca-se em qualquer parte da pintura, e ela abre embaixo. No fim da borda, "Onde a corrente se quebra". Nada do que se escolhe aqui é guardado. */
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { ExternalLink, Scissors, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ANEIS_DA_RODA, CENTRO_DA_RODA, HABITOS_DA_RODA, ONDE_SE_QUEBRA, PASSOS_DA_CORRENTE, SITUACOES_DA_RODA, TEXTOS_DA_RODA, anelDaCena, lugarNaRoda, tocarNaRoda } from '@/lib/altar/guias/samsara';
import type { CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';

/** Um círculo no meio da roda, para somar a um caminho. */
const volta = (r: number) => `M${CENTRO_DA_RODA.x - r} ${CENTRO_DA_RODA.y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

export function RodaDoSamsara({ aberta, desenho, aoAbrir, aoUsar }: { aberta: string; desenho: (id: string) => string; aoAbrir: (id: string) => void; aoUsar: (cena: CenaDeSala) => void }) {
  // A escolha mora aqui, para a roda e a cena mudarem na hora; o endereço vem logo atrás. `toque` conta os toques na pintura, que levam à cena.
  const [{ id, toque }, setVista] = useState({ id: aberta, toque: 0 }), partes = useRef<HTMLDivElement>(null);
  const anel = anelDaCena(id) ?? ANEIS_DA_RODA[0], atual = Math.max(0, anel.cenas.findIndex(cena => cena.id === id));
  const mudar = (nova: string, tocou = 0) => { setVista(antes => ({ id: nova, toque: antes.toque + tocou })); aoAbrir(nova); }, escolher = (nova: string) => mudar(nova, 1);
  // Tocou na roda: a tela desce até a parte escolhida.
  useEffect(() => { if (toque) partes.current?.querySelector('.cenas')?.scrollIntoView({ block: 'start' }); }, [toque]);
  const naPintura = (evento: MouseEvent<HTMLDivElement>) => {
    if ((evento.target as Element).closest('button')) return;
    const caixa = evento.currentTarget.getBoundingClientRect(); escolher(tocarNaRoda((evento.clientX - caixa.left) / caixa.width * 100, (evento.clientY - caixa.top) / caixa.height * 100));
  };
  return <>
    <section aria-labelledby="budismo-roda">
      <h2 id="budismo-roda" className="ds-titulo-ornado">A roda do samsara</h2>
      <p>{TEXTOS_DA_RODA.abertura}</p>
      {/* Quem usa teclado ou leitor de tela escolhe a parte nas fichas e a cena nos botões da roda. */}
      <div className="casa-bruxa samsara-roda" onClick={naPintura}>
        <img src={desenho('roda-do-samsara')} alt="" width={960} height={1120} decoding="async" />
        <svg viewBox="0 0 1200 1400" aria-hidden="true"><path fillRule="evenodd" d={anel.id === 'fora' ? volta(anel.de) : `M0 0H1200V1400H0Z${volta(anel.ate)}${anel.de ? volta(anel.de) : ''}`} /></svg>
        {anel.cenas.map((cena, i) => { const { x, y } = lugarNaRoda(anel, i); return <button key={cena.id} type="button" aria-current={i === atual || undefined} aria-label={cena.nome} style={{ insetInlineStart: `${x}%`, insetBlockStart: `${y}%` } as CSSProperties} onClick={() => escolher(cena.id)} />; })}
      </div>
      <p className="samsara-agora" role="status"><strong>{anel.cenas[atual].nome}</strong><span>{anel.cenas[atual].tema}</span></p>
      <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Escolher a parte da roda">{ANEIS_DA_RODA.map(item => <button key={item.id} type="button" aria-pressed={item.id === anel.id} onClick={() => mudar(item.cenas[0].id)}>{item.curto}</button>)}</div>
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_RODA.tocar}</p>
    </section>
    <div ref={partes} className="alquimia-sala">
      <CenasDaSala key={`${anel.id}-${toque}`} sala={anel} aberta={id} desenho={desenho} rotulo="budismo-sala" aoAbrir={mudar} aoUsar={aoUsar} frases={anel.id === 'mundo' ? { titulo: TEXTOS_DA_RODA.mundos, itens: SITUACOES_DA_RODA } : undefined} Depois={anel.id === 'elo' ? OndeSeQuebra : undefined} />
    </div>
    <section className="ds-moldura" aria-labelledby="samsara-outras">
      <h2 id="samsara-outras" className="ds-titulo-ornado">De que tradição é</h2>
      <dl>{TEXTOS_DA_RODA.outras.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <nav className="compendio-ligacoes" aria-label="Outras páginas"><Link className="ds-elo" to="/altar?hinduismo=">O hinduísmo por dentro</Link></nav>
      <details className="altar-grupo"><summary>Fontes da roda <small>{TEXTOS_DA_RODA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_RODA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
    </section>
  </>;
}

/** Um hábito comum em cinco elos. Soltar um deles muda o resto. */
function OndeSeQuebra() {
  const [id, setId] = useState<string>(HABITOS_DA_RODA[0].id), [solto, setSolto] = useState(false), [usar, setUsar] = useState(false), habito = HABITOS_DA_RODA.find(item => item.id === id)!;
  return <section className="ds-moldura" aria-labelledby="samsara-corrente">
    <h2 id="samsara-corrente" className="ds-titulo-ornado">Onde a corrente se quebra</h2>
    <p>{TEXTOS_DA_RODA.corrente}</p>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Escolher um hábito">{HABITOS_DA_RODA.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => { setId(item.id); setSolto(false); }}>{item.nome}</button>)}</div>
    <ol className="samsara-corrente" data-solto={solto || undefined}>{habito.passos.map((texto, i) => <li key={PASSOS_DA_CORRENTE[i]} data-apagado={solto && i >= ONDE_SE_QUEBRA || undefined}><strong>{PASSOS_DA_CORRENTE[i]}</strong><span>{texto}</span></li>)}</ol>
    <div role="status">{solto && <p className="altar-frase">{habito.pausa}</p>}</div>
    <div className="liceu-acoes liceu-acoes-centro">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setSolto(!solto)}><Scissors size={16} aria-hidden="true" />{solto ? 'Ver no automático' : 'Parar na sensação'}</button>
      {solto && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setUsar(true)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button>}
    </div>
    {usar && <UsarNaVida cena={{ nome: 'Soltar um elo', observe: 'O que você sente logo antes de fazer?', gestos: HABITOS_DA_RODA.map(item => item.gesto) }} inicial={habito.gesto} aoFechar={() => setUsar(false)} />}
  </section>;
}
