/** As cenas de uma sala, que passam de lado: serve à Alquimia e ao Budismo. As `frases` levam direto a uma cena, a `nota` vai no cartão da sala, e `Depois`, no fim. */
import { useEffect, useRef, type ComponentType } from 'react';
import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { useTrilhoDeCenas } from '@/components/ui/useTrilhoDeCenas';
import type { CenaDeSala, SalaDeCenas } from '@/lib/altar/guias/salas';

interface Partes {
  sala: SalaDeCenas; aberta: string; /** O endereço do desenho de uma cena. */ desenho: (id: string) => string; /** O id do título, para a leitura em voz alta. */ rotulo: string; aoAbrir: (id: string) => void; aoUsar: (cena: CenaDeSala) => void;
  /** A que ganha a marca "de hoje". */ deHoje?: string; frases?: { titulo: string; itens: readonly { frase: string; cena: string }[] }; nota?: string; Depois?: ComponentType<{ aoAbrir: (id: string) => void }>;
}

export function CenasDaSala({ sala, aberta, desenho, rotulo, aoAbrir, aoUsar, deHoje, frases, nota, Depois }: Partes) {
  const ids = sala.cenas.map(item => item.id), topo = useRef<HTMLElement>(null), { trilho, atual, rolou, irPara } = useTrilhoDeCenas(ids, aberta, aoAbrir);
  const mostrar = (id: string) => { irPara(ids.indexOf(id)); topo.current?.scrollIntoView({ block: 'start' }); };
  const fita = useRef<HTMLElement>(null), parado = useMotionPreference();
  useEffect(() => {
    const no = fita.current, botao = no?.children[atual] as HTMLElement | undefined;
    if (no && botao) no.scrollTo({ left: botao.offsetLeft - (no.clientWidth - botao.offsetWidth) / 2, behavior: parado ? 'instant' : 'smooth' });
  }, [atual, parado]);
  return <>
    <section className="ds-moldura" aria-labelledby={rotulo}>
      <h2 id={rotulo} className="ds-titulo-ornado">{sala.nome}</h2>
      <p>{sala.abertura}</p>
      {frases && <div className="ds-campo"><span>{frases.titulo}</span><div className="cenas-gestos" role="group" aria-label={frases.titulo}>{frases.itens.map(item => <button key={item.cena} type="button" onClick={() => mostrar(item.cena)}>{item.frase}</button>)}</div></div>}
      {nota && <p className="altar-frase">{nota}</p>}
    </section>
    <section ref={topo} className="cenas" aria-label={sala.nome}>
      {/* A fita vem antes da cena: quem lê a primeira já vê que há outras, e troca sem descer até o fim do texto. */}
      <nav ref={fita} className="cenas-fita" aria-label={`Passar de ${sala.uma}`}>{sala.cenas.map((item, i) => <button key={item.id} type="button" aria-current={i === atual || undefined} onClick={() => mostrar(item.id)}><img src={desenho(item.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /><span>{item.nome}</span></button>)}</nav>
      <div ref={trilho} className="cenas-trilho" onScroll={rolou}>{sala.cenas.map((item, i) => <article key={item.id} inert={i !== atual} data-atual={i === atual || undefined}>
        <img className="bruxaria-cena" src={desenho(item.id)} alt="" width={960} height={720} loading="lazy" decoding="async" />
        <header><small>{i + 1} de {ids.length}{item.id === deHoje ? ', o de hoje' : ''}</small><h3>{item.nome}</h3><p>{item.tema}</p></header>
        <dl>
          {item.linhas.map(([nome, texto]) => <div key={nome}><dt>{nome}</dt><dd>{texto}</dd></div>)}
          <div><dt>Observe em você</dt><dd>{item.observe}</dd></div>
          {item.cuidado && <div><dt>Cuidado</dt><dd>{item.cuidado}</dd></div>}
        </dl>
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar(item)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
        {item.atalho && <nav className="compendio-ligacoes" aria-label={`Mais sobre ${item.nome}`}><Link className="ds-elo" to={item.atalho.para}>{item.atalho.rotulo}</Link></nav>}
      </article>)}</div>
      <p className="liceu-nota">{sala.deOnde}</p>
    </section>
    {Depois && <Depois aoAbrir={mostrar} />}
  </>;
}
