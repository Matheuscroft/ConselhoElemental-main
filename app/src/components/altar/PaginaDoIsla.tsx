import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, ExternalLink, Phone, RotateCcw } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { cenaCrista } from '@/lib/altar/guias/cristianismo';
import { DUVIDAS_DO_ISLA, ESSENCIAL, FERIDAS_DO_ISLA, HISTORIAS_DO_ISLA, INVISIVEIS, ISLA_NO_ALTAR, LADO_DE_DENTRO, LUGARES_DO_ISLA, PARA_LEVAR_DO_ISLA, PASSOS_DO_PADRAO, QUEM_VIVEU, TEXTOS_DO_ISLA as TEXTOS, VALES } from '@/lib/altar/guias/isla';
import { ESTRELA, ESTRELAS, LADO_DO_PADRAO, MIOLO, OITO, QUADRADOS_DA_ESTRELA, RAIO } from '@/lib/altar/guias/padrao-de-estrelas';
import { acharResposta } from '@/lib/altar/guias/umbanda';
import { CenasDaSala } from './CenasDaSala';
import { Respostas } from './DesenhosDosTerreiros';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';

const cena = (id: string) => `/compendio/isla/cenas/${id}.webp`, MESMO_LUGAR = { mesmoLugar: true }, MEIO = LADO_DO_PADRAO / 2;

/** O padrão de oito pontas: cada toque acrescenta um traço, e no último a estrela do meio vira uma parede inteira. */
function Padrao() {
  const [passo, setPasso] = useState(0), { nome, texto, pergunta } = PASSOS_DO_PADRAO[passo], fim = passo === PASSOS_DO_PADRAO.length - 1;
  return <div className="goe-abertura">
    <svg className="isla-padrao" viewBox={`0 0 ${LADO_DO_PADRAO} ${LADO_DO_PADRAO}`} aria-hidden="true" data-passo={passo}>
      <rect className="isla-fundo" width={LADO_DO_PADRAO} height={LADO_DO_PADRAO} />
      <g className="isla-lente">
        {ESTRELAS.map(({ x, y, onda }) => <g key={`${x}-${y}`} className="isla-estrela" data-meio={onda ? undefined : ''} style={{ '--onda': onda } as CSSProperties} transform={`translate(${x} ${y})`}><polygon className="isla-pontas" data-par={(x + y) / (RAIO * 2) % 2 ? undefined : ''} points={ESTRELA} /><polygon className="isla-miolo" points={MIOLO} /></g>)}
        <g transform={`translate(${MEIO} ${MEIO})`}>
          <g className="isla-guia"><circle className="isla-circulo" r={RAIO} pathLength={100} /><circle className="isla-centro" r={1.6} /></g>
          {passo > 0 && !fim && OITO.map(([x, y], i) => <circle key={i} className="isla-ponta" cx={x} cy={y} r={2.6} style={{ '--onda': i } as CSSProperties} />)}
          {passo > 1 && !fim && QUADRADOS_DA_ESTRELA.map((pontos, i) => <polygon key={pontos} className="isla-quadrado" points={pontos} pathLength={100} style={{ '--onda': i } as CSSProperties} />)}
        </g>
      </g>
    </svg>
    <div className="goe-conta terr-lugar" aria-live="polite"><h3>{nome}</h3><p>{texto}</p><p><strong>{pergunta}</strong></p></div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo={fim ? undefined : 'primario'} onClick={() => setPasso(fim ? 0 : passo + 1)}>{fim ? <><RotateCcw size={16} aria-hidden="true" />Desenhar de novo</> : <>Próximo traço<ArrowRight size={16} aria-hidden="true" /></>}</button></div>
  </div>;
}

/** Islã: `/altar?isla=`, vazio, com uma história, uma vida, um vale, uma pergunta ou o nome de uma seção. Nada se guarda e nada vale pontos. */
export default function PaginaDoIsla({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<Parameters<typeof UsarNaVida>[0]['cena'] | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), historias = useRef<HTMLDivElement>(null), vidas = useRef<HTMLDivElement>(null);
  const historia = cenaCrista(HISTORIAS_DO_ISLA, aberta)?.id ?? '', vida = cenaCrista(QUEM_VIVEU, aberta)?.id ?? '', elo = PARA_LEVAR_DO_ISLA.find(item => item.id === aberta)?.elo, vale = acharResposta(VALES, aberta), abrir = (id: string) => setParams({ isla: id }, { replace: true, state: MESMO_LUGAR });
  useEffect(() => {
    if (state?.mesmoLugar) return;
    const secao = LUGARES_DO_ISLA.find(([nome, itens]) => nome === aberta || acharResposta(itens, aberta))?.[0], alvo = historia || aberta === HISTORIAS_DO_ISLA.id ? historias.current : vida || aberta === QUEM_VIVEU.id ? vidas.current : secao ? document.getElementById(`isla-${secao}`) : null;
    if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação do Islã"><VoltaDaPagina pagina="isla" /></nav>
    <header className="ds-topo-guia"><h1>Islã</h1><p>{TEXTOS.abertura}</p></header>

    <section className="ds-moldura" aria-labelledby="isla-padrao">
      <h2 id="isla-padrao" className="ds-titulo-ornado">O padrão</h2>
      <p>{TEXTOS.padrao}</p>
      <Padrao />
    </section>

    <section className="ds-moldura" aria-labelledby="isla-essencial">
      <h2 id="isla-essencial" className="ds-titulo-ornado">O essencial</h2>
      <p>{TEXTOS.essencial}</p>
      <div className="teu-luz terr-quadro"><img src={cena('patio')} alt="" width={960} height={720} loading="lazy" decoding="async" /></div>
      <Respostas itens={ESSENCIAL} rotulo="O que os muçulmanos têm em comum" aberta={aberta} aoAbrir={abrir} />
    </section>

    <section className="ds-moldura" aria-labelledby="isla-dentro">
      <h2 id="isla-dentro" className="ds-titulo-ornado">O lado de dentro</h2>
      <p>{TEXTOS.dentro}</p>
      <div className="teu-luz terr-quadro"><img src={cena('giro')} alt="" width={960} height={720} loading="lazy" decoding="async" /></div>
      <Respostas itens={LADO_DE_DENTRO} rotulo="O Islã esotérico" frases aberta={aberta} aoAbrir={abrir} />
    </section>

    <section className="ds-moldura" aria-labelledby="isla-vales">
      <h2 id="isla-vales" className="ds-titulo-ornado">Os sete vales</h2>
      <p>{TEXTOS.vales}</p>
      <div className="goe-abertura">
        <div className="terr-paisagem" role="group" aria-label="Nove pontos da viagem"><img src={cena('vales')} alt="" width={960} height={1280} loading="lazy" decoding="async" />
          {VALES.map(item => <button key={item.id} type="button" aria-pressed={item.id === aberta} aria-label={item.nome} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` }} onClick={() => abrir(item.id)}><i aria-hidden="true" /></button>)}
        </div>
        <div className="goe-conta terr-lugar" aria-live="polite">{vale ? <><h3>{vale.nome}</h3><p>{vale.texto}</p></> : <p>São nove pontos. A partida fica embaixo, entre as árvores.</p>}</div>
      </div>
    </section>

    <section className="ds-moldura" aria-labelledby="isla-levar">
      <h2 id="isla-levar" className="ds-titulo-ornado">Para levar</h2>
      <p>{TEXTOS.levar}</p>
      <div className="teu-luz terr-quadro"><img src={cena('cha')} alt="" width={960} height={720} loading="lazy" decoding="async" /></div>
      <Respostas itens={PARA_LEVAR_DO_ISLA} rotulo="Costumes para levar" aberta={aberta} aoAbrir={abrir} />
      {elo && <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to={elo.para}>{elo.rotulo}</Link></nav>}
    </section>

    <div ref={historias} className="alquimia-sala"><CenasDaSala sala={HISTORIAS_DO_ISLA} aberta={historia} desenho={cena} rotulo="isla-historias" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <div ref={vidas} className="alquimia-sala"><CenasDaSala sala={QUEM_VIVEU} aberta={vida} desenho={cena} rotulo="isla-vidas" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <section className="ds-moldura" aria-labelledby="isla-invisiveis">
      <h2 id="isla-invisiveis" className="ds-titulo-ornado">Os jinns</h2>
      <p>{TEXTOS.invisiveis}</p>
      <div className="teu-luz terr-quadro"><img src={cena('jinn')} alt="" width={960} height={720} loading="lazy" decoding="async" /></div>
      <Respostas itens={INVISIVEIS} rotulo="Perguntas sobre os jinns" frases aberta={aberta} aoAbrir={abrir} />
    </section>

    <section className="ds-moldura" aria-labelledby="isla-feridas">
      <h2 id="isla-feridas" className="ds-titulo-ornado">As feridas</h2>
      <p>{TEXTOS.feridas}</p>
      <Respostas itens={FERIDAS_DO_ISLA} rotulo="O que machuca" aberta={aberta} aoAbrir={abrir} />
    </section>

    <section className="ds-moldura" aria-labelledby="isla-duvidas">
      <h2 id="isla-duvidas" className="ds-titulo-ornado">Dúvidas</h2>
      <Respostas itens={DUVIDAS_DO_ISLA} rotulo="Dúvidas comuns" frases aberta={aberta} aoAbrir={abrir} />
    </section>

    <section className="ds-moldura" aria-labelledby="isla-cuidado">
      <h2 id="isla-cuidado" className="ds-titulo-ornado">Cuidado</h2>
      <p>{TEXTOS.ajuda}</p>
      <div className="liceu-acoes liceu-acoes-centro"><a className="ds-botao" href="tel:188"><Phone size={16} aria-hidden="true" />Ligar para o CVV</a></div>
      <p className="altar-nota altar-aviso">{TEXTOS.limite}</p>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar">{ISLA_NO_ALTAR.map(item => <Link key={item.para} className="ds-elo" to={item.para}>{item.rotulo}</Link>)}</nav>
    </section>

    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}
