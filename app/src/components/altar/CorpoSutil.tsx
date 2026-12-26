/** O corpo sutil que se toca (ADR-031, seção 39): os três canais, as sete flores, a serpente que sobe e o néctar que desce. Só um desenho que conta: nada se guarda e nada ensina a fazer no corpo. */
import { useEffect, useState, type CSSProperties } from 'react';
import { Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ALTURA_DO_CENTRO, CENTROS, FIOS, TEXTOS_DA_KUNDALINI, fioDe, type FioId } from '@/lib/altar/guias/kundalini';
import { CHAKRAS, chakraPorId, type Chakra } from '@/lib/chakras/chakras';

/** A folha do desenho tem 300 por 400: a mesma proporção da pintura. */
const MEIO = 150, alturaDe = (id: Chakra['id']) => ALTURA_DO_CENTRO[id] * 4, ALTURAS = CHAKRAS.map(item => alturaDe(item.id)), BASE = 378, SEGUNDOS = 1.7;
/** Os canais de lado se trançam e se cruzam em cada flor, da base até a testa: um termina de cada lado. */
const trancado = (lado: 1 | -1) => ALTURAS.slice(0, 6).reduce((traco, y, i) => { if (!i) return `M${MEIO + lado * 5} ${BASE} Q${MEIO + lado * 5} ${y + 6} ${MEIO} ${y}`; const antes = ALTURAS[i - 1], bojo = MEIO + lado * (i % 2 ? 1 : -1) * 31; return `${traco} C${bojo} ${antes - (antes - y) * .28} ${bojo} ${antes - (antes - y) * .72} ${MEIO} ${y}`; }, '') + ` Q${MEIO + lado * 9} ${ALTURAS[5] - 6} ${MEIO + lado * 10} ${ALTURAS[5] + 14}`;
const IDA = trancado(-1), PINGALA = trancado(1), CANAL = `M${MEIO} ${BASE} V${ALTURAS[6]}`;
const CORPO_DA_SERPENTE = (() => { let traco = `M${MEIO} ${BASE}`; for (let y = BASE, lado = 1; y > ALTURAS[6]; y -= 14, lado *= -1) traco += ` Q${MEIO + lado * 7} ${y - 7} ${MEIO} ${Math.max(ALTURAS[6], y - 14)}`; return traco; })();

function Flor({ chakra, acesa }: { chakra: Chakra; acesa: boolean }) {
  const { petalas } = CENTROS[chakra.id], y = alturaDe(chakra.id), aneis = petalas > 16 ? [[24, 25], [18, 19], [12, 13]] : [[petalas, petalas === 2 ? 23 : 18]], largura = petalas === 2 ? 8 : Math.max(2.4, 8 - petalas * .34);
  return <g className="kund-flor" data-acesa={acesa || undefined} style={{ '--cor': chakra.cor } as CSSProperties} transform={`translate(${MEIO} ${y})`}>
    <circle className="kund-luz" r="34" />
    {aneis.map(([n, r]) => Array.from({ length: n }, (_, i) => <path key={`${r}-${i}`} className="kund-petala" transform={`rotate(${petalas === 2 ? 90 + i * 180 : i * 360 / n})`} d={`M0 -7 C${largura} -${r * .62} ${largura * .7} -${r * .82} 0 -${r} C${-largura * .7} -${r * .82} ${-largura} -${r * .62} 0 -7Z`} />))}
    <circle className="kund-miolo" r="7.5" />
  </g>;
}

export function CorpoSutil({ aberta, desenho, aoAbrir }: { aberta: string; desenho: string; aoAbrir: (id: string) => void }) {
  const fio = fioDe(aberta), escolhido = chakraPorId(aberta), [passo, setPasso] = useState<number | null>(null), tocando = passo !== null;
  // De 1 a 7, a luz está numa flor; no 8, o néctar desce; depois, para na última cena.
  useEffect(() => {
    if (passo === null || passo >= 8) return;
    const espera = setTimeout(() => setPasso(passo + 1), SEGUNDOS * 1000);
    return () => clearTimeout(espera);
  }, [passo]);
  const nivel = tocando ? Math.min(7, passo) : escolhido ? CHAKRAS.indexOf(escolhido) + 1 : 0, foco: FioId | undefined = tocando ? (passo >= 8 ? 'nectar' : 'serpente') : fio?.id;
  const centro = tocando ? (passo > 0 && passo < 8 ? CHAKRAS[passo - 1] : undefined) : escolhido, conta = tocando ? (passo === 0 ? FIOS[0] : passo >= 8 ? fioDe('nectar') : undefined) : fio;
  const abrir = (id: string) => { setPasso(null); aoAbrir(id); }, correndo = tocando && passo < 8;
  const comecar = () => setPasso(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 8 : 0);

  return <section className="kund" aria-label="O corpo sutil">
    <div className="kund-corpo" data-foco={foco} style={{ '--ritmo': `${SEGUNDOS}s`, '--altura': `${nivel ? ALTURAS[nivel - 1] - (BASE - 12) : 15}px`, '--sobe': nivel ? (BASE - ALTURAS[nivel - 1]) / (BASE - ALTURAS[6]) : 0 } as CSSProperties}>
      <img src={desenho} alt="" width={960} height={1280} decoding="async" />
      <svg viewBox="0 0 300 400" aria-hidden="true">
        <defs><radialGradient id="kund-sol"><stop offset="0" stopColor="#fff2c0" /><stop offset=".4" stopColor="#ffb648" stopOpacity=".75" /><stop offset="1" stopColor="#ff8a30" stopOpacity="0" /></radialGradient></defs>
        {([['sushumna', CANAL], ['ida', IDA], ['pingala', PINGALA]] as const).map(([id, traco]) => <path key={id} className="kund-fio" data-fio={id} data-foco={foco === id || undefined} d={traco} />)}
        <path className="kund-subindo" pathLength={1} d={CORPO_DA_SERPENTE} />
        <circle className="kund-sol" cx={MEIO} cy={ALTURAS[2]} r="38" fill="url(#kund-sol)" />
        {CHAKRAS.map((item, i) => <Flor key={item.id} chakra={item} acesa={i < nivel} />)}
        <g className="kund-serpente">
          {[[0, 25], [-4.5, 21], [-9, 17]].map(([y, r]) => <ellipse key={r} className="kund-volta" cx={MEIO} cy={BASE + 4 + y} rx={r} ry={r * .26} />)}
          <g className="kund-cabeca"><path d={`M${MEIO} ${BASE - 23} C${MEIO + 4} ${BASE - 22} ${MEIO + 8.5} ${BASE - 13} ${MEIO + 7} ${BASE - 9} C${MEIO + 6} ${BASE - 6} ${MEIO + 3} ${BASE - 6} ${MEIO + 2.4} ${BASE - 3} H${MEIO - 2.4} C${MEIO - 3} ${BASE - 6} ${MEIO - 6} ${BASE - 6} ${MEIO - 7} ${BASE - 9} C${MEIO - 8.5} ${BASE - 13} ${MEIO - 4} ${BASE - 22} ${MEIO} ${BASE - 23}Z`} /><path className="kund-lingua" d={`M${MEIO} ${BASE - 22} v-4 l-2 -3 m2 3 l2 -3`} />{[-1, 1].map(lado => <ellipse key={lado} cx={MEIO + lado * 4.3} cy={BASE - 14} rx="1" ry="1.9" transform={`rotate(${lado * -24} ${MEIO + lado * 4.3} ${BASE - 14})`} />)}<path className="kund-dorso" d={`M${MEIO} ${BASE - 17} l2 4 l-2 4 l-2 -4Z`} /></g>
        </g>
        <g className="kund-nectar"><path d={`M${MEIO - 12} ${ALTURAS[5] - 26} a12 12 0 0 0 24 0 a14 9 0 0 1 -24 0Z`} />{[0, 1, 2].map(i => <path key={i} className="kund-gota" style={{ '--n': i } as CSSProperties} d={`M${MEIO} ${ALTURAS[5] - 14} q5 8 0 11 q-5 -3 0 -11Z`} />)}</g>
      </svg>
      {CHAKRAS.map((item, i) => <button key={item.id} type="button" data-lado={i % 2 ? 'esquerda' : 'direita'} aria-pressed={item.id === centro?.id} style={{ top: `${ALTURA_DO_CENTRO[item.id]}%` }} onClick={() => abrir(item.id)}><i aria-hidden="true" /><span>{item.nome}</span></button>)}
    </div>
    <p className="liceu-nota altar-quieto">{TEXTOS_DA_KUNDALINI.corpo}</p>
    <div className="cenas-gestos kund-fios" role="group" aria-label="Os fios do corpo">{FIOS.map(item => <button key={item.id} type="button" data-fio={item.id} aria-pressed={item.id === conta?.id} onClick={() => abrir(item.id)}><i aria-hidden="true" />{item.nome}</button>)}</div>
    <div className="kund-conta" aria-live="polite">
      {centro ? <><h2>{centro.nome}</h2><p className="kund-tema">{centro.sanscrito}{CENTROS[centro.id].petalas <= 16 && `, ${CENTROS[centro.id].petalas} pétalas`}{CENTROS[centro.id].som && `, som ${CENTROS[centro.id].som}`}</p><p>{CENTROS[centro.id].texto}</p>{!tocando && <Link className="ds-elo" to={`/chakras?aba=sete&chakra=${centro.id}`}>Este centro, nos Chakras</Link>}</>
        : conta ? <><h2>{conta.nome}</h2><p className="kund-tema">{conta.tema}</p><p>{conta.texto}</p>{conta.atalho && !correndo && <Link className="ds-elo" to={conta.atalho.para}>{conta.atalho.rotulo}</Link>}</>
          : <p>{TEXTOS_DA_KUNDALINI.subida}</p>}
    </div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={correndo ? () => setPasso(null) : comecar}>{correndo ? <><Pause size={16} aria-hidden="true" />Parar</> : <><Play size={16} aria-hidden="true" />{tocando ? 'Ver de novo' : 'Ver a luz subir'}</>}</button></div>
  </section>;
}
