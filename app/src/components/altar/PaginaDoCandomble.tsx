import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { HISTORIA_DO_CANDOMBLE, NACOES, NA_CASA, ORIXAS, PERGUNTAS_DO_CANDOMBLE, SANTOS, TEXTOS_DO_CANDOMBLE, orixa } from '@/lib/altar/guias/candomble';
import { acharResposta } from '@/lib/altar/guias/umbanda';
import { CenasDaSala } from './CenasDaSala';
import { LadoALado, PaisagemDosOrixas, RespeitoEFontes, Respostas } from './DesenhosDosTerreiros';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';

const cena = (id: string) => `/compendio/candomble/cenas/${id}.webp`, MESMO_LUGAR = { mesmoLugar: true };

/** Candomblé: `/altar?candomble=`, vazio, com um orixá, uma nação, alguém da casa, uma época ou uma pergunta. Nada se guarda e nada vale pontos. */
export default function PaginaDoCandomble({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<Parameters<typeof UsarNaVida>[0]['cena'] | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), orixas = useRef<HTMLDivElement>(null), historia = useRef<HTMLDivElement>(null);
  const doze = orixa(aberta)?.id ?? '', epoca = HISTORIA_DO_CANDOMBLE.cenas.find(item => item.id === aberta)?.id ?? '';
  const abrir = (id: string) => setParams({ candomble: id }, { replace: true, state: { ...MESMO_LUGAR, trilho: state?.trilho } });
  useEffect(() => {
    if (state?.mesmoLugar) return;
    const secao = acharResposta(NACOES, aberta) ? 'nacoes' : acharResposta(NA_CASA, aberta) ? 'casa' : acharResposta(PERGUNTAS_DO_CANDOMBLE, aberta) ? 'perguntas' : null, alvo = doze ? orixas.current : epoca ? historia.current : secao && document.getElementById(`candomble-${secao}`);
    if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação do Candomblé"><VoltaDaPagina pagina="candomble" /></nav>
    <header className="ds-topo-guia"><h1>Candomblé</h1><p>{TEXTOS_DO_CANDOMBLE.abertura}</p></header>

    <section className="ds-moldura" aria-labelledby="candomble-paisagem">
      <h2 id="candomble-paisagem" className="ds-titulo-ornado">A natureza</h2>
      <p>{TEXTOS_DO_CANDOMBLE.paisagem}</p>
      <PaisagemDosOrixas aberta={aberta} desenho={cena} aoConhecer={id => setParams({ candomble: id }, { replace: true, state: { trilho: `${id}-${key}` } })} />
    </section>

    {/* A chave refaz o trilho só quando a paisagem escolhe um orixá. */}
    <div ref={orixas} key={state?.trilho ?? 'doze'} className="alquimia-sala"><CenasDaSala sala={ORIXAS} aberta={doze} desenho={cena} rotulo="candomble-orixas" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <section className="ds-moldura" aria-labelledby="candomble-nacoes">
      <h2 id="candomble-nacoes" className="ds-titulo-ornado">As nações</h2>
      <p>{TEXTOS_DO_CANDOMBLE.nacoes}</p>
      <div className="teu-luz terr-quadro"><img src={cena('atabaques')} alt="" width={960} height={720} loading="lazy" decoding="async" /></div>
      <Respostas itens={NACOES} rotulo="As nações" aberta={aberta} aoAbrir={abrir} />
      <p className="liceu-nota">{TEXTOS_DO_CANDOMBLE.mistura}</p>
    </section>

    <section className="ds-moldura" aria-labelledby="candomble-casa">
      <h2 id="candomble-casa" className="ds-titulo-ornado">Quem é quem</h2>
      <p>{TEXTOS_DO_CANDOMBLE.casa}</p>
      <Respostas itens={NA_CASA} rotulo="Quem é quem na casa" aberta={aberta} aoAbrir={abrir} />
    </section>

    <div ref={historia} className="alquimia-sala"><CenasDaSala sala={HISTORIA_DO_CANDOMBLE} aberta={epoca} desenho={cena} rotulo="candomble-historia" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <section className="ds-moldura" aria-labelledby="candomble-perguntas">
      <h2 id="candomble-perguntas" className="ds-titulo-ornado">Perguntas</h2>
      <p>{TEXTOS_DO_CANDOMBLE.perguntas}</p>
      <Respostas itens={PERGUNTAS_DO_CANDOMBLE} rotulo="Perguntas sobre o Candomblé" frases aberta={aberta} aoAbrir={abrir} />
      <h3>Orixá não é santo</h3>
      <p>{TEXTOS_DO_CANDOMBLE.santos}</p>
      <LadoALado titulos={['No Rio', 'Na Bahia']} linhas={SANTOS.map(item => [item.orixa, item.rio, item.bahia] as const)} />
    </section>

    <RespeitoEFontes id="candomble" limite={TEXTOS_DO_CANDOMBLE.limite} deOnde={`${TEXTOS_DO_CANDOMBLE.livro} ${TEXTOS_DO_CANDOMBLE.deOnde}`} fontes={TEXTOS_DO_CANDOMBLE.fontes}>
      <Link className="ds-elo" to="/altar?umbanda=">A Umbanda</Link><Link className="ds-elo" to="/altar?som=tambor">O tambor</Link><Link className="ds-elo" to="/altar?compendio=candomble">A ficha no Compêndio</Link>
    </RespeitoEFontes>

    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}
