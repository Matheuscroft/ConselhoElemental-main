/**
 * "Eu por inteiro" (ADR-032; Matheus, 26/12/2026): as cinco vozes em volta do mago, o exercício de agora, a roda do pensamento ao hábito, os desencontros e de
 * onde a ideia vem. Mora em `/corpos?eu=…`, com o nome de uma voz, de uma história ou de um desencontro. Nada paga nem se guarda.
 */
import { useState, type CSSProperties } from 'react';
import { ArrowRight, ExternalLink, Footprints, RotateCcw, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { UsarNaVida } from '@/components/altar/UsarNaVida';
import { Mago } from '@/components/personagem/Mago';
import { JANELA, LUZES, corpoPorId, type LeituraDoCorpo } from '@/lib/corpos/corpos';
import { DESENCONTROS, HISTORIAS, LIMITE_DO_PLANO, ORIGENS, PASSOS_DO_AGORA, PONTOS, SENTIMENTOS, TEXTOS_DO_EU as T, VOZES, montarPlano, pareceIdeia, vozPorId, type PontoId, type VozId } from '@/lib/corpos/eu';
import { lerPersonagem } from '@/lib/personagem/personagem';
import { useAppStore } from '@/stores/appStore';
import '@/pages/altar.css';
import './eu.css';

/** O gesto que vai para os Encargos, com a frase já escrita. */
interface Levar { nome: string; observe: string; gestos: readonly string[]; inicial?: string; atalho?: { rotulo: string; para: string } }

export function EuPorInteiro({ pedido, leituras }: { pedido: string; leituras: readonly LeituraDoCorpo[] }) {
  const [levar, setLevar] = useState<Levar | null>(null);
  return <>
    <header className="ds-topo-guia"><h1>Eu por inteiro</h1><p>{T.abertura}</p></header>
    <Vozes inicial={vozPorId(pedido)?.id ?? 'sou'} leituras={leituras} />
    <Agora aoLevar={setLevar} />
    <Roda inicial={pedido} aoLevar={setLevar} />
    <Desencontros inicial={pedido} aoLevar={setLevar} />
    <DeOnde />
    {levar && <UsarNaVida cena={levar} inicial={levar.inicial} aoFechar={() => setLevar(null)} />}
  </>;
}

// ---------- as cinco vozes ----------

/** Onde cada voz toca o corpo, no quadro de 900 × 1240: no mago criado pela pessoa e na figura de antes, mais alta. */
const TOCA: Readonly<Record<'mago' | 'figura', Readonly<Record<VozId, readonly [number, number]>>>> = {
  mago: { penso: [430, 298], sinto: [482, 520], quero: [462, 670], faco: [312, 730], sou: [450, 590] },
  figura: { penso: [430, 215], sinto: [482, 400], quero: [462, 560], faco: [300, 660], sou: [450, 480] },
};
const LUGAR: Readonly<Record<Exclude<VozId, 'sou'>, readonly [number, number]>> = { penso: [120, 260], sinto: [780, 400], quero: [780, 800], faco: [120, 860] };

function Vozes({ inicial, leituras }: { inicial: VozId; leituras: readonly LeituraDoCorpo[] }) {
  const [id, setId] = useState<VozId>(inicial), voz = vozPorId(id)!, mago = lerPersonagem(useAppStore(state => state.user?.personagem)), toca = TOCA[mago ? 'mago' : 'figura'];
  const leitura = leituras.find(item => item.corpo === voz.corpo);
  const em = ([x, y]: readonly [number, number]) => ({ insetInlineStart: `${x / 9}%`, insetBlockStart: `${y / 12.4}%` }) as CSSProperties;
  return <section className="ds-moldura" aria-label="As cinco vozes">
    <div className="corpos-cena eu-cena" role="group" aria-label="Escolher a voz">
      {mago ? <Mago escolhas={mago} rotulo="" className="corpos-mago" /> : <img className="corpos-mago" src="/sanctuary/elemental-body-v1.png" alt="" width={913} height={1723} />}
      <svg viewBox="0 0 900 1240" aria-hidden="true">{VOZES.map(item => { if (item.id === 'sou') return null;
        const [x, y] = LUGAR[item.id as keyof typeof LUGAR], [a, b] = toca[item.id];
        return <g key={item.id} className="eu-fio" data-element={item.elemento} data-agora={id === item.id || id === 'sou' || undefined}><path d={`M${x} ${y}Q${(x + a) / 2} ${b} ${a} ${b}`} /><circle cx={a} cy={b} r={9} /></g>;
      })}</svg>
      {VOZES.map(item => <button key={item.id} type="button" className={item.id === 'sou' ? 'eu-estrela' : 'eu-voz'} data-element={item.elemento} data-luz={leituras.find(lida => lida.corpo === item.corpo)?.luz} aria-pressed={id === item.id} style={em(item.id === 'sou' ? toca.sou : LUGAR[item.id])} onClick={() => setId(item.id)}>
        <i aria-hidden="true">{item.id === 'sou' ? <svg viewBox="-28 -28 56 56"><path d="M0-27L6-6L27 0L6 6L0 27L-6 6L-27 0L-6-6Z" /></svg> : null}</i><span>{item.nome}</span></button>)}
    </div>
    <div role="status" className="elemental-hoje" data-element={voz.elemento}>
      <h2 className="eu-nome">{voz.nome}</h2><p className="altar-frase">{voz.tema}</p>
      <dl><div><dt>O que é</dt><dd>{voz.oQue}</dd></div><div><dt>Como perceber</dt><dd>{voz.percebe}</dd></div><div><dt>Com o que se confunde</dt><dd>{voz.confunde}</dd></div><div><dt>Observe em você</dt><dd>{voz.observe}</dd></div>
        <div><dt>Nos seus corpos</dt><dd>{voz.corpo ? `É a voz do corpo ${corpoPorId(voz.corpo).nome.toLowerCase()}. ${leitura?.dias ? `Em ${leitura.dias} dos últimos ${JANELA} dias o app viu algo dele: ${LUZES[leitura.luz].toLowerCase()}.` : 'Nestas semanas o app não viu nada dele, e isso não diz nada sobre você.'}` : 'É o éter, a estrela do centro. Não tem luz para medir.'}</dd></div></dl>
      <nav className="compendio-ligacoes" aria-label={`Seguir com ${voz.nome.toLowerCase()}`}><Link className="ds-elo" to={voz.atalho.para}>{voz.atalho.rotulo}</Link></nav>
    </div>
  </section>;
}

// ---------- agora, de uma vez ----------

function Agora({ aoLevar }: { aoLevar: (levar: Levar) => void }) {
  const [passo, setPasso] = useState(-1), [ditas, setDitas] = useState<Partial<Record<VozId, string>>>({}), atual = PASSOS_DO_AGORA[passo], texto = atual ? ditas[atual.voz] ?? '' : '';
  const dizer = (valor: string) => { if (atual) setDitas({ ...ditas, [atual.voz]: valor }); }, faco = ditas.faco?.trim();
  return <section className="ds-moldura" aria-labelledby="eu-agora"><h2 id="eu-agora" className="ds-titulo-ornado">Agora, de uma vez</h2>
    {passo < 0 && <><p>{T.agora}</p><div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setPasso(0)}>Começar</button></div></>}
    {passo >= 0 && <ol className="eu-ditas">{PASSOS_DO_AGORA.slice(0, passo).map(item => <li key={item.voz} data-element={vozPorId(item.voz)!.elemento}><strong>{item.comeco}</strong> {ditas[item.voz]?.trim() || '…'}</li>)}</ol>}
    {atual && <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); setPasso(passo + 1); }}>
      <p className="eu-comeco" data-element={vozPorId(atual.voz)!.elemento}>{atual.comeco}…</p>
      <label className="ds-campo" key={atual.voz}><span>{atual.pergunta}</span><input value={texto} maxLength={80} autoComplete="off" placeholder={atual.exemplo} onChange={evento => dizer(evento.target.value)} /></label>
      {atual.voz === 'sinto' && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Sentimentos">{SENTIMENTOS.map(item => <button key={item} type="button" aria-pressed={texto === item.toLowerCase()} onClick={() => dizer(item.toLowerCase())}>{item}</button>)}</div>}
      {atual.voz === 'sinto' && pareceIdeia(texto) && <p className="altar-nota altar-aviso" role="status">Isso parece um pensamento. O que ele faz você sentir?</p>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="submit" className="ds-botao" data-tipo="primario">{texto.trim() ? 'Continuar' : 'Não sei agora'}<ArrowRight size={16} aria-hidden="true" /></button></div>
      <p className="liceu-nota altar-quieto">{T.naoGuarda}</p>
    </form>}
    {passo >= PASSOS_DO_AGORA.length && <div role="status" className="eu-fim">
      <span className="eu-respira" aria-hidden="true"><Sparkles size={26} /></span><p className="altar-frase">{T.fim}</p>
      <div className="liceu-acoes liceu-acoes-centro">
        {faco && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoLevar({ nome: 'O passo de hoje', observe: 'O menor passo já conta.', gestos: [faco], inicial: faco })}><Footprints size={16} aria-hidden="true" />Levar o passo</button>}
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { setDitas({}); setPasso(0); }}><RotateCcw size={16} aria-hidden="true" />Fazer de novo</button></div>
      <nav className="compendio-ligacoes" aria-label="Guardar em outro lugar"><Link className="ds-elo" to="/mare">Registrar na Maré</Link><Link className="ds-elo" to="/diario">Escrever no Meu diário</Link></nav>
    </div>}
  </section>;
}

// ---------- a roda ----------

const NA_RODA: Readonly<Record<PontoId, readonly [number, number]>> = { pensar: [150, 34], sentir: [266, 150], agir: [150, 266], habito: [34, 150] };

function Roda({ inicial, aoLevar }: { inicial: string; aoLevar: (levar: Levar) => void }) {
  const [id, setId] = useState(HISTORIAS.find(item => item.id === inicial)?.id ?? HISTORIAS[0].id), [ponto, setPonto] = useState<PontoId | null>(null), [quando, setQuando] = useState(''), [faco, setFaco] = useState('');
  const historia = HISTORIAS.find(item => item.id === id)!, desde = PONTOS.findIndex(item => item.id === ponto), plano = montarPlano(quando, faco);
  return <section className="ds-moldura" aria-labelledby="eu-roda"><h2 id="eu-roda" className="ds-titulo-ornado">Do pensamento ao hábito</h2>
    <p>{T.roda}</p>
    <div className="ds-fichas" data-colunas="3" role="group" aria-label="Escolher a história">{HISTORIAS.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => { setId(item.id); setPonto(null); }}>{item.nome}</button>)}</div>
    <p className="eu-comeca">{historia.comeca}</p>
    <div className="eu-roda" role="group" aria-label="Escolher onde mexer">
      <svg viewBox="0 0 300 300" aria-hidden="true">{PONTOS.map((item, i) => <path key={item.id} className="eu-arco" data-mudou={desde >= 0 && i >= desde || undefined} d="M172 36A116 116 0 0 1 264 128M264 128l-9-9M264 128l3-12" transform={`rotate(${i * 90} 150 150)`} />)}</svg>
      <span className="eu-meio" aria-hidden="true"><RotateCcw size={26} /></span>
      {PONTOS.map(item => <button key={item.id} type="button" data-element={item.elemento} aria-pressed={ponto === item.id} style={{ insetInlineStart: `${NA_RODA[item.id][0] / 3}%`, insetBlockStart: `${NA_RODA[item.id][1] / 3}%` }} onClick={() => setPonto(ponto === item.id ? null : item.id)}>{item.nome}</button>)}
    </div>
    <ol className="eu-volta">{PONTOS.map((item, i) => <li key={item.id} data-element={item.elemento} data-mudou={desde >= 0 && i >= desde || undefined}><strong>{item.nome}</strong> {i === desde ? historia.muda[item.id][0] : historia.gira[item.id]}</li>).slice(0, desde < 0 ? 4 : desde + 1)}</ol>
    <div role="status" className="elemental-hoje">{ponto ? <><p className="altar-frase">{historia.muda[ponto][1]}</p><p className="liceu-nota altar-quieto">Toque em outro ponto para mexer em outro lugar.</p></> : <p className="liceu-nota altar-quieto">É assim que costuma girar. Toque num ponto da roda para mexer nele.</p>}</div>
    <form className="liceu-form eu-plano" noValidate onSubmit={evento => { evento.preventDefault(); if (plano) aoLevar({ nome: 'O meu plano', observe: 'Hora ou lugar, e uma coisa só.', gestos: [plano], inicial: plano }); }}>
      <h3>Monte o seu plano</h3><p>{T.plano}</p>
      <label className="ds-campo"><span>Se…</span><input value={quando} maxLength={LIMITE_DO_PLANO} placeholder="eu acabar o café" onChange={evento => setQuando(evento.target.value)} /></label>
      <label className="ds-campo"><span>então…</span><input value={faco} maxLength={LIMITE_DO_PLANO} placeholder="leio uma página" onChange={evento => setFaco(evento.target.value)} /></label>
      <div className="liceu-acoes liceu-acoes-centro"><button type="submit" className="ds-botao" data-tipo="secundario" disabled={!plano}>Levar para os Encargos</button></div>
    </form>
  </section>;
}

// ---------- quando um puxa para um lado ----------

function Desencontros({ inicial, aoLevar }: { inicial: string; aoLevar: (levar: Levar) => void }) {
  const [id, setId] = useState(DESENCONTROS.find(item => item.id === inicial)?.id ?? ''), aberto = DESENCONTROS.find(item => item.id === id);
  return <section className="ds-moldura" aria-labelledby="eu-desencontros"><h2 id="eu-desencontros" className="ds-titulo-ornado">Quando um puxa para um lado</h2>
    <p>Qual destes parece com você hoje?</p>
    <div className="cenas-gestos" role="group" aria-label="Escolher o desencontro">{DESENCONTROS.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => setId(item.id === id ? '' : item.id)}><span className="eu-par" aria-hidden="true">{item.entre.map(voz => <i key={voz} data-element={vozPorId(voz)!.elemento} />)}</span>{item.nome}</button>)}</div>
    <div role="status" className="elemental-hoje">{aberto && <><p>{aberto.texto}</p><p className="altar-frase">{aberto.observe}</p><div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoLevar(aberto)}>Ver passos pequenos</button></div></>}</div>
  </section>;
}

// ---------- de onde vêm ----------

function DeOnde() {
  const [id, setId] = useState(ORIGENS[0].id), origem = ORIGENS.find(item => item.id === id)!;
  return <section className="ds-moldura" aria-labelledby="eu-origens"><h2 id="eu-origens" className="ds-titulo-ornado">Quem já dividiu assim</h2>
    <p>Muita gente partiu a pessoa em pedaços para entender. As divisões se parecem, mas não são iguais.</p>
    <div className="ds-fichas" role="group" aria-label="Escolher de onde vem">{ORIGENS.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => setId(item.id)}>{item.nome}</button>)}</div>
    <div role="status" className="elemental-hoje"><h3>{origem.nome}</h3><p className="liceu-nota altar-quieto">{origem.quando}</p>
      <dl><div><dt>O que diz</dt><dd>{origem.conta}</dd></div><div><dt>O que é parecido</dt><dd>{origem.parecido}</dd></div><div><dt>O que é diferente</dt><dd>{origem.diferente}</dd></div></dl></div>
    <details className="eu-mais"><summary>A frase que todo mundo repete</summary><div>{T.frase.map(texto => <p key={texto}>{texto}</p>)}</div></details>
    <details className="eu-mais"><summary>O que os estudos dizem</summary><dl>{T.sabe.map(([nome, texto]) => <div key={nome}><dt>{nome}</dt><dd>{texto}</dd></div>)}</dl></details>
    <details className="eu-mais"><summary>Fontes</summary><p className="compendio-fontes">{T.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer noopener">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (abre em outra aba)</span></a>)}</p></details>
    <p className="altar-nota altar-aviso">{T.aviso}</p>
    <p className="liceu-nota">{T.deOnde}</p>
  </section>;
}
