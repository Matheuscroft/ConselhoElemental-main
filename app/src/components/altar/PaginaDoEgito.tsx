/** O Egito (ADR-031, seção 27): a noite dentro de Nut é o desenho e o índice, cada hora é uma cena que passa de lado, e depois vêm a balança do coração com as 42 declarações, as partes da pessoa, os deuses, o nome no cartucho, os amuletos, o ano, as contas, as práticas e a história. Mora em `/altar?egito=…`. Ler não dá pontos e nada do que se marca ou se escreve aqui é guardado. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { useTrilhoDeCenas } from '@/components/ui/useTrilhoDeCenas';
import { AMULETOS, BALANCA, CONTAS_DO_EGITO, dataCopta, DECLARACOES, DEUSES, ESTACOES_DO_NILO, HORAS, inclinacao, leituraDaBalanca, LIMITE_DO_NOME, MESES_COPTAS, nomeEmSinais, PARTES, PESOS, PRATICAS_DO_EGITO, TEXTOS_DO_EGITO, type AmuletoId, type HoraId } from '@/lib/altar/guias/egito';
import type { Cena } from '@/lib/altar/guias/tipos';
import { UsarNaVida } from './UsarNaVida';

const IDS = HORAS.map(hora => hora.id);
const cena = (id: string) => `/compendio/egito/cenas/${id}.webp`;
type ParaUsar = Pick<Cena, 'nome' | 'observe' | 'gestos' | 'atalho'>;
const no = (x: number, y: number) => ({ insetInlineStart: `${x}%`, insetBlockStart: `${y}%` }) as CSSProperties;

export default function PaginaDoEgito({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<ParaUsar | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), horas = useRef<HTMLElement>(null);
  const { trilho, atual, rolou, irPara } = useTrilhoDeCenas(IDS, aberta, id => setParams({ egito: id }, { replace: true, state: MESMO_LUGAR }));
  const mostrar = (id: HoraId) => { irPara(IDS.indexOf(id)); horas.current?.scrollIntoView({ block: 'start' }); };
  // Quem chega de fora com uma hora pedida cai nela; sem hora, começa no desenho.
  useEffect(() => { if (state?.mesmoLugar) return; if (IDS.some(id => id === aberta)) horas.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação do Egito"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Egito</h1><p>{TEXTOS_DO_EGITO.abertura}</p></header>

    <section aria-labelledby="egito-noite">
      <h2 id="egito-noite" className="ds-titulo-ornado">A noite do Sol</h2>
      <nav className="casa-bruxa egito-noite" aria-label="Escolher a hora">
        <img src={cena('noite')} alt="" width={960} height={1120} decoding="async" />
        {HORAS.map((hora, i) => <button key={hora.id} type="button" aria-current={i === atual || undefined} aria-label={`Hora ${i + 1}: ${hora.nome}`} style={no(hora.x, hora.y)} onClick={() => mostrar(hora.id)}><i aria-hidden="true">{i + 1}</i><span aria-hidden="true">{hora.rotulo}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DO_EGITO.noite}</p>
    </section>

    <section ref={horas} className="cenas" aria-labelledby="egito-horas">
      <h2 id="egito-horas" className="ds-titulo-ornado">Do poente à aurora</h2>
      <div ref={trilho} className="cenas-trilho" onScroll={rolou}>{HORAS.map((hora, i) => <article key={hora.id} inert={i !== atual} data-atual={i === atual || undefined}>
        <img className="bruxaria-cena" src={cena(hora.id)} alt="" width={960} height={720} loading="lazy" decoding="async" />
        <header><small>Hora {i + 1} de {IDS.length}</small><h3>{hora.nome}</h3><p>{hora.tema}</p></header>
        <dl>
          <div><dt>Na viagem</dt><dd>{hora.oQueE}</dd></div>
          <div><dt>Na vida real</dt><dd>{hora.naVida}</dd></div>
          <div><dt>Observe em você</dt><dd>{hora.observe}</dd></div>
          {hora.cuidado && <div><dt>Cuidado</dt><dd>{hora.cuidado}</dd></div>}
        </dl>
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setUsar(hora)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
        <nav className="compendio-ligacoes" aria-label={`Mais sobre ${hora.nome}`}><Link className="ds-elo" to={hora.atalho.para}>{hora.atalho.rotulo}</Link></nav>
      </article>)}</div>
      <nav className="bruxaria-indice taoismo-indice" aria-label="Passar de hora">{HORAS.map((hora, i) => <button key={hora.id} type="button" aria-current={i === atual || undefined} aria-label={hora.nome} onClick={() => mostrar(hora.id)}><img src={cena(hora.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /></button>)}</nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DO_EGITO.noiteDeOnde}</p>
    </section>

    <Balanca aoUsar={setUsar} />
    <Pessoa />
    <Deuses />
    <Nome />

    <section className="ds-moldura" aria-labelledby="egito-amuletos">
      <h2 id="egito-amuletos" className="ds-titulo-ornado">Os amuletos</h2>
      <ul className="taoismo-tesouros">{AMULETOS.map(item => <li key={item.id}><svg className="egito-amuleto" viewBox="0 0 48 64" aria-hidden="true">{SINAL_DO_AMULETO[item.id]}</svg><div><strong>{item.nome}</strong><p>{item.texto}</p><small>{item.diz}</small></div></li>)}</ul>
      <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to="/altar?aba=objetos">Consagrar um objeto</Link></div>
    </section>

    <Ano />

    <section className="ds-moldura" aria-labelledby="egito-contas">
      <h2 id="egito-contas" className="ds-titulo-ornado">O Egito em números</h2>
      <dl className="taoismo-contas">{CONTAS_DO_EGITO.map(item => <div key={item.nome}><dt><b>{item.numero}</b>{item.nome}</dt><dd>{item.texto}{item.atalho && <><br /><Link className="ds-elo" to={item.atalho.para}>{item.atalho.rotulo}</Link></>}</dd></div>)}</dl>
    </section>

    <section className="ds-moldura" aria-labelledby="egito-praticas">
      <h2 id="egito-praticas" className="ds-titulo-ornado">Para praticar</h2>
      <p>{PRATICAS_DO_EGITO.abertura}</p>
      <dl>{PRATICAS_DO_EGITO.itens.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}{item.atalho && <><br /><Link className="ds-elo" to={item.atalho.para}>{item.atalho.rotulo}</Link></>}</dd></div>)}</dl>
      <div className="liceu-acoes liceu-acoes-centro">{PRATICAS_DO_EGITO.modelos.map(modelo => <Link key={modelo.id} className="ds-botao" data-tipo="secundario" to={`/altar?aba=rituais&modelo=${modelo.id}`}>{modelo.nome}</Link>)}</div>
    </section>

    <section className="ds-moldura" aria-labelledby="egito-historia">
      <h2 id="egito-historia" className="ds-titulo-ornado">A história, sem mito</h2>
      <dl>{TEXTOS_DO_EGITO.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DO_EGITO.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DO_EGITO.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DO_EGITO.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?compendio=egipcia-heka">A magia egípcia</Link><Link className="ds-elo" to="/altar?compendio=kemetismo">A ficha do Kemetismo</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** O coração de um lado e a pena do outro. Cada peso marcado inclina a balança. */
function Balanca({ aoUsar }: { aoUsar: (cena: ParaUsar) => void }) {
  const [marcados, setMarcados] = useState<readonly number[]>([]), graus = inclinacao(marcados.length), desce = Math.sin(graus * Math.PI / 180) * 84, leitura = leituraDaBalanca(marcados.length);
  const reparos = PESOS.filter(peso => marcados.includes(peso.n)).map(peso => peso.reparo);
  return <section className="ds-moldura" aria-labelledby="egito-balanca">
    <h2 id="egito-balanca" className="ds-titulo-ornado">A balança do coração</h2>
    <p>{BALANCA.abertura}</p>
    <svg className="egito-balanca" viewBox="-120 -20 240 178" aria-hidden="true">
      <path className="egito-metal" d="M-5 6H5L8 140H-8ZM-34 140H34V150H-34Z" />
      <g className="egito-pende" style={{ rotate: `${-graus}deg` }}><path className="egito-metal" d="M-88 -3Q0 -13 88 -3L88 3Q0 -3 -88 3Z" /></g>
      <circle className="egito-metal" cy="-3" r="8" />
      <g className="egito-pende" style={{ translate: `0 ${desce}px` }}><path className="egito-corda" d="M-84 0L-110 72M-84 0L-58 72" /><path className="egito-metal" d="M-114 72H-54Q-58 88 -84 88T-114 72Z" /><path className="egito-coracao" d="M-84 72C-106 58-102 40-90 40L-89 33H-79L-78 40C-66 40-62 58-84 72Z" /></g>
      <g className="egito-pende" style={{ translate: `0 ${-desce}px` }}><path className="egito-corda" d="M84 0L58 72M84 0L110 72" /><path className="egito-metal" d="M54 72H114Q110 88 84 88T54 72Z" /><path className="egito-pena" d="M80 72C76 50 74 32 82 22C90 14 100 18 98 30C96 48 90 58 84 72Z" /><path className="egito-corda" d="M82 72C83 52 84 38 91 26" /></g>
    </svg>
    <div className="wicca-lado teosofia-lado" role="status"><strong>{leitura.nome}</strong><p>{leitura.texto}</p></div>
    <div className="cenas-gestos egito-pesos" role="group" aria-label="O que pesou hoje">{PESOS.map(peso => { const marcado = marcados.includes(peso.n); return <button key={peso.n} type="button" aria-pressed={marcado} onClick={() => setMarcados(antes => antes.includes(peso.n) ? antes.filter(n => n !== peso.n) : [...antes, peso.n])}>{peso.texto}</button>; })}</div>
    {reparos.length > 0 && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoUsar({ nome: 'Aliviar o coração', observe: 'Qual destes cabe em amanhã?', gestos: reparos, atalho: { rotulo: 'Meu diário', para: '/diario' } })}><Sparkles size={16} aria-hidden="true" />Escolher um gesto</button></div>}
    <p className="liceu-nota">Nada fica guardado. {BALANCA.cuidado}</p>
    <h3 className="wicca-sub">O julgamento</h3>
    <p>{BALANCA.julgamento}</p>
    <h3 className="wicca-sub">As 42 declarações</h3>
    <p>{BALANCA.declaracoes}</p>
    {DECLARACOES.map(grupo => <details key={grupo.id} className="altar-grupo"><summary>{grupo.nome} <small>{grupo.itens.length}</small></summary><ul className="egito-declaracoes">{grupo.itens.map(item => <li key={item.n}><b>{item.n}</b>{item.texto}</li>)}</ul>{grupo.id === 'dentro' && <p className="liceu-nota">{BALANCA.coracao}</p>}</details>)}
  </section>;
}

/** O desenho é o índice: tocar numa parte conta o que ela é. */
function Pessoa() {
  const [id, setId] = useState(PARTES.find(parte => parte.id === 'ib')!.id), parte = PARTES.find(item => item.id === id)!;
  return <section aria-labelledby="egito-pessoa">
    <h2 id="egito-pessoa" className="ds-titulo-ornado">De que é feita uma pessoa</h2>
    <p className="liceu-nota altar-quieto">{TEXTOS_DO_EGITO.pessoa}</p>
    <div className="casa-bruxa egito-pessoa" role="group" aria-label="Escolher a parte">
      <img src={cena('pessoa')} alt="" width={960} height={960} loading="lazy" decoding="async" />
      {PARTES.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} aria-label={item.nome} style={no(item.x, item.y)} onClick={() => setId(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.egipcio}</span></button>)}
    </div>
    <div className="wicca-lado teosofia-lado" role="status"><strong>{parte.nome} <span lang="egy-Latn">({parte.egipcio})</span></strong><p>{parte.texto}</p><small>Na vida real: {parte.naVida[0].toLowerCase() + parte.naVida.slice(1)}</small></div>
    <p className="liceu-nota altar-quieto">{TEXTOS_DO_EGITO.pessoaDeOnde}</p>
  </section>;
}

/** Os doze pelos seus sinais: um aparece de cada vez. */
function Deuses() {
  const [id, setId] = useState(DEUSES[0].id), deus = DEUSES.find(item => item.id === id)!;
  return <section className="cenas wicca-faces" aria-labelledby="egito-deuses">
    <h2 id="egito-deuses" className="ds-titulo-ornado">Doze deuses</h2>
    <p className="cenas-abertura">{TEXTOS_DO_EGITO.deuses}</p>
    <div className="wicca-cinco taoismo-oito" role="group" aria-label="Escolher o deus">{DEUSES.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} aria-label={item.nome} onClick={() => setId(item.id)}><img src={cena(`deus-${item.id}`)} alt="" width={600} height={600} loading="lazy" decoding="async" /><span aria-hidden="true">{item.nome}</span></button>)}</div>
    <article aria-live="polite">
      <img className="bruxaria-cena" src={cena(`deus-${deus.id}`)} alt="" width={600} height={600} loading="lazy" decoding="async" />
      <header><h3>{deus.nome}</h3><p>{deus.objeto}</p></header>
      <dl>
        <div><dt>Cuida de</dt><dd>{deus.quem}</dd></div>
        <div><dt>A história</dt><dd>{deus.historia}</dd></div>
        {deus.egipcio !== deus.nome && <div><dt>Nome egípcio</dt><dd lang="egy-Latn">{deus.egipcio}</dd></div>}
        <div><dt>Na vida real</dt><dd>{deus.naVida}</dd></div>
      </dl>
    </article>
    <p className="liceu-nota altar-quieto">{TEXTOS_DO_EGITO.deusesDeOnde}</p>
  </section>;
}

/** O nome em sinais de um som só. Some ao sair da página. */
function Nome() {
  const [nome, setNome] = useState(''), sinais = nomeEmSinais(nome);
  return <section className="ds-moldura" aria-labelledby="egito-nome">
    <h2 id="egito-nome" className="ds-titulo-ornado">Um nome no cartucho</h2>
    <p>{TEXTOS_DO_EGITO.nome}</p>
    <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITE_DO_NOME} autoComplete="off" onChange={evento => setNome(evento.target.value)} placeholder="Cleópatra" /></label>
    {sinais.length > 0
      ? <div className="egito-cartucho" role="img" aria-label={`${nome.trim()} em ${sinais.length} sinais`}>{sinais.map((item, i) => <span key={i}><b>{item.sinal}</b><small>{item.som}</small></span>)}</div>
      : nome.trim() && <p className="liceu-nota altar-quieto" role="status">{TEXTOS_DO_EGITO.nomeVazio}</p>}
    <p className="liceu-nota">{TEXTOS_DO_EGITO.nomeDeOnde}</p>
  </section>;
}

/** O ano numa roda: três estações, os cinco dias de fora e o dia de hoje. */
function Ano() {
  const [hoje] = useState(() => dataCopta(new Date())), [id, setId] = useState(ESTACOES_DO_NILO[hoje.estacao].id), estacao = ESTACOES_DO_NILO.find(item => item.id === id)!;
  const ponto = (dia: number, raio: number) => { const angulo = dia / 365 * 2 * Math.PI - Math.PI / 2; return `${(Math.cos(angulo) * raio).toFixed(2)} ${(Math.sin(angulo) * raio).toFixed(2)}`; };
  const arco = (de: number, ate: number) => `M${ponto(de, 104)}A104 104 0 0 1 ${ponto(ate, 104)}L${ponto(ate, 74)}A74 74 0 0 0 ${ponto(de, 74)}Z`, agora = ponto(hoje.mes * 30 + hoje.dia - .5, 89).split(' ');
  return <section className="ds-moldura" aria-labelledby="egito-ano">
    <h2 id="egito-ano" className="ds-titulo-ornado">O ano do Nilo</h2>
    <p>{TEXTOS_DO_EGITO.ano}</p>
    <svg className="taoismo-desenho egito-ano" viewBox="-120 -120 240 240" aria-hidden="true">
      {ESTACOES_DO_NILO.map((item, i) => <path key={item.id} data-estacao={item.id} data-atual={item.id === id || undefined} d={arco(i * 120, i === 3 ? 365 : (i + 1) * 120)} />)}
      <path className="taoismo-fio" d={Array.from({ length: 13 }, (_, i) => `M${ponto(i * 30, 74)}L${ponto(i * 30, 104)}`).join('')} />
      <path className="egito-corda" d={Array.from({ length: 36 }, (_, i) => `M${ponto(i * 10, 106)}L${ponto(i * 10, 111)}`).join('')} />
      <circle className="egito-agora" cx={agora[0]} cy={agora[1]} r="7" />
      <text y="-4">{hoje.dia}</text><text y="20" className="egito-mes">{MESES_COPTAS[hoje.mes]}</text>
    </svg>
    <p className="altar-quieto egito-hoje">Hoje é {hoje.dia} de {MESES_COPTAS[hoje.mes]} no calendário copta{hoje.estacao < 3 && <>, dia {hoje.diaDaSemana} da semana de dez</>}.</p>
    <div className="taoismo-passos" role="group" aria-label="Escolher a estação">{ESTACOES_DO_NILO.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => setId(item.id)}>{item.nome}</button>)}</div>
    <div className="wicca-lado teosofia-lado" role="status"><strong>{estacao.nome} <span>({estacao.egipcio})</span></strong><p>{estacao.texto}</p><small>Na vida real: {estacao.naVida[0].toLowerCase() + estacao.naVida.slice(1)}</small></div>
    <p className="liceu-nota">{TEXTOS_DO_EGITO.anoDeOnde}</p>
  </section>;
}

const SINAL_DO_AMULETO: Readonly<Record<AmuletoId, ReactNode>> = {
  ankh: <path d="M24 30C12 20 14 4 24 4S36 20 24 30V60M8 34H40" />,
  djed: <path d="M14 60H34M18 60L20 30M30 60L28 30M10 28H38M10 21H38M10 14H38M10 7H38M19 28V7M29 28V7" />,
  tyet: <path d="M24 28C12 20 14 4 24 4S36 20 24 28M24 28V60M24 28C14 28 10 34 12 50M24 28C34 28 38 34 36 50M19 28H29" />,
  escaravelho: <path d="M24 26C14 26 11 36 11 42C11 52 17 58 24 58S37 52 37 42C37 36 34 26 24 26ZM24 34V58M12 36H36M17 27C17 20 31 20 31 27M12 34L5 28L9 18M36 34L43 28L39 18M11 44L4 46M37 44L44 46M14 53L8 60M34 53L40 60M24 14A5 5 0 1 0 24 4A5 5 0 0 0 24 14" />,
  olho: <path d="M3 30Q22 14 38 28Q22 42 3 30ZM38 28H46M3 20Q22 4 44 18M20 36L16 54L23 48M26 37C30 50 44 54 45 45C45 39 37 40 39 45M22 34A6 6 0 1 0 22 22A6 6 0 0 0 22 34" />,
  shen: <path d="M24 46A19 19 0 1 0 24 8A19 19 0 0 0 24 46M4 54H44M16 46L20 54M32 46L28 54" />,
};
