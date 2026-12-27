/** O céu das pontes (`/altar?ponte=…`): as nove portas como estrelas. Com uma ponte aberta, o fio liga as que falam dela, e embaixo vem o que cada uma diz. */
import { useEffect } from 'react';
import { ArrowLeft, Wind } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PONTES, PORTAS, fiosDaPonte, pontePorId, portaPorId, portasDaPonte } from '@/lib/altar/explorar';
import { DesenhoDaPorta } from './DesenhoDaPorta';
import { Capas, Medalha, Pontes } from './PecasDoExplorar';

const ESTRELAS = Array.from({ length: 60 }, (_, i) => ({ x: i * 37.7 % 100, y: i * 61.3 % 100, r: i % 5 ? .7 : 1.4 }));

export default function CeuDasPontes({ aberta }: { aberta: string }) {
  const ponte = pontePorId(aberta), ligadas = ponte && portasDaPonte(ponte);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [aberta]);
  return <>
    <nav className="ds-trilha" aria-label="Navegação das pontes"><Link className="ds-elo" to={ponte ? '/altar?ponte=' : '/altar?aba=explorar'}><ArrowLeft size={16} aria-hidden="true" />{ponte ? 'Todas as pontes' : 'Explorar'}</Link></nav>
    <header className="ds-topo-guia"><h1>{ponte ? ponte.nome : 'O céu das pontes'}</h1><p>{ponte ? 'As portas acesas falam deste assunto.' : 'Escolha um assunto e veja quais portas falam dele.'}</p></header>
    <div className="ceu-pontes" role="group" aria-label="As nove portas">
      <svg aria-hidden="true">{ESTRELAS.map((estrela, i) => <circle key={i} cx={`${estrela.x}%`} cy={`${estrela.y}%`} r={estrela.r} />)}
        {(ponte ? [ponte] : PONTES).flatMap(item => fiosDaPonte(item).map(([de, ate]) => <line key={`${item.id}-${de.id}-${ate.id}`} data-aceso={ponte ? true : undefined} x1={`${de.x}%`} y1={`${de.y}%`} x2={`${ate.x}%`} y2={`${ate.y}%`} />))}</svg>
      {PORTAS.map(porta => <Medalha key={porta.id} porta={porta} apagada={ligadas && !ligadas.includes(porta)} style={{ left: `${porta.x}%`, top: `${porta.y}%` }} />)}
    </div>
    {ponte && <>
      <div className="ds-moldura"><dl className="porta-dizeres"><div><dt>O que se parece</dt><dd>{ponte.parece}</dd></div><div><dt>O que muda</dt><dd>{ponte.muda}</dd></div></dl></div>
      <section className="ds-moldura" aria-labelledby="ponte-vozes"><h2 id="ponte-vozes" className="ds-titulo-ornado">O que cada uma diz</h2>
        <ul className="ponte-vozes">{ponte.vozes.map(voz => <li key={`${voz.porta}-${voz.quem}`} data-porta={voz.porta}><Link to={voz.para}><span className="porta-medalha"><DesenhoDaPorta id={voz.porta} /></span><span><strong>{voz.quem}</strong><span>{voz.texto}</span><small>{portaPorId(voz.porta)!.nome}</small></span></Link></li>)}</ul>
        {ponte.tema && <p className="liceu-acoes liceu-acoes-centro"><Link className="ds-elo" to={`/altar?compendio=tema-${ponte.tema}`}>Ler o tema inteiro, no Compêndio</Link></p>}
        {ponte.fazer && <p className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to={ponte.fazer.para} state={{ de: { para: `/altar?ponte=${ponte.id}`, nome: ponte.nome } }}><Wind size={18} aria-hidden="true" />{ponte.fazer.rotulo}</Link></p>}</section>
      {ponte.mais.length > 0 && <section className="ds-moldura" aria-labelledby="ponte-mais"><h2 id="ponte-mais" className="ds-titulo-ornado">Só sobre isto</h2><Capas ids={ponte.mais} /></section>}
    </>}
    <section className={ponte && 'ds-moldura'} aria-labelledby={ponte && 'ponte-outras'} aria-label={ponte ? undefined : 'Pontes'}>{ponte && <h2 id="ponte-outras" className="ds-titulo-ornado">Outras pontes</h2>}<Pontes pontes={PONTES.filter(item => item !== ponte)} rotulo="Escolher a ponte" /></section>
  </>;
}
