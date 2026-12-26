import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { FiguraExercicio } from '@/components/fitness-kit/FiguraExercicio';
import { Folha } from '@/components/ui/Folha';
import { getPoseById } from '@/constants/yoga-poses';
import type { CenaDeSala } from '@/lib/altar/guias/salas';
import { COMO_ESTOU, NA_MONTANHA, NOMES_DO_ESFORCO, PASSOS, TEXTOS_DO_YOGA, TIPOS_DE_YOGA, estadoDe, passoDe, tipoDe, type EstadoId, type PassoId, type TipoDeYoga } from '@/lib/altar/guias/yoga';
import { CenasDaSala } from './CenasDaSala';
import { SaudacaoAoSol } from './SaudacaoAoSol';
import { UsarNaVida } from './UsarNaVida';
import { FIGURAS_DO_YOGA } from './figuras-do-yoga';

const cena = (id: string) => `/compendio/yoga/cenas/${id}.webp`, MESMO_LUGAR = { mesmoLugar: true };
const Postura = ({ id }: { id: string }) => <span className="yoga-postura" aria-hidden="true"><FiguraExercicio padraoId={id} padrao={FIGURAS_DO_YOGA[id]} elemento="agua" animar={false} fase={0} janela="4 6 92 92" /></span>;

/** O Yoga por dentro: `/altar?yoga=`, vazio, com um passo da montanha, `saudacao`, `hoje` ou `tipos`. Nada aqui se guarda nem vale pontos. */
export default function PaginaDoYoga({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [tipo, setTipo] = useState<TipoDeYoga | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), passos = useRef<HTMLDivElement>(null);
  const passo = passoDe(aberta)?.id, abrir = (id: string) => setParams({ yoga: id }, { replace: true, state: MESMO_LUGAR });
  const irPara = (id: PassoId) => { abrir(id); passos.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => {
    if (state?.mesmoLugar) return;
    const alvo = passo ? passos.current : ['saudacao', 'hoje', 'tipos'].includes(aberta) ? document.getElementById(`yoga-${aberta}`) : null;
    if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação do Yoga"><Link className="ds-elo" to="/altar?aba=caminhos"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Yoga</h1><p>{TEXTOS_DO_YOGA.abertura}</p></header>

    <nav className="casa-bruxa yoga-montanha" aria-label="Os oito passos na montanha">
      <img src={cena('montanha')} alt="" width={960} height={1120} decoding="async" />
      {(Object.keys(NA_MONTANHA) as PassoId[]).map((id, i) => <button key={id} type="button" aria-current={id === passo || undefined} aria-label={`${i + 1}. ${passoDe(id)!.nome}`} style={{ left: `${NA_MONTANHA[id][0]}%`, top: `${NA_MONTANHA[id][1]}%` }} onClick={() => irPara(id)}><i aria-hidden="true" /><span>{i + 1}. {NA_MONTANHA[id][2]}</span></button>)}
    </nav>
    <p className="liceu-nota altar-quieto">{TEXTOS_DO_YOGA.montanha}</p>

    <div ref={passos} className="alquimia-sala"><CenasDaSala sala={PASSOS} aberta={passo ?? ''} desenho={cena} rotulo="yoga-passos" aoAbrir={abrir} aoUsar={setUsar} /></div>

    <SaudacaoAoSol />
    <Hoje aoVerTipo={setTipo} />

    <section className="ds-moldura" aria-labelledby="yoga-tipos">
      <h2 id="yoga-tipos" className="ds-titulo-ornado">Os tipos</h2>
      <p>{TEXTOS_DO_YOGA.tipos}</p>
      <ul className="yoga-tipos">{TIPOS_DE_YOGA.map(item => <li key={item.id}><button type="button" onClick={() => setTipo(item)}>
        <Postura id={item.postura} /><span><strong>{item.nome}</strong><small>{item.tema}</small></span><Esforco n={item.esforco} />
      </button></li>)}</ul>
    </section>

    <section className="ds-moldura" aria-labelledby="yoga-historia">
      <h2 id="yoga-historia" className="ds-titulo-ornado">História sem mito</h2>
      <dl>{TEXTOS_DO_YOGA.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DO_YOGA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DO_YOGA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DO_YOGA.deOnde}</p>
    </section>
    <section className="ds-moldura" aria-labelledby="yoga-cuidado">
      <h2 id="yoga-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS_DO_YOGA.estudos}</p>
      <ul className="budismo-acertar">{TEXTOS_DO_YOGA.cuidados.map(item => <li key={item}>{item}</li>)}</ul>
      <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/treinos?source=yoga">Treinar yoga</Link><Link className="ds-elo" to="/altar?hinduismo=caminhos">Os quatro caminhos</Link><Link className="ds-elo" to="/altar?kundalini=">O corpo sutil</Link><Link className="ds-elo" to="/chakras">Os chakras</Link></nav>
    </section>

    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
    {tipo && <Folha titulo={tipo.nome} descricao={tipo.tema} aoFechar={() => setTipo(null)} className="liceu modulo-altar"><div className="altar-folha-corpo magia-costume yoga-tipo">
      <Postura id={tipo.postura} /><Esforco n={tipo.esforco} />
      <dl><div><dt>Como é</dt><dd>{tipo.como}</dd></div><div><dt>Para quem</dt><dd>{tipo.serve}</dd></div><div><dt>De onde vem</dt><dd>{tipo.origem}</dd></div>{tipo.cuidado && <div><dt>Cuidado</dt><dd>{tipo.cuidado}</dd></div>}</dl>
      <nav className="compendio-ligacoes" aria-label="Praticar"><Link className="ds-elo" to="/treinos?source=yoga">As posturas, nos Treinos</Link></nav>
    </div></Folha>}
  </div>;
}

const Esforco = ({ n }: { n: number }) => <span className="yoga-esforco"><span aria-hidden="true">{[1, 2, 3, 4, 5].map(i => <i key={i} data-cheio={i <= n || undefined} />)}</span><small>{NOMES_DO_ESFORCO[n]}</small></span>;

/** A pessoa diz como está e recebe um começo: um tipo e três posturas, que abrem nos Treinos. */
function Hoje({ aoVerTipo }: { aoVerTipo: (tipo: TipoDeYoga) => void }) {
  const [escolhido, setEscolhido] = useState<EstadoId>(), estado = estadoDe(escolhido), tipo = tipoDe(estado?.tipo);
  return <section className="ds-moldura" aria-labelledby="yoga-hoje">
    <h2 id="yoga-hoje" className="ds-titulo-ornado">Que yoga hoje?</h2>
    <p>{TEXTOS_DO_YOGA.hoje}</p>
    <div className="cenas-gestos magia-opcoes" role="group" aria-label="Como você está">{COMO_ESTOU.map(item => <button key={item.id} type="button" aria-pressed={item.id === escolhido} onClick={() => setEscolhido(item.id)}>{item.nome}</button>)}</div>
    <div className="yoga-sugestao" aria-live="polite">{estado && tipo && <>
      <h3>{tipo.nome}</h3><p>{estado.frase}</p>
      <ul>{estado.posturas.map(id => <li key={id}><Link to={`/treinos?source=yoga&exercise=${id}`}><Postura id={id} /><span>{getPoseById(id)?.namePt}</span></Link></li>)}</ul>
      <p className="altar-frase">{estado.tempo}.</p><p className="liceu-nota">{estado.final}</p>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-elo" onClick={() => aoVerTipo(tipo)}>Como é esse tipo</button></div>
    </>}</div>
  </section>;
}
