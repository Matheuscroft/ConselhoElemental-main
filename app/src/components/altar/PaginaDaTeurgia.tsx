import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { DEPOIS_DA_ORACAO, HISTORIAS, TEXTOS_DA_TEURGIA, eloDe, historiaDe, luzDe } from '@/lib/altar/guias/teurgia';
import { CenasDaSala } from './CenasDaSala';
import { EscadaDasLuzes, JardimDoSol, OracaoEmTresTempos, Pavio } from './DesenhosDaTeurgia';
import { UsarNaVida } from './UsarNaVida';

const cena = (id: string) => `/compendio/teurgia/cenas/${id}.webp`, MESMO_LUGAR = { mesmoLugar: true }, SECOES = ['oracao', 'goecia', 'historia'];

/** A Teurgia por dentro: `/altar?teurgia=`, vazio, com uma das seis luzes, um elo da corrente do Sol, uma história, `oracao`, `goecia` ou `historia`. Nada se guarda e nada vale pontos. */
export default function PaginaDaTeurgia({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<Parameters<typeof UsarNaVida>[0]['cena'] | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), historias = useRef<HTMLDivElement>(null);
  const abrir = (id: string) => setParams({ teurgia: id }, { replace: true, state: MESMO_LUGAR });
  useEffect(() => {
    if (state?.mesmoLugar) return;
    const secao = luzDe(aberta) ? 'escada' : eloDe(aberta) ? 'corrente' : SECOES.includes(aberta) ? aberta : null, alvo = historiaDe(aberta) ? historias.current : secao && document.getElementById(`teurgia-${secao}`);
    if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Teurgia"><Link className="ds-elo" to="/altar?aba=caminhos"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Teurgia</h1><p>{TEXTOS_DA_TEURGIA.abertura}</p></header>

    <Pavio desenho={cena} />

    <section className="ds-moldura" aria-labelledby="teurgia-escada">
      <h2 id="teurgia-escada" className="ds-titulo-ornado">A escada</h2>
      <p>{TEXTOS_DA_TEURGIA.escada}</p>
      <EscadaDasLuzes aberta={aberta} desenho={cena} aoAbrir={abrir} />
      <p className="altar-frase">{TEXTOS_DA_TEURGIA.medida}</p>
      <p className="liceu-nota">{TEXTOS_DA_TEURGIA.daimon}</p>
      <nav className="compendio-ligacoes" aria-label="Quem mora na escada"><Link className="ds-elo" to="/altar?compendio=guarda">O daimon e o anjo da guarda</Link><Link className="ds-elo" to="/altar?compendio=anjos">Os anjos</Link><Link className="ds-elo" to="/altar?gnosticismo=">Os arcontes</Link></nav>
    </section>

    <section className="ds-moldura" aria-labelledby="teurgia-corrente">
      <h2 id="teurgia-corrente" className="ds-titulo-ornado">A corrente do Sol</h2>
      <p>{TEXTOS_DA_TEURGIA.corrente}</p>
      <JardimDoSol aberta={aberta} desenho={cena} aoAbrir={abrir} />
    </section>

    <section className="ds-moldura" aria-labelledby="teurgia-oracao">
      <h2 id="teurgia-oracao" className="ds-titulo-ornado">Uma oração</h2>
      <p>{TEXTOS_DA_TEURGIA.oracao}</p>
      <OracaoEmTresTempos aoTerminar={() => setUsar(DEPOIS_DA_ORACAO)} />
    </section>

    <div ref={historias} className="alquimia-sala"><CenasDaSala sala={HISTORIAS} aberta={historiaDe(aberta)?.id ?? ''} desenho={cena} rotulo="teurgia-historias" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <section className="ds-moldura" aria-labelledby="teurgia-goecia">
      <h2 id="teurgia-goecia" className="ds-titulo-ornado">E a goécia?</h2>
      <p>{TEXTOS_DA_TEURGIA.par}</p>
      <div className="teu-lados">{TEXTOS_DA_TEURGIA.lados.map(lado => <div key={lado.nome}><h3>{lado.nome}</h3><ul>{lado.itens.map(item => <li key={item}>{item}</li>)}</ul></div>)}</div>
      <p>{TEXTOS_DA_TEURGIA.agostinho}</p>
      <nav className="compendio-ligacoes" aria-label="O outro lado"><Link className="ds-elo" to="/altar?goecia=">A goécia por dentro</Link></nav>
    </section>

    <section className="ds-moldura" aria-labelledby="teurgia-historia">
      <h2 id="teurgia-historia" className="ds-titulo-ornado">De onde vem</h2>
      <dl>{TEXTOS_DA_TEURGIA.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <p className="altar-nota altar-aviso">{TEXTOS_DA_TEURGIA.limite}</p>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_TEURGIA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_TEURGIA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DA_TEURGIA.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?grecia=">Grécia e Roma</Link><Link className="ds-elo" to="/altar?compendio=hermetismo">Hermetismo</Link><Link className="ds-elo" to="/altar?cerimonial=">A magia cerimonial</Link></nav>
    </section>

    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}
