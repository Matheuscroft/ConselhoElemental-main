/** "Como estou hoje?" (ADR-031, seção 36): a roda das qualidades, que vira de um elemento para outro, e um minuto de movimento para cada um. Mora numa sala da Magia elemental. Nada é guardado nem vale pontos. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ExternalLink, Play, Sparkles, Square } from 'lucide-react';
import { ELEMENTO_NA_RODA, ESTADOS, GESTOS_DO_CORPO, QUALIDADES, SEGUNDOS_DO_PASSO, TEXTOS_DO_CORPO, comoVirou, elementoDaRoda, escolher, gestoDoCorpo, type Roda } from '@/lib/altar/guias/corpo';
import type { Cena } from '@/lib/altar/guias/tipos';
import type { ElementId } from '@/types';

const cena = (id: string) => `/compendio/elemental/cenas/${id}.webp`;
type ParaUsar = Pick<Cena, 'nome' | 'observe' | 'gestos'>;

export function ComoEstouHoje({ nome, abertura, aoUsar }: { nome: string; abertura: string; aoUsar: (cena: ParaUsar) => void }) {
  const [roda, setRoda] = useState<Roda>({}), [virou, setVirou] = useState(''), [gesto, setGesto] = useState<ElementId>('terra'), ultimo = useRef<ElementId | undefined>(undefined), corpo = useRef<HTMLElement>(null);
  const elemento = elementoDaRoda(roda), estado = elemento && ESTADOS[elemento];
  const tocar = (id: typeof QUALIDADES[number]['id']) => {
    const nova = escolher(roda, id), agora = elementoDaRoda(nova); setRoda(nova); if (!agora) return;
    setVirou(comoVirou(ultimo.current, agora)); ultimo.current = agora; setGesto(ESTADOS[agora].oposto);
  };
  const acesa = (id: string) => roda.calor === id || roda.umidade === id;
  return <>
    <section className="ds-moldura" aria-labelledby="elemental-sala">
      <h2 id="elemental-sala" className="ds-titulo-ornado">{nome}</h2>
      <p>{abertura}</p>
      <div className="wicca-circulo corpo-roda" role="group" aria-label={TEXTOS_DO_CORPO.roda}>
        <img src={cena('roda-das-qualidades')} alt="" width={960} height={960} decoding="async" />
        {elemento && <b aria-hidden="true" style={{ '--giro': `${ELEMENTO_NA_RODA[elemento].giro}deg` } as CSSProperties} />}
        {QUALIDADES.map(item => <button key={item.id} type="button" aria-pressed={acesa(item.id)} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => tocar(item.id)}><span>{item.nome}</span></button>)}
      </div>
      <p className="liceu-nota altar-quieto">{TEXTOS_DO_CORPO.roda}</p>
      <dl className="corpo-qualidades">{QUALIDADES.map(item => <div key={item.id} data-acesa={acesa(item.id) || undefined}><dt>{item.nome}</dt><dd>{item.diz}</dd></div>)}</dl>
      <div role="status" className="elemental-hoje">{elemento && estado ? <>
        <p className="altar-frase">{ELEMENTO_NA_RODA[elemento].nome}</p>
        {virou && <p>{virou}</p>}
        <p>{estado.como} {TEXTOS_DO_CORPO.bem}</p>
        <p><strong>Para equilibrar, {ELEMENTO_NA_RODA[estado.oposto].nome.toLowerCase()}.</strong> {estado.porque}</p>
      </> : (roda.calor || roda.umidade) && <p className="liceu-nota">{TEXTOS_DO_CORPO.falta}</p>}</div>
      {elemento && estado && <div className="liceu-acoes liceu-acoes-centro">
        <button type="button" className="ds-botao" data-tipo="primario" onClick={() => corpo.current?.scrollIntoView({ block: 'start' })}>Fazer o gesto</button>
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar({ nome: `Equilibrar com ${ELEMENTO_NA_RODA[estado.oposto].nome.toLowerCase()}`, observe: estado.observe, gestos: estado.gestos })}><Sparkles size={16} aria-hidden="true" />Usar no meu dia</button>
      </div>}
    </section>
    <section ref={corpo} className="ds-moldura corpo-gestos" aria-labelledby="elemental-corpo">
      <h2 id="elemental-corpo" className="ds-titulo-ornado">Um minuto no corpo</h2>
      <p>{TEXTOS_DO_CORPO.corpo}</p>
      <div className="ds-fichas" role="group" aria-label="Escolher o elemento">{GESTOS_DO_CORPO.map(item => <button key={item.id} type="button" aria-pressed={item.id === gesto} onClick={() => setGesto(item.id)}>{ELEMENTO_NA_RODA[item.id].nome}</button>)}</div>
      <Minuto key={gesto} id={gesto} />
      <p className="liceu-nota">{TEXTOS_DO_CORPO.cuidado}</p>
    </section>
    <section className="ds-moldura" aria-labelledby="elemental-de-onde">
      <h2 id="elemental-de-onde" className="ds-titulo-ornado">De onde vem</h2>
      <p>{TEXTOS_DO_CORPO.deOnde}</p>
      <p className="compendio-fontes">{TEXTOS_DO_CORPO.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p>
    </section>
  </>;
}

/** Os quatro passos ficam à vista; o relógio só acende um de cada vez. Trocar de elemento recomeça. */
function Minuto({ id }: { id: ElementId }) {
  const gesto = gestoDoCorpo(id), [passo, setPasso] = useState(-1), andando = passo >= 0 && passo < gesto.passos.length;
  useEffect(() => { if (!andando) return; const relogio = setTimeout(() => setPasso(antes => antes + 1), SEGUNDOS_DO_PASSO * 1000); return () => clearTimeout(relogio); }, [andando, passo]);
  return <div className="corpo-minuto">
    <img className="bruxaria-cena" src={cena(`mover-${id}`)} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <header><h3>{gesto.nome}</h3><p>{gesto.tema}: {gesto.sente.toLowerCase()}</p></header>
    <ol>{gesto.passos.map((texto, i) => <li key={texto} aria-current={i === passo ? 'step' : undefined} data-feito={i < passo || undefined}>{texto}{i === passo && <i aria-hidden="true" style={{ '--dura': `${SEGUNDOS_DO_PASSO}s` } as CSSProperties} />}</li>)}</ol>
    <p role="status" className={andando ? 'sr-only' : 'altar-frase'}>{andando ? gesto.passos[passo] : passo < 0 ? gesto.serve : 'Pronto. O que mudou em você?'}</p>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setPasso(andando ? -1 : 0)}>{andando ? <><Square size={16} aria-hidden="true" />Parar</> : <><Play size={16} aria-hidden="true" />{passo < 0 ? 'Começar um minuto' : 'De novo'}</>}</button></div>
  </div>;
}
