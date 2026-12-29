import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ExternalLink, Phone, RotateCcw } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { DUVIDAS, ESPIRITISMO_E_UMBANDA, LUGARES_DO_ESPIRITISMO, MEDIUNIDADE, NOITE_NO_CENTRO, OBSESSOR, ORIGEM_DO_ESPIRITISMO, TEXTOS_DO_ESPIRITISMO as TEXTOS, VIAGEM, epocaEspirita } from '@/lib/altar/guias/espiritismo';
import { acharResposta } from '@/lib/altar/guias/umbanda';
import { CenasDaSala } from './CenasDaSala';
import { EmPassos, LadoALado, Respostas } from './DesenhosDosTerreiros';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';

const cena = (id: string) => `/compendio/espiritismo/cenas/${id}.webp`, MESMO_LUGAR = { mesmoLugar: true };

/** A volta inteira num desenho: seis pontos para tocar, ou seguir um por um. */
function Viagem({ aberta, aoAbrir }: { aberta: string; aoAbrir: (id: string) => void }) {
  const atual = VIAGEM.findIndex(item => item.id === aberta), ponto = VIAGEM[atual], fim = atual === VIAGEM.length - 1;
  return <div className="goe-abertura">
    <div className="terr-paisagem" role="group" aria-label="Seis pontos da viagem"><img src={cena('viagem')} alt="" width={960} height={1280} loading="lazy" decoding="async" />
      {VIAGEM.map(item => <button key={item.id} type="button" aria-pressed={item.id === aberta} aria-label={item.nome} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` }} onClick={() => aoAbrir(item.id)}><i aria-hidden="true" /></button>)}
    </div>
    <div className="goe-conta terr-lugar" aria-live="polite">{ponto ? <><h3>{ponto.nome}</h3><p>{ponto.texto}</p></> : <p>São seis pontos, e o último leva de volta ao primeiro.</p>}</div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo={fim ? undefined : 'primario'} onClick={() => aoAbrir(VIAGEM[fim ? 0 : atual + 1].id)}>{fim ? <><RotateCcw size={16} aria-hidden="true" />Nascer de novo</> : <>Seguir a luz<ArrowRight size={16} aria-hidden="true" /></>}</button></div>
  </div>;
}

/** Espiritismo: `/altar?espiritismo=`, vazio, com uma época, um ponto da viagem, uma pergunta ou o nome de uma seção. Nada se guarda e nada vale pontos. */
export default function PaginaDoEspiritismo({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<Parameters<typeof UsarNaVida>[0]['cena'] | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), origem = useRef<HTMLDivElement>(null);
  const epoca = epocaEspirita(aberta)?.id ?? '', abrir = (id: string) => setParams({ espiritismo: id }, { replace: true, state: MESMO_LUGAR });
  useEffect(() => {
    if (state?.mesmoLugar) return;
    const secao = LUGARES_DO_ESPIRITISMO.find(([nome, itens]) => nome === aberta || acharResposta(itens, aberta))?.[0], alvo = epoca ? origem.current : secao ? document.getElementById(`espiritismo-${secao}`) : null;
    if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação do Espiritismo"><VoltaDaPagina pagina="espiritismo" /></nav>
    <header className="ds-topo-guia"><h1>Espiritismo</h1><p>{TEXTOS.abertura}</p></header>

    <section className="ds-moldura" aria-labelledby="espiritismo-centro">
      <h2 id="espiritismo-centro" className="ds-titulo-ornado">No centro</h2>
      <p>{TEXTOS.centro}</p>
      <EmPassos passos={NOITE_NO_CENTRO} desenho={cena} rotulo="Os momentos da noite" seguir="Seguir" />
    </section>

    <section className="ds-moldura" aria-labelledby="espiritismo-viagem">
      <h2 id="espiritismo-viagem" className="ds-titulo-ornado">A viagem</h2>
      <p>{TEXTOS.viagem}</p>
      <Viagem aberta={aberta} aoAbrir={abrir} />
    </section>

    <div ref={origem} className="alquimia-sala"><CenasDaSala sala={ORIGEM_DO_ESPIRITISMO} aberta={epoca} desenho={cena} rotulo="espiritismo-origem" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <section className="ds-moldura" aria-labelledby="espiritismo-obsessor">
      <h2 id="espiritismo-obsessor" className="ds-titulo-ornado">O obsessor</h2>
      <p>{TEXTOS.obsessor}</p>
      <div className="teu-luz terr-quadro"><img src={cena('conversa')} alt="" width={960} height={720} loading="lazy" decoding="async" /></div>
      <Respostas itens={OBSESSOR} rotulo="Perguntas sobre o obsessor" frases aberta={aberta} aoAbrir={abrir} />
      <nav className="compendio-ligacoes" aria-label="Quem mais pesa"><Link className="ds-elo" to="/altar?compendio=guarda&item=encosto">Encosto, dibuk e outros</Link></nav>
    </section>

    <section className="ds-moldura" aria-labelledby="espiritismo-mediunidade">
      <h2 id="espiritismo-mediunidade" className="ds-titulo-ornado">Mediunidade</h2>
      <p>{TEXTOS.mediunidade}</p>
      <div className="teu-luz terr-quadro"><img src={cena('escrita')} alt="" width={960} height={720} loading="lazy" decoding="async" /></div>
      <Respostas itens={MEDIUNIDADE} rotulo="Os jeitos e as dúvidas" aberta={aberta} aoAbrir={abrir} />
    </section>

    <section className="ds-moldura" aria-labelledby="espiritismo-lado">
      <h2 id="espiritismo-lado" className="ds-titulo-ornado">Lado a lado</h2>
      <p>{TEXTOS.lado}</p>
      <LadoALado titulos={['Espiritismo', 'Umbanda']} linhas={ESPIRITISMO_E_UMBANDA} />
      <nav className="compendio-ligacoes" aria-label="A outra religião"><Link className="ds-elo" to="/altar?umbanda=">A Umbanda por dentro</Link></nav>
    </section>

    <section className="ds-moldura" aria-labelledby="espiritismo-duvidas">
      <h2 id="espiritismo-duvidas" className="ds-titulo-ornado">Dúvidas</h2>
      <Respostas itens={DUVIDAS} rotulo="Dúvidas de quem está de fora" frases aberta={aberta} aoAbrir={abrir} />
      <p className="liceu-nota">{TEXTOS.nome} {TEXTOS.hoje}</p>
    </section>

    <section className="ds-moldura" aria-labelledby="espiritismo-cuidado">
      <h2 id="espiritismo-cuidado" className="ds-titulo-ornado">Cuidado</h2>
      <p>{TEXTOS.ajuda}</p>
      <div className="liceu-acoes liceu-acoes-centro"><a className="ds-botao" href="tel:188"><Phone size={16} aria-hidden="true" />Ligar para o CVV</a></div>
      <p className="altar-nota altar-aviso">{TEXTOS.limite}</p>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?compendio=guarda&item=mentor">O mentor, em Quem caminha comigo</Link><Link className="ds-elo" to="/altar?compendio=espiritismo">A ficha no Compêndio</Link></nav>
    </section>

    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}
