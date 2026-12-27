import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { COMPARACAO, GIRA, GUIAS, ORIGEM_DA_UMBANDA, TEXTOS_DA_UMBANDA, VISITA, acharResposta, guiaDaUmbanda } from '@/lib/altar/guias/umbanda';
import { CenasDaSala } from './CenasDaSala';
import { EmPassos, LadoALado, RespeitoEFontes, Respostas } from './DesenhosDosTerreiros';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';

const cena = (id: string) => `/compendio/umbanda/cenas/${id}.webp`, MESMO_LUGAR = { mesmoLugar: true };

/** Umbanda: `/altar?umbanda=`, vazio, com um guia, uma época, `visita` ou uma pergunta. Nada se guarda e nada vale pontos. */
export default function PaginaDaUmbanda({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<Parameters<typeof UsarNaVida>[0]['cena'] | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), guias = useRef<HTMLDivElement>(null), origem = useRef<HTMLDivElement>(null);
  const epoca = ORIGEM_DA_UMBANDA.cenas.find(item => item.id === aberta)?.id ?? '', guia = guiaDaUmbanda(aberta)?.id ?? '';
  const abrir = (id: string) => setParams({ umbanda: id }, { replace: true, state: MESMO_LUGAR });
  useEffect(() => {
    if (state?.mesmoLugar) return;
    const alvo = guia ? guias.current : epoca ? origem.current : aberta === 'visita' || acharResposta(VISITA, aberta) ? document.getElementById('umbanda-visita') : null;
    if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Umbanda"><VoltaDaPagina pagina="umbanda" /></nav>
    <header className="ds-topo-guia"><h1>Umbanda</h1><p>{TEXTOS_DA_UMBANDA.abertura}</p></header>

    <section className="ds-moldura" aria-labelledby="umbanda-gira">
      <h2 id="umbanda-gira" className="ds-titulo-ornado">A gira</h2>
      <p>{TEXTOS_DA_UMBANDA.gira}</p>
      <EmPassos passos={GIRA} desenho={cena} rotulo="Os momentos da gira" seguir="Seguir" />
    </section>

    <div ref={guias} className="alquimia-sala"><CenasDaSala sala={GUIAS} aberta={guia} desenho={cena} rotulo="umbanda-guias" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <section className="ds-moldura" aria-labelledby="umbanda-linhas">
      <h2 id="umbanda-linhas" className="ds-titulo-ornado">As linhas</h2>
      <p>{TEXTOS_DA_UMBANDA.linhas}</p>
      <p>{TEXTOS_DA_UMBANDA.orixas}</p>
      <LadoALado titulos={['Umbanda', 'Candomblé']} linhas={COMPARACAO.map(item => [item.nome, item.umbanda, item.candomble] as const)} />
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?candomble=">O Candomblé por dentro</Link><Link className="ds-elo" to="/altar?espiritismo=">O Espiritismo por dentro</Link><Link className="ds-elo" to="/altar?compendio=guarda">Quem caminha comigo</Link></nav>
    </section>

    <div ref={origem} className="alquimia-sala"><CenasDaSala sala={ORIGEM_DA_UMBANDA} aberta={epoca} desenho={cena} rotulo="umbanda-origem" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <section className="ds-moldura" aria-labelledby="umbanda-visita">
      <h2 id="umbanda-visita" className="ds-titulo-ornado">Primeira visita</h2>
      <p>{TEXTOS_DA_UMBANDA.visita}</p>
      <Respostas itens={VISITA} rotulo="Perguntas de quem vai pela primeira vez" frases aberta={aberta} aoAbrir={abrir} />
    </section>

    <RespeitoEFontes id="umbanda" limite={TEXTOS_DA_UMBANDA.limite} deOnde={TEXTOS_DA_UMBANDA.deOnde} fontes={TEXTOS_DA_UMBANDA.fontes}>
      <Link className="ds-elo" to="/altar?quimbanda=">A Quimbanda</Link><Link className="ds-elo" to="/altar?som=ponto">O ponto cantado</Link><Link className="ds-elo" to="/altar?compendio=umbanda">A ficha no Compêndio</Link>
    </RespeitoEFontes>

    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}
