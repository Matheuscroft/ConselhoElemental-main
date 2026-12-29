/** A aba Explorar (AJ.53): a busca única, as nove portas (ou os quatro elementos) e as pontes. Ler e abrir não guarda nada nem dá pontos. */
import { Suspense, lazy, useDeferredValue, useState } from 'react';
import { BookOpen, Sparkles } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { CAMINHOS } from '@/lib/altar/caminhos';
import { PONTES, PORTAS } from '@/lib/altar/explorar';
import { Capas, Medalha, Pontes } from './PecasDoExplorar';
import { PortaDaMagia } from './PortaDaMagia';
import { ComoSeparamos, QuadroDosElementos } from './PorElemento';

/** As fichas são pesadas: só chegam quando alguém busca. */
const Achados = lazy(() => import('./Achados'));

export function Explorar() {
  const [params, setParams] = useSearchParams(), porElemento = params.get('por') === 'elemento', ver = (elemento: boolean) => setParams({ aba: 'explorar', ...(elemento ? { por: 'elemento' } : {}) }, { replace: true });
  const [busca, setBusca] = useState(''), alvo = useDeferredValue(busca).trim();
  return <>
    <label className="ds-campo explorar-busca"><span>Buscar em tudo</span><input type="search" value={busca} onChange={evento => setBusca(evento.target.value)} placeholder="Arruda, runa, Umbanda, Miguel" /></label>
    {alvo ? <Suspense fallback={<p className="liceu-nota altar-quieto" role="status">Procurando…</p>}><Achados busca={alvo} /></Suspense> : <>
      <PortaDaMagia />
      <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Como dividir"><button type="button" aria-pressed={!porElemento} onClick={() => ver(false)}>Por tradição</button><button type="button" aria-pressed={porElemento} onClick={() => ver(true)}>Por elemento</button></div>
      {porElemento ? <section className="ds-moldura" aria-labelledby="explorar-elementos">
        <h2 id="explorar-elementos" className="ds-titulo-ornado">Quatro elementos</h2>
        <p className="liceu-nota altar-quieto">O que dá para praticar em cada um, venha de onde vier.</p>
        <QuadroDosElementos />
        <ComoSeparamos />
      </section> : <section className="ds-moldura" aria-labelledby="explorar-portas">
        <h2 id="explorar-portas" className="ds-titulo-ornado">Nove portas</h2>
        <p className="liceu-nota altar-quieto">Cada uma é uma família de tradições, com o jeito dela.</p>
        <div className="portas">{PORTAS.map(porta => <Medalha key={porta.id} porta={porta} conta={CAMINHOS.filter(caminho => caminho.grupo === porta.id).length} />)}</div>
      </section>}
      <section className="ds-moldura" aria-labelledby="explorar-pontes">
        <h2 id="explorar-pontes" className="ds-titulo-ornado">Pontes</h2>
        <p className="liceu-nota altar-quieto">O mesmo assunto, contado por várias portas.</p>
        <Pontes pontes={PONTES} rotulo="Pontes" />
        <p className="liceu-acoes liceu-acoes-centro"><Link className="ds-elo" to="/altar?ponte="><Sparkles size={16} aria-hidden="true" />Ver as ligações no céu</Link></p>
      </section>
      <section className="ds-moldura" aria-labelledby="explorar-listas">
        <h2 id="explorar-listas" className="ds-titulo-ornado">De todas as portas</h2>
        <Capas ids={['som', 'energia', 'opostos', 'pedras', 'ervas']} />
        <p className="liceu-acoes liceu-acoes-centro"><Link className="ds-elo" to="/altar?compendio"><BookOpen size={16} aria-hidden="true" />Ler por tema, no Compêndio</Link></p>
      </section>
    </>}
  </>;
}
