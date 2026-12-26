import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { FiguraExercicio } from '@/components/fitness-kit/FiguraExercicio';
import { PASSOS_DA_VOLTA, RITMOS_DA_SAUDACAO, SAUDACAO, TEXTOS_DO_YOGA, naSaudacao, type RitmoDaSaudacao } from '@/lib/altar/guias/yoga';
import { FIGURAS_DA_SAUDACAO } from './figura-saudacao';

const ULTIMA = SAUDACAO.length - 1, FIM = PASSOS_DA_VOLTA - 1;
/** O pedaço do desenho da figura que cobre o palco inteiro, com o pé no tapete. */
const PALCO = '-12 3.5 120 90', miniatura = (i: number) => `${[0, 1, 2, 9, 10, 11].includes(i) ? 20 : 3} 5 88 88`;
const suave = (u: number) => .5 - Math.cos(Math.PI * u) / 2;

/** As doze posições, uma para cada respiração. Só anda sozinha quando a pessoa começa, e para no fim da volta. */
export function SaudacaoAoSol() {
  const [passo, setPasso] = useState(0), [tocando, setTocando] = useState(false), [ritmo, setRitmo] = useState<RitmoDaSaudacao>('devagar');
  const pintorRef = useRef<((t: number) => void) | null>(null), agora = useRef(0), palco = useRef<HTMLDivElement>(null);
  const atual = naSaudacao(passo), segundos = RITMOS_DA_SAUDACAO.find(item => item.id === ritmo)!.segundos, figura = FIGURAS_DA_SAUDACAO[atual.lado === 'direita' ? 0 : 1], trocaDeLado = passo === SAUDACAO.length, fim = passo === FIM;

  useEffect(() => {
    const alvo = atual.indice / ULTIMA, de = agora.current, perto = Math.abs(alvo - de) * ULTIMA < 1.5 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches, dura = tocando ? segundos * 620 : 1100;
    const mostrar = (t: number) => { agora.current = t; pintorRef.current?.(t); };
    if (!perto || alvo === de) { mostrar(alvo); return; }
    let quadro = 0; const comeco = performance.now();
    const anda = (hora: number) => { const u = Math.min(1, Math.max(0, hora - comeco) / dura); mostrar(de + (alvo - de) * suave(u)); if (u < 1) quadro = requestAnimationFrame(anda); };
    quadro = requestAnimationFrame(anda);
    return () => cancelAnimationFrame(quadro);
    // O ritmo e o botão não recomeçam um movimento que já está no meio.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passo]);
  useEffect(() => {
    if (!tocando) return;
    const espera = window.setTimeout(() => { if (passo >= FIM) setTocando(false); else setPasso(passo + 1); }, segundos * 1000), some = () => { if (document.hidden) setTocando(false); };
    document.addEventListener('visibilitychange', some);
    return () => { window.clearTimeout(espera); document.removeEventListener('visibilitychange', some); };
  }, [tocando, passo, segundos]);

  const ir = (n: number) => { setTocando(false); setPasso(Math.min(FIM, Math.max(0, n))); };
  const comecar = () => { if (tocando) { setTocando(false); return; } if (fim) setPasso(0); setTocando(true); palco.current?.scrollIntoView({ block: 'nearest' }); };
  const ar = trocaDeLado ? 'Respire normal' : atual.ar === 'inspire' ? 'Inspire' : 'Solte o ar';

  return <section className="ds-moldura yoga-saudacao" aria-labelledby="yoga-saudacao">
    <h2 id="yoga-saudacao" className="ds-titulo-ornado">Saudação ao Sol</h2>
    <p>{TEXTOS_DO_YOGA.saudacao}</p>
    <div ref={palco} className="yoga-palco" style={{ '--sobe': passo / FIM, '--ritmo': `${segundos}s` } as CSSProperties}>
      <img src="/compendio/yoga/cenas/saudacao.webp" alt="" width={960} height={720} loading="lazy" decoding="async" />
      <i className="yoga-sol" aria-hidden="true" />
      <div className="yoga-figura" aria-hidden="true"><FiguraExercicio key={figura.id} padraoId={figura.id} padrao={figura} elemento="agua" animar={false} fase={0} janela={PALCO} pintorRef={pintorRef} /></div>
      <p className="yoga-ar" data-ar={trocaDeLado ? undefined : atual.ar} data-tocando={tocando || undefined}><i key={passo} aria-hidden="true" />{ar}</p>
    </div>
    <div className="yoga-voltas" aria-hidden="true">{Array.from({ length: PASSOS_DA_VOLTA }, (_, i) => <i key={i} data-feito={i <= passo || undefined} />)}</div>
    <div className="yoga-agora" aria-live="polite">
      <small>{atual.indice + 1} de {SAUDACAO.length}, perna {atual.lado}</small>
      <h3>{atual.nome}</h3>
      <p>{trocaDeLado ? 'Agora com a outra perna. Junte as palmas no peito.' : atual.faca}</p>
      <p className="liceu-nota">Mais leve: {atual.leve}</p>
      {fim && !tocando && <p className="altar-frase">Uma volta completa, com as duas pernas.</p>}
    </div>
    <div className="yoga-botoes">
      <button type="button" className="ds-botao" data-tipo="fantasma" aria-label="Posição anterior" disabled={passo === 0} onClick={() => ir(passo - 1)}><ChevronLeft size={24} aria-hidden="true" /></button>
      <button type="button" className="ds-botao" data-tipo="primario" onClick={comecar}>{tocando ? <Pause size={16} aria-hidden="true" /> : fim ? <RotateCcw size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}{tocando ? 'Pausar' : fim ? 'Mais uma' : passo ? 'Continuar' : 'Começar'}</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" aria-label="Próxima posição" disabled={fim} onClick={() => ir(passo + 1)}><ChevronRight size={24} aria-hidden="true" /></button>
    </div>
    <div className="ds-fichas ds-fichas--linha altar-filtro yoga-ritmo" role="group" aria-label="Ritmo">{RITMOS_DA_SAUDACAO.map(item => <button key={item.id} type="button" aria-pressed={item.id === ritmo} onClick={() => setRitmo(item.id)}>{item.nome}</button>)}</div>
    <details className="altar-grupo"><summary>As doze, uma por uma</summary><ol className="yoga-doze">{SAUDACAO.map((item, i) => <li key={i}><button type="button" aria-current={i === atual.indice || undefined} onClick={() => { ir(i); palco.current?.scrollIntoView({ block: 'center' }); }}>
      <i aria-hidden="true"><FiguraExercicio padraoId={FIGURAS_DA_SAUDACAO[0].id} padrao={FIGURAS_DA_SAUDACAO[0]} elemento="agua" animar={false} fase={i / ULTIMA} janela={miniatura(i)} /></i>
      <span>{i + 1}. {item.nome}</span><small>{item.ar === 'inspire' ? 'Inspire' : 'Solte'}</small></button></li>)}</ol></details>
    <p className="liceu-nota">{TEXTOS_DO_YOGA.prender}</p>
  </section>;
}
