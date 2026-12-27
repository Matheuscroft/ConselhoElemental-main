import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, ExternalLink, Phone, RotateCcw } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { BRACOS_DO_RIO, DUVIDAS, FERIDAS, GENTE, HISTORIAS, JA_NO_ALTAR, LUGARES_DO_CRISTIANISMO, PARADAS, PARA_LEVAR, TEXTOS_DO_CRISTIANISMO as TEXTOS, cenaCrista } from '@/lib/altar/guias/cristianismo';
import { LADO, TRILHA, tracarLabirinto } from '@/lib/altar/guias/labirinto';
import { acharResposta } from '@/lib/altar/guias/umbanda';
import { CenasDaSala } from './CenasDaSala';
import { Respostas } from './DesenhosDosTerreiros';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';

const cena = (id: string) => `/compendio/cristianismo/cenas/${id}.webp`, MESMO_LUGAR = { mesmoLugar: true }, MEIO = LADO / 2;

/** O labirinto de Chartres: a luz anda até a próxima parada, e na volta refaz o mesmo caminho. */
function Labirinto() {
  const [parada, setParada] = useState(0), { d, perto, longe } = useMemo(() => tracarLabirinto(), []), { id, nome, texto, pergunta } = PARADAS[parada], fim = parada === PARADAS.length - 1;
  const andado = { entrar: 0, perto, longe, centro: 1000, voltar: 0 }[id];
  return <div className="goe-abertura">
    <svg className="crista-labirinto" viewBox={`-14 -14 ${LADO + 28} ${LADO + 28}`} aria-hidden="true" style={{ '--resta': 1000 - andado, '--passo': -andado } as CSSProperties}>
      <circle className="crista-borda" cx={MEIO} cy={MEIO} r={MEIO + 3} /><circle className="crista-chao" cx={MEIO} cy={MEIO} r={MEIO} />
      <path className="crista-trilha" d={d} strokeWidth={TRILHA - 4} />
      {[0, 60, 120, 180, 240, 300].map(giro => <circle key={giro} className="crista-petala" cx={MEIO} cy={MEIO - 22} r={13} transform={`rotate(${giro} ${MEIO} ${MEIO})`} />)}
      <path className="crista-luz" d={d} pathLength={1000} /><path className="crista-ponto" d={d} pathLength={1000} />
    </svg>
    <div className="goe-conta terr-lugar" aria-live="polite"><h3>{nome}</h3><p>{texto}</p><p><strong>{pergunta}</strong></p></div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo={fim ? undefined : 'primario'} onClick={() => setParada(fim ? 0 : parada + 1)}>{fim ? <><RotateCcw size={16} aria-hidden="true" />Andar de novo</> : <>{id === 'centro' ? 'Voltar pelo caminho' : 'Andar'}<ArrowRight size={16} aria-hidden="true" /></>}</button></div>
    <p className="liceu-nota">{TEXTOS.labirintoNota}</p>
  </div>;
}

/** Cristianismo: `/altar?cristianismo=`, vazio, com uma história, uma pessoa, um ponto do rio, uma pergunta ou o nome de uma seção. Nada se guarda e nada vale pontos. */
export default function PaginaDoCristianismo({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<Parameters<typeof UsarNaVida>[0]['cena'] | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), historias = useRef<HTMLDivElement>(null), gente = useRef<HTMLDivElement>(null);
  const historia = cenaCrista(HISTORIAS, aberta)?.id ?? '', pessoa = cenaCrista(GENTE, aberta)?.id ?? '', elo = PARA_LEVAR.find(item => item.id === aberta)?.elo, braco = acharResposta(BRACOS_DO_RIO, aberta), abrir = (id: string) => setParams({ cristianismo: id }, { replace: true, state: MESMO_LUGAR });
  useEffect(() => {
    if (state?.mesmoLugar) return;
    const secao = LUGARES_DO_CRISTIANISMO.find(([nome, itens]) => nome === aberta || acharResposta(itens, aberta))?.[0], alvo = historia || aberta === HISTORIAS.id ? historias.current : pessoa || aberta === GENTE.id ? gente.current : secao ? document.getElementById(`cristianismo-${secao}`) : null;
    if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação do Cristianismo"><VoltaDaPagina pagina="cristianismo" /></nav>
    <header className="ds-topo-guia"><h1>Cristianismo</h1><p>{TEXTOS.abertura}</p></header>

    <section className="ds-moldura" aria-labelledby="cristianismo-labirinto">
      <h2 id="cristianismo-labirinto" className="ds-titulo-ornado">O labirinto</h2>
      <p>{TEXTOS.labirinto}</p>
      <Labirinto />
    </section>

    <section className="ds-moldura" aria-labelledby="cristianismo-levar">
      <h2 id="cristianismo-levar" className="ds-titulo-ornado">Para levar</h2>
      <p>{TEXTOS.levar}</p>
      <div className="teu-luz terr-quadro"><img src={cena('mesa')} alt="" width={960} height={720} loading="lazy" decoding="async" /></div>
      <Respostas itens={PARA_LEVAR} rotulo="Práticas para levar" aberta={aberta} aoAbrir={abrir} />
      {elo && <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to={elo.para}>{elo.rotulo}</Link></nav>}
    </section>

    <div ref={historias} className="alquimia-sala"><CenasDaSala sala={HISTORIAS} aberta={historia} desenho={cena} rotulo="cristianismo-historias" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <section className="ds-moldura" aria-labelledby="cristianismo-bracos">
      <h2 id="cristianismo-bracos" className="ds-titulo-ornado">Muitos braços</h2>
      <p>{TEXTOS.bracos}</p>
      <div className="goe-abertura">
        <div className="terr-paisagem" role="group" aria-label="Oito pontos do rio"><img src={cena('rio')} alt="" width={960} height={1280} loading="lazy" decoding="async" />
          {BRACOS_DO_RIO.map(item => <button key={item.id} type="button" aria-pressed={item.id === aberta} aria-label={item.nome} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` }} onClick={() => abrir(item.id)}><i aria-hidden="true" /></button>)}
        </div>
        <div className="goe-conta terr-lugar" aria-live="polite">{braco ? <><h3>{braco.nome}</h3><p>{braco.texto}</p></> : <p>São oito pontos. A nascente fica no alto.</p>}</div>
      </div>
    </section>

    <div ref={gente} className="alquimia-sala"><CenasDaSala sala={GENTE} aberta={pessoa} desenho={cena} rotulo="cristianismo-gente" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <section className="ds-moldura" aria-labelledby="cristianismo-feridas">
      <h2 id="cristianismo-feridas" className="ds-titulo-ornado">As feridas</h2>
      <p>{TEXTOS.feridas}</p>
      <div className="teu-luz terr-quadro"><img src={cena('feridas')} alt="" width={960} height={720} loading="lazy" decoding="async" /></div>
      <Respostas itens={FERIDAS} rotulo="O que se fez em nome da fé" frases aberta={aberta} aoAbrir={abrir} />
    </section>

    <section className="ds-moldura" aria-labelledby="cristianismo-duvidas">
      <h2 id="cristianismo-duvidas" className="ds-titulo-ornado">Dúvidas</h2>
      <Respostas itens={DUVIDAS} rotulo="Dúvidas comuns" frases aberta={aberta} aoAbrir={abrir} />
    </section>

    <section className="ds-moldura" aria-labelledby="cristianismo-cuidado">
      <h2 id="cristianismo-cuidado" className="ds-titulo-ornado">Cuidado</h2>
      <p>{TEXTOS.ajuda}</p>
      <div className="liceu-acoes liceu-acoes-centro"><a className="ds-botao" href="tel:188"><Phone size={16} aria-hidden="true" />Ligar para o CVV</a></div>
      <p className="altar-nota altar-aviso">{TEXTOS.limite}</p>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar">{JA_NO_ALTAR.map(item => <Link key={item.para} className="ds-elo" to={item.para}>{item.rotulo}</Link>)}</nav>
    </section>

    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}
