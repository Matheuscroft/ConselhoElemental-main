/** Duas salas da Alquimia (ADR-031, seção 38): a espagíria, com a planta que se separa em três e se junta, e o laboratório em casa, com quatro receitas. O que se escreve aqui não é guardado, e nada vale pontos. */
import { useState } from 'react';
import { ExternalLink, ListPlus, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { JUNTAR, LIMITE_DA_PARTE, LUGAR_DE_JUNTAR, ORDEM_DE_SEPARAR, PARTES_DA_PLANTA, RECEITAS, TEXTOS_DA_OFICINA, separouTudo, type ParteId, type Separado } from '@/lib/altar/guias/oficina-da-alquimia';
import type { Cena } from '@/lib/altar/guias/tipos';
import { ID_DO_MERCADO } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { fazer } from './fazer';

const cena = (id: string) => `/compendio/alquimia/cenas/${id}.webp`;
type Usar = { aoUsar: (cena: Pick<Cena, 'nome' | 'observe' | 'gestos'>) => void };
const Fontes = ({ lista }: { lista: readonly { nome: string; url: string }[] }) => <details className="altar-grupo"><summary>Fontes <small>{lista.length}</small></summary><p className="compendio-fontes">{lista.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>;

export function Espagiria({ nome, aoUsar }: { nome: string } & Usar) {
  const [aberta, setAberta] = useState<ParteId | 'juntar'>('enxofre'), [partes, setPartes] = useState<Separado>({}), [junto, setJunto] = useState(false), parte = PARTES_DA_PLANTA.find(item => item.id === aberta);
  return <>
    <section className="ds-moldura" aria-labelledby="alquimia-sala">
      <h2 id="alquimia-sala" className="ds-titulo-ornado">{nome}</h2>
      <p>{TEXTOS_DA_OFICINA.espagiria}</p>
      <div className="wicca-circulo corpo-roda" role="group" aria-label="As três partes da planta">
        <img src={cena('espagiria')} alt="" width={960} height={960} loading="lazy" decoding="async" />
        {PARTES_DA_PLANTA.map(item => <button key={item.id} type="button" aria-pressed={item.id === aberta} aria-label={item.nome} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` }} onClick={() => setAberta(item.id)}><span aria-hidden="true">{item.curto}</span></button>)}
        <button type="button" aria-pressed={aberta === 'juntar'} aria-label="Juntar as três" style={{ insetInlineStart: `${LUGAR_DE_JUNTAR.x}%`, insetBlockStart: `${LUGAR_DE_JUNTAR.y}%` }} onClick={() => setAberta('juntar')}><span aria-hidden="true">Juntar</span></button>
      </div>
      <div className="wicca-lado alquimia-elemento" role="status">{parte ? <><strong>{parte.nome}</strong><p>{parte.naPlanta}</p><p>{parte.comoTiravam}</p><p>Em você: {parte.emVoce.toLowerCase()}</p></> : <><strong>Juntar</strong><p>{TEXTOS_DA_OFICINA.juntar}</p></>}</div>
    </section>
    <section className="ds-moldura" aria-labelledby="alquimia-separar">
      <h2 id="alquimia-separar" className="ds-titulo-ornado">Separar e juntar</h2>
      <p>{TEXTOS_DA_OFICINA.separar}</p>
      <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); setJunto(true); }}>
        {ORDEM_DE_SEPARAR.map(id => { const item = PARTES_DA_PLANTA.find(outra => outra.id === id)!; return <label key={id} className="ds-campo"><span>{item.pergunta}</span><textarea rows={2} maxLength={LIMITE_DA_PARTE} value={partes[id] ?? ''} placeholder={item.exemplo} onChange={e => { setPartes({ ...partes, [id]: e.target.value }); setJunto(false); }} /></label>; })}
        <div className="liceu-acoes liceu-acoes-centro"><button type="submit" className="ds-botao" data-tipo="primario" disabled={!separouTudo(partes)}>Juntar</button></div>
      </form>
      <div role="status" className="elemental-hoje">{junto && separouTudo(partes) && <>
        <dl>{ORDEM_DE_SEPARAR.map(id => { const item = PARTES_DA_PLANTA.find(outra => outra.id === id)!; return <div key={id}><dt>{item.emVoce.slice(0, -1)}</dt><dd>{partes[id]}</dd></div>; })}</dl>
        <p className="altar-frase">{TEXTOS_DA_OFICINA.limpar}</p>
      </>}</div>
      {junto && separouTudo(partes) && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar(JUNTAR)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>}
    </section>
    <section className="ds-moldura" aria-labelledby="alquimia-espagiria">
      <h2 id="alquimia-espagiria" className="ds-titulo-ornado">De onde vem</h2>
      <p>{TEXTOS_DA_OFICINA.historia}</p>
      <p>{TEXTOS_DA_OFICINA.garrafada}</p>
      <nav className="compendio-ligacoes" aria-label="Plantas"><Link className="ds-elo" to="/altar?compendio=ervas">As ervas do Compêndio</Link></nav>
      <Fontes lista={TEXTOS_DA_OFICINA.fontesDaEspagiria} />
    </section>
  </>;
}

export function EmCasa({ nome, aberta, aoAbrir, aoUsar }: { nome: string; aberta: string; aoAbrir: (id: string) => void } & Usar) {
  const receita = RECEITAS.find(item => item.id === aberta) ?? RECEITAS[0];
  const comprar = () => fazer(() => {
    const { novos } = useAppStore.getState().addItensNaLista(ID_DO_MERCADO, receita.leva.join('\n'));
    toast(novos.length ? `${novos.length} ${novos.length === 1 ? 'item foi' : 'itens foram'} para a lista de mercado.` : 'Já estava tudo na lista de mercado.');
  });
  return <>
    <section className="ds-moldura" aria-labelledby="alquimia-sala">
      <h2 id="alquimia-sala" className="ds-titulo-ornado">{nome}</h2>
      <p>{TEXTOS_DA_OFICINA.casa}</p>
      <div className="ds-fichas" role="group" aria-label="Escolher a receita">{RECEITAS.map(item => <button key={item.id} type="button" aria-pressed={item.id === receita.id} onClick={() => aoAbrir(item.id)}>{item.nome}</button>)}</div>
      <article className="alquimia-receita" aria-label={receita.nome}>
        <img className="bruxaria-cena" src={cena(receita.id)} alt="" width={960} height={720} decoding="async" />
        <header><h3>{receita.nome}</h3><p>{receita.tema}</p><small>{receita.tempo}</small></header>
        <h4>Vai precisar</h4>
        <ul>{receita.leva.map(item => <li key={item}>{item}</li>)}</ul>
        <p>{receita.tambem}</p>
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={comprar}><ListPlus size={16} aria-hidden="true" />Pôr no mercado</button></div>
        <h4>Como fazer</h4>
        <ol>{receita.passos.map(passo => <li key={passo}>{passo}</li>)}</ol>
        <dl>
          <div><dt>Está pronto</dt><dd>{receita.pronto}</dd></div>
          <div><dt>Jogue fora</dt><dd>{receita.fora}</dd></div>
          <div><dt>Cuidado</dt><dd>{receita.cuidado}</dd></div>
          <div><dt>O que a alquimia via</dt><dd>{receita.alquimia}</dd></div>
          <div><dt>Observe em você</dt><dd>{receita.observe}</dd></div>
        </dl>
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar(receita)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
        <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/caldeirao">Cozinhar no Caldeirão</Link></nav>
      </article>
      <p className="altar-aviso">{TEXTOS_DA_OFICINA.higiene}</p>
    </section>
    <section className="ds-moldura" aria-labelledby="alquimia-so-contado">
      <h2 id="alquimia-so-contado" className="ds-titulo-ornado">O que não fazer em casa</h2>
      <p>{TEXTOS_DA_OFICINA.soContado}</p>
      <Fontes lista={TEXTOS_DA_OFICINA.fontesDaCasa} />
      <p className="liceu-nota">{TEXTOS_DA_OFICINA.deOnde}</p>
    </section>
  </>;
}
