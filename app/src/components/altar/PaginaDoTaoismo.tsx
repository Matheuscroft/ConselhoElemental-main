/** O Taoismo (ADR-031, seção 24): a montanha em forma de gente é o desenho e o índice, cada lugar é uma cena que passa de lado, e depois vêm a geração das coisas, o yin e o yang do dia, os trigramas, os tesouros do livro e os do corpo, os preceitos, os imortais, as contas, as práticas e a história. Mora em `/altar?taoismo=…`. Ler não dá pontos e nada do que se toca aqui é guardado. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { useTrilhoDeCenas } from '@/components/ui/useTrilhoDeCenas';
import { anguloDoTrigrama, CONTAS, GERACAO, IMORTAIS, LUGARES, momentoDoDia, ORDENS_DOS_TRIGRAMAS, partedeYang, PRATICAS_DO_TAO, PRECEITOS, TESOUROS, TEXTOS_DO_TAOISMO, trigramaDe, TRIGRAMAS, type LugarId, type OrdemDosTrigramas } from '@/lib/altar/guias/taoismo';
import type { Cena } from '@/lib/altar/guias/tipos';
import { AvancoCedoEscuto } from './AvancoCedoEscuto';
import { TesourosDoCorpo } from './TesourosDoCorpo';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';

const IDS = LUGARES.map(lugar => lugar.id);
const cena = (id: string) => `/compendio/taoismo/cenas/${id}.webp`;
type ParaUsar = Pick<Cena, 'nome' | 'observe' | 'gestos'> & Partial<Pick<Cena, 'atalho' | 'modelo'>>;
const no = (x: number, y: number) => ({ insetInlineStart: `${x}%`, insetBlockStart: `${y}%` }) as CSSProperties;

export default function PaginaDoTaoismo({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<ParaUsar | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugares = useRef<HTMLElement>(null);
  const { trilho, atual, rolou, irPara } = useTrilhoDeCenas(IDS, aberta, id => setParams({ taoismo: id }, { replace: true, state: MESMO_LUGAR }));
  const mostrar = (id: LugarId) => { irPara(IDS.indexOf(id)); lugares.current?.scrollIntoView({ block: 'start' }); };
  // Quem chega de fora com um lugar pedido, ou com `jing`, cai nele; sem lugar, começa no desenho.
  useEffect(() => { if (state?.mesmoLugar) return; if (aberta === 'jing') document.getElementById('taoismo-corpo')?.scrollIntoView({ block: 'start', behavior: 'instant' }); else if (IDS.some(id => id === aberta)) lugares.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação do Taoismo"><VoltaDaPagina pagina="taoismo" /></nav>
    <header className="ds-topo-guia"><h1>Taoismo</h1><p>{TEXTOS_DO_TAOISMO.abertura}</p></header>

    <section aria-labelledby="taoismo-montanha">
      <h2 id="taoismo-montanha" className="ds-titulo-ornado">O corpo como paisagem</h2>
      <nav className="casa-bruxa" aria-label="Escolher o lugar">
        <img src={cena('montanha')} alt="" width={960} height={1120} decoding="async" />
        {LUGARES.map((lugar, i) => <button key={lugar.id} type="button" aria-current={i === atual || undefined} aria-label={`${lugar.nome}: ${lugar.onde.toLowerCase()}`} style={no(lugar.x, lugar.y)} onClick={() => mostrar(lugar.id)}><i aria-hidden="true" /><span aria-hidden="true">{lugar.rotulo}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DO_TAOISMO.montanha}</p>
    </section>

    <section ref={lugares} className="cenas" aria-labelledby="taoismo-cenas">
      <h2 id="taoismo-cenas" className="ds-titulo-ornado">Da cabeça à coluna</h2>
      <div ref={trilho} className="cenas-trilho" onScroll={rolou}>{LUGARES.map((lugar, i) => <article key={lugar.id} inert={i !== atual} data-atual={i === atual || undefined}>
        <img className="bruxaria-cena" src={cena(lugar.id)} alt="" width={960} height={720} loading="lazy" decoding="async" />
        <header><small>{i + 1} de {IDS.length}</small><h3>{lugar.nome}</h3><p>{lugar.tema}</p></header>
        <dl>
          <div><dt>No mapa</dt><dd>{lugar.oQueE}</dd></div>
          <div><dt>Na vida real</dt><dd>{lugar.naVida}</dd></div>
          <div><dt>Observe em você</dt><dd>{lugar.observe}</dd></div>
          {lugar.cuidado && <div><dt>Cuidado</dt><dd>{lugar.cuidado}</dd></div>}
        </dl>
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setUsar(lugar)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
        <nav className="compendio-ligacoes" aria-label={`Mais sobre ${lugar.nome}`}><Link className="ds-elo" to={lugar.atalho.para}>{lugar.atalho.rotulo}</Link></nav>
      </article>)}</div>
      <nav className="bruxaria-indice taoismo-indice" aria-label="Passar de lugar">{LUGARES.map((lugar, i) => <button key={lugar.id} type="button" aria-current={i === atual || undefined} aria-label={lugar.nome} onClick={() => mostrar(lugar.id)}><img src={cena(lugar.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /></button>)}</nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DO_TAOISMO.mapa}</p>
    </section>

    <Geracao />
    <Dia />
    <AvancoCedoEscuto aoUsar={setUsar} />
    <Trigramas />

    <section className="ds-moldura" aria-labelledby="taoismo-tesouros">
      <h2 id="taoismo-tesouros" className="ds-titulo-ornado">Os três tesouros</h2>
      <p>{TESOUROS.abertura}</p>
      <ul className="taoismo-tesouros">{TESOUROS.itens.map(item => <li key={item.nome}><span className="taoismo-sinal" lang="zh-Hant" aria-hidden="true">{item.sinal[0]}</span><div><strong>{item.nome}</strong><p>{item.texto} {item.frase}</p><small>{item.naVida}</small></div></li>)}</ul>
      <p className="liceu-nota">{TESOUROS.outros}</p>
    </section>

    <TesourosDoCorpo aoUsar={setUsar} />

    <section className="ds-moldura" aria-labelledby="taoismo-preceitos">
      <h2 id="taoismo-preceitos" className="ds-titulo-ornado">Os dez preceitos</h2>
      <p>{PRECEITOS.abertura}</p>
      <ol className="wicca-passos">{PRECEITOS.itens.map(item => <li key={item.texto}><strong>{item.texto}</strong><br /><small>Hoje: {item.hoje[0].toLowerCase() + item.hoje.slice(1)}</small></li>)}</ol>
      <p className="liceu-nota">{PRECEITOS.deOnde}</p>
    </section>

    <Imortais />

    <section className="ds-moldura" aria-labelledby="taoismo-contas">
      <h2 id="taoismo-contas" className="ds-titulo-ornado">O Taoismo em números</h2>
      <dl className="taoismo-contas">{CONTAS.map(item => <div key={item.nome}><dt><b>{item.numero}</b>{item.nome}</dt><dd>{item.texto}{item.atalho && <><br /><Link className="ds-elo" to={item.atalho.para}>{item.atalho.rotulo}</Link></>}</dd></div>)}</dl>
    </section>

    <section className="ds-moldura" aria-labelledby="taoismo-praticas">
      <h2 id="taoismo-praticas" className="ds-titulo-ornado">Para praticar</h2>
      <p>{PRATICAS_DO_TAO.abertura}</p>
      <dl>{PRATICAS_DO_TAO.itens.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}{item.atalho && <><br /><Link className="ds-elo" to={item.atalho.para}>{item.atalho.rotulo}</Link></>}</dd></div>)}</dl>
      <div className="liceu-acoes liceu-acoes-centro">{PRATICAS_DO_TAO.modelos.map(modelo => <Link key={modelo.id} className="ds-botao" data-tipo="secundario" to={`/altar?aba=rituais&modelo=${modelo.id}`}>{modelo.nome}</Link>)}</div>
      <p className="liceu-nota">{TEXTOS_DO_TAOISMO.reservado}</p>
    </section>

    <section className="ds-moldura" aria-labelledby="taoismo-historia">
      <h2 id="taoismo-historia" className="ds-titulo-ornado">A história, sem mito</h2>
      <dl>{TEXTOS_DO_TAOISMO.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DO_TAOISMO.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DO_TAOISMO.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DO_TAOISMO.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?kundalini=chinesa">A volta do sopro</Link><Link className="ds-elo" to="/altar?compendio=taoismo">A ficha do Taoismo</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** O yin-yang num círculo de raio 100. A parte clara é o yang. */
function YinYang() {
  return <><circle className="taoismo-yin" r="100" /><path className="taoismo-yang" d="M0-100A100 100 0 0 1 0 100A50 50 0 0 1 0 0A50 50 0 0 0 0-100" /><circle className="taoismo-yin" cy="50" r="15" /><circle className="taoismo-yang" cy="-50" r="15" /><circle className="taoismo-fio" r="100" /></>;
}

/** Do vazio às dez mil coisas, um passo de cada vez. */
function Geracao() {
  const [passo, setPasso] = useState(0), item = GERACAO[passo];
  return <section className="ds-moldura" aria-labelledby="taoismo-geracao">
    <h2 id="taoismo-geracao" className="ds-titulo-ornado">Do vazio a tudo</h2>
    <svg className="taoismo-desenho" viewBox="-120 -120 240 240" aria-hidden="true">
      {item.id === 'tao' && <circle className="taoismo-fio" r="100" />}
      {item.id === 'um' && <><circle className="taoismo-luz" r="100" /><circle className="taoismo-fio" r="100" /></>}
      {item.id === 'dois' && <YinYang />}
      {item.id === 'tres' && <>{[[0, -46, 'taoismo-yang'], [-46, 36, 'taoismo-yin'], [46, 36, 'taoismo-luz']].map(([x, y, classe]) => <g key={classe}><circle className={String(classe)} cx={x} cy={y} r="50" /><circle className="taoismo-fio" cx={x} cy={y} r="50" /></g>)}</>}
      {item.id === 'dez-mil' && Array.from({ length: 144 }, (_, i) => { const raio = 9.1 * Math.sqrt(i), angulo = i * 2.39996; return <circle key={i} className={['taoismo-yang', 'taoismo-luz', 'taoismo-yin'][i % 3]} cx={Math.cos(angulo) * raio} cy={Math.sin(angulo) * raio} r={2 + i % 4} />; })}
    </svg>
    <div className="taoismo-passos" role="group" aria-label="Escolher o passo">{GERACAO.map((outro, i) => <button key={outro.id} type="button" aria-pressed={i === passo} aria-label={outro.nome} onClick={() => setPasso(i)}>{outro.numero}</button>)}</div>
    <div className="wicca-lado teosofia-lado" role="status"><strong>{item.nome} <span lang="zh-Hant">{item.sinal}</span></strong><p>{item.texto}</p><small>No dia a dia: {item.naVida[0].toLowerCase() + item.naVida.slice(1)}</small></div>
  </section>;
}

/** O dia inteiro no yin-yang: ele gira com a hora, que começa na de agora. */
function Dia() {
  const [hora, setHora] = useState(() => new Date().getHours()), momento = momentoDoDia(hora), yang = Math.round(partedeYang(hora) * 100);
  return <section className="ds-moldura" aria-labelledby="taoismo-dia">
    <h2 id="taoismo-dia" className="ds-titulo-ornado">O yin e o yang do dia</h2>
    <p>{TEXTOS_DO_TAOISMO.dia}</p>
    {/* Ao meio-dia, a parte clara fica no alto. */}
    <svg className="taoismo-desenho" viewBox="-120 -120 240 240" aria-hidden="true"><g style={{ rotate: `${(hora - 12) * 15 - 90}deg` }} className="taoismo-gira"><YinYang /></g></svg>
    <label className="taoismo-hora"><span>{hora} h</span><input type="range" min={0} max={23} step={1} value={hora} aria-label="Hora do dia" aria-valuetext={`${hora} horas: ${momento.nome}`} onChange={evento => setHora(Number(evento.target.value))} /></label>
    <div className="wicca-lado teosofia-lado" role="status"><strong>{momento.nome}</strong><p>{momento.texto}</p><small>Yang {yang}%, yin {100 - yang}%</small></div>
  </section>;
}

/** Os oito em volta do yin-yang, em duas ordens, e um para montar linha a linha. */
function Trigramas() {
  const [linhas, setLinhas] = useState([true, true, true]), [ordem, setOrdem] = useState<OrdemDosTrigramas>('depois'), item = trigramaDe(linhas);
  const escolher = (texto: string) => setLinhas([...texto].map(linha => linha === '1'));
  return <section className="ds-moldura" aria-labelledby="taoismo-trigramas">
    <h2 id="taoismo-trigramas" className="ds-titulo-ornado">Os oito trigramas</h2>
    <p>{TEXTOS_DO_TAOISMO.trigramas}</p>
    <div className="taoismo-bagua" role="group" aria-label="Escolher o trigrama">
      <svg viewBox="-120 -120 240 240" aria-hidden="true"><YinYang /></svg>
      {TRIGRAMAS.map(outro => { const angulo = (anguloDoTrigrama(outro, ordem) - 90) * Math.PI / 180; return <button key={outro.id} type="button" aria-pressed={outro.id === item.id} aria-label={outro.nome} style={no(50 + Math.cos(angulo) * 41, 50 + Math.sin(angulo) * 41)} onClick={() => escolher(outro.linhas)}><Linhas linhas={outro.linhas} /><span aria-hidden="true">{outro.nome}</span></button>; })}
    </div>
    <div className="taoismo-ordens" role="group" aria-label="Ordem dos trigramas">{ORDENS_DOS_TRIGRAMAS.map(outra => <button key={outra.id} type="button" aria-pressed={outra.id === ordem} onClick={() => setOrdem(outra.id)}>{outra.nome}</button>)}</div>
    <p className="liceu-nota altar-quieto">{ORDENS_DOS_TRIGRAMAS.find(outra => outra.id === ordem)!.texto} O sul fica no alto.</p>
    <div className="wicca-lado teosofia-lado" role="status"><strong>{item.nome} <span lang="zh-Latn">({item.som})</span></strong><p>{item.qualidade}. {item.naVida}</p><small>{item.familia} · {item.corpo} · {item.animal} · {item.fase} · {item[ordem]}</small></div>
    <h3 className="wicca-sub">{TEXTOS_DO_TAOISMO.montar}</h3>
    <div className="taoismo-montar" role="group" aria-label="As três linhas, de cima para baixo">{[2, 1, 0].map(i => <button key={i} type="button" aria-pressed={linhas[i]} aria-label={`Linha ${['de baixo', 'do meio', 'de cima'][i]}: ${linhas[i] ? 'inteira, yang' : 'partida, yin'}`} data-inteira={linhas[i] || undefined} onClick={() => setLinhas(linhas.map((linha, j) => j === i ? !linha : linha))}><i aria-hidden="true" /></button>)}</div>
  </section>;
}
function Linhas({ linhas }: { linhas: string }) {
  return <svg viewBox="0 0 36 30" aria-hidden="true">{[...linhas].map((linha, i) => <path key={i} d={linha === '1' ? `M2 ${25 - i * 10}H34` : `M2 ${25 - i * 10}H15M21 ${25 - i * 10}H34`} />)}</svg>;
}

/** Os oito pelos seus objetos: um aparece de cada vez. */
function Imortais() {
  const [id, setId] = useState(IMORTAIS[0].id), imortal = IMORTAIS.find(item => item.id === id)!;
  return <section className="cenas wicca-faces" aria-labelledby="taoismo-imortais">
    <h2 id="taoismo-imortais" className="ds-titulo-ornado">Os oito imortais</h2>
    <p className="cenas-abertura">{TEXTOS_DO_TAOISMO.imortais}</p>
    <div className="wicca-cinco taoismo-oito" role="group" aria-label="Escolher o imortal">{IMORTAIS.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} aria-label={item.nome} onClick={() => setId(item.id)}><img src={cena(`imortal-${item.id}`)} alt="" width={600} height={600} loading="lazy" decoding="async" /></button>)}</div>
    <article aria-live="polite">
      <img className="bruxaria-cena" src={cena(`imortal-${imortal.id}`)} alt="" width={600} height={600} loading="lazy" decoding="async" />
      <header><h3>{imortal.nome}</h3><p>{imortal.objeto}</p></header>
      <dl>
        <div><dt>Quem é</dt><dd>{imortal.quem}</dd></div>
        <div><dt>A lenda</dt><dd>{imortal.lenda}</dd></div>
        <div><dt>É de</dt><dd>{imortal.ligadoA}</dd></div>
        <div><dt>Na vida real</dt><dd>{imortal.naVida}</dd></div>
      </dl>
    </article>
    <p className="liceu-nota altar-quieto">{TEXTOS_DO_TAOISMO.imortaisDeOnde}</p>
  </section>;
}
