import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { CAMINHOS, FAMA, TEXTOS_DA_QUIMBANDA, TRES_EXUS, caminhoDaQuimbanda } from '@/lib/altar/guias/quimbanda';
import { acharResposta } from '@/lib/altar/guias/umbanda';
import { CenasDaSala } from './CenasDaSala';
import { EmPassos, RespeitoEFontes, Respostas } from './DesenhosDosTerreiros';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';

const cena = (id: string) => `/compendio/quimbanda/cenas/${id}.webp`, MESMO_LUGAR = { mesmoLugar: true };

/** Quimbanda: `/altar?quimbanda=`, vazio, com um caminho, `fama` ou uma frase da fama. Nada se guarda e nada vale pontos. */
export default function PaginaDaQuimbanda({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<Parameters<typeof UsarNaVida>[0]['cena'] | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), caminhos = useRef<HTMLDivElement>(null), caminho = caminhoDaQuimbanda(aberta)?.id ?? '';
  const abrir = (id: string) => setParams({ quimbanda: id }, { replace: true, state: MESMO_LUGAR });
  useEffect(() => {
    if (state?.mesmoLugar) return;
    const alvo = caminho ? caminhos.current : aberta === 'fama' || acharResposta(FAMA, aberta) ? document.getElementById('quimbanda-fama') : null;
    if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Quimbanda"><VoltaDaPagina pagina="quimbanda" /></nav>
    <header className="ds-topo-guia"><h1>Quimbanda</h1><p>{TEXTOS_DA_QUIMBANDA.abertura}</p></header>

    <section className="ds-moldura" aria-labelledby="quimbanda-exus">
      <h2 id="quimbanda-exus" className="ds-titulo-ornado">Três Exus</h2>
      <p>{TEXTOS_DA_QUIMBANDA.exus}</p>
      <EmPassos passos={TRES_EXUS} desenho={cena} rotulo="As luzes da encruzilhada" seguir="Acender" />
    </section>

    <div ref={caminhos} className="alquimia-sala"><CenasDaSala sala={CAMINHOS} aberta={caminho} desenho={cena} rotulo="quimbanda-caminhos" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <section className="ds-moldura" aria-labelledby="quimbanda-fama">
      <h2 id="quimbanda-fama" className="ds-titulo-ornado">A fama</h2>
      <p>{TEXTOS_DA_QUIMBANDA.fama}</p>
      <Respostas itens={FAMA} rotulo="Frases sobre a Quimbanda" frases aberta={aberta} aoAbrir={abrir} />
      <h3>Se alguém te ameaça</h3>
      <p>{TEXTOS_DA_QUIMBANDA.medo}</p>
    </section>

    <RespeitoEFontes id="quimbanda" limite={TEXTOS_DA_QUIMBANDA.limite} deOnde={TEXTOS_DA_QUIMBANDA.deOnde} fontes={TEXTOS_DA_QUIMBANDA.fontes}>
      <Link className="ds-elo" to="/altar?umbanda=esquerda">A esquerda na Umbanda</Link><Link className="ds-elo" to="/altar?candomble=exu">Exu no Candomblé</Link><Link className="ds-elo" to="/altar?compendio=quimbanda">A ficha no Compêndio</Link>
    </RespeitoEFontes>

    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}
