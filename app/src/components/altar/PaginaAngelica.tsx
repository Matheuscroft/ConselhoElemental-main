import { useEffect, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { A_MINHA_PARTE, ESTRADA, TEXTOS_ANGELICOS, jeitoDeFalar, paradaDaEstrada, rostoDoAnjo } from '@/lib/altar/guias/angelica';
import { CenasDaSala } from './CenasDaSala';
import { JeitosDeFalar, Pedido, Peneira, RostosDoAnjo, Viajante } from './DesenhosAngelicos';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';

const cena = (id: string) => `/compendio/angelica/cenas/${id}.webp`, MESMO_LUGAR = { mesmoLugar: true }, SECOES = ['pedido', 'peneira'];

/** Magia angelical: `/altar?angelica=`, vazio, com um rosto, uma parada da história, uma tradição, `pedido` ou `peneira`. Nada se guarda e nada vale pontos. */
export default function PaginaAngelica({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<Parameters<typeof UsarNaVida>[0]['cena'] | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), estrada = useRef<HTMLDivElement>(null);
  const abrir = (id: string) => setParams({ angelica: id }, { replace: true, state: MESMO_LUGAR });
  useEffect(() => {
    if (state?.mesmoLugar) return;
    const secao = rostoDoAnjo(aberta) ? 'rostos' : jeitoDeFalar(aberta) ? 'jeitos' : SECOES.includes(aberta) ? aberta : null, alvo = paradaDaEstrada(aberta) ? estrada.current : secao && document.getElementById(`angelica-${secao}`);
    if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Magia angelical"><VoltaDaPagina pagina="angelica" /></nav>
    <header className="ds-topo-guia"><h1>Magia angelical</h1><p>{TEXTOS_ANGELICOS.abertura}</p></header>

    <Viajante desenho={cena} />

    <section className="ds-moldura" aria-labelledby="angelica-rostos">
      <h2 id="angelica-rostos" className="ds-titulo-ornado">Os rostos</h2>
      <p>{TEXTOS_ANGELICOS.rostos}</p>
      <RostosDoAnjo aberta={aberta} desenho={cena} aoAbrir={abrir} />
    </section>

    <div ref={estrada} className="alquimia-sala"><CenasDaSala sala={ESTRADA} aberta={paradaDaEstrada(aberta)?.id ?? ''} desenho={cena} rotulo="angelica-estrada" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <section className="ds-moldura" aria-labelledby="angelica-jeitos">
      <h2 id="angelica-jeitos" className="ds-titulo-ornado">Como se fala</h2>
      <p>{TEXTOS_ANGELICOS.jeitos}</p>
      <JeitosDeFalar aberta={aberta} aoAbrir={abrir} />
      <p className="liceu-nota">{TEXTOS_ANGELICOS.parentes}</p>
      <nav className="compendio-ligacoes" aria-label="Outras linhas"><Link className="ds-elo" to="/altar?teurgia=">Teurgia</Link><Link className="ds-elo" to="/altar?goecia=">Goécia</Link><Link className="ds-elo" to="/altar?compendio=guarda&item=anjo-da-guarda">O anjo da guarda</Link></nav>
    </section>

    <section className="ds-moldura" aria-labelledby="angelica-pedido">
      <h2 id="angelica-pedido" className="ds-titulo-ornado">Um pedido</h2>
      <p>{TEXTOS_ANGELICOS.pedido}</p>
      <Pedido desenho={cena} aoTerminar={() => setUsar(A_MINHA_PARTE)} />
    </section>

    <section className="ds-moldura" aria-labelledby="angelica-peneira">
      <h2 id="angelica-peneira" className="ds-titulo-ornado">A peneira</h2>
      <p>{TEXTOS_ANGELICOS.peneira}</p>
      <Peneira />
      <p className="altar-nota altar-aviso">{TEXTOS_ANGELICOS.limite}</p>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_ANGELICOS.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_ANGELICOS.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_ANGELICOS.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?compendio=anjos">Nomes, coros e selos</Link><Link className="ds-elo" to="/altar?cerimonial=">A magia cerimonial</Link></nav>
    </section>

    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}
