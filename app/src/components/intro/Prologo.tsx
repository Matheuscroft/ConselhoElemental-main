import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { CITACAO, RITMO_SEM_VOZ } from '@/lib/intro/narracao';
import { criarSomGrimorio, type SomGrimorio } from '@/lib/intro/som';
import { TEXTO } from '@/lib/intro/textos';
import { criarFaiscas, type Faiscas, type Ponto } from './faiscas';
import type { PonteDoPrologo } from './GrimorioCena';
import './prologo.css';

const reduzMovimento = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const esperar = (ms: number) => new Promise<void>((r) => { window.setTimeout(r, ms); });

/** The Seal's place on the still picture of the closed book (a 390 × 844 frame drawn as `cover`), when the 3D is not there. */
function seloNoPoster(n: number): Ponto[] {
  const w = document.documentElement.clientWidth, h = window.innerHeight;
  const escala = Math.max(w / 390, h / 844), x0 = (w - 390 * escala) / 2, y0 = (h - 844 * escala) / 2;
  return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return { x: x0 + (171 + Math.cos(a) * 54) * escala, y: y0 + (481 + Math.sin(a) * 31) * escala }; });
}

type Tempo = 'convite' | 'citacao' | 'faiscas' | 'saindo';

/**
 * The dark before the book. It asks for sound inside the first touch (the only moment a browser allows it), says the
 * epigraph alone, letter by letter as it is spoken, gives its credit, and breaks it into the sparks that draw the Seal
 * on the cover underneath. Nothing heavy is fetched until that first touch: `aoEscolher` is what mounts the scene.
 */
export function Prologo({ ponte, jaTenhoConta = false, aoEscolher, aoAbrir, aoTerminar }: {
  readonly ponte: RefObject<PonteDoPrologo>;
  readonly jaTenhoConta?: boolean;
  readonly aoEscolher: (som: SomGrimorio | null) => void;
  /** The sparks are in the air: the scene underneath may come alive. */
  readonly aoAbrir: () => void;
  readonly aoTerminar: () => void;
}) {
  const [tempo, setTempo] = useState<Tempo>('convite');
  /** Pace of the words: 1 follows the voice; without it the same line runs a little faster. */
  const [passo, setPasso] = useState(1);
  const [falando, setFalando] = useState(false);
  const [parado, setParado] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fraseRef = useRef<HTMLParagraphElement | null>(null);
  const faiscas = useRef<Faiscas | null>(null);
  const som = useRef<SomGrimorio | null>(null);
  const saiu = useRef(false);

  useEffect(() => {
    if (reduzMovimento() || !canvasRef.current) return;
    const f = criarFaiscas(canvasRef.current);
    faiscas.current = f; f.repousar();
    return () => { f.dispose(); faiscas.current = null; };
  }, []);

  // fora de vista, a frase e a voz esperam juntas
  useEffect(() => {
    const vis = () => { setParado(document.hidden); void (document.hidden ? som.current?.suspender() : som.current?.retomar()); };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, []);

  const sair = useCallback(async () => {
    if (saiu.current) return;
    saiu.current = true;
    som.current?.calar();
    som.current?.carregarTrilha();
    void som.current?.prepararVoz('lenda');
    // o voo divide a placa com a cena: espera ela terminar de se montar, com um limite
    const ate = performance.now() + 5000;
    while (!ponte.current?.pronta && performance.now() < ate) await esperar(80);
    const f = faiscas.current, palavras = Array.from(fraseRef.current?.querySelectorAll<HTMLElement>('.prologo-palavra') ?? []);
    if (!f || !palavras.length) { setTempo('saindo'); aoAbrir(); await esperar(700); aoTerminar(); return; }
    const alvo = ponte.current?.selo(420) ?? seloNoPoster(420);
    const voo = f.voar(palavras, alvo, () => { aoAbrir(); som.current?.cue('luz.sobe'); });
    setTempo('faiscas');
    await voo;
    aoTerminar();
  }, [ponte, aoAbrir, aoTerminar]);

  const comecar = useCallback((comSom: boolean) => {
    if (tempo !== 'convite') return;
    if (comSom) {
      const s = criarSomGrimorio();
      som.current = s;
      void s.iniciar({ semTrilha: true });
    }
    aoEscolher(som.current);
    if (!CITACAO) { void sair(); return; }
    setTempo('citacao');
    void (async () => {
      const fonte = document.fonts?.load?.('500 24px Cinzel', 'Palavras são').catch(() => undefined);
      const [voz] = await Promise.all([
        som.current ? Promise.race([som.current.prepararVoz('citacao'), esperar(4000).then(() => false)]) : Promise.resolve(false),
        Promise.race([fonte, esperar(2500)]),
        // um segundo de escuro: a frase precisa do silêncio antes dela
        esperar(900),
      ]);
      if (saiu.current) return;
      const disse = voz && som.current?.falar('citacao');
      setPasso(disse ? 1 : RITMO_SEM_VOZ);
      setFalando(true);
    })();
  }, [tempo, aoEscolher, sair]);

  const versos = useMemo(() => {
    if (!CITACAO) return [];
    const { palavras, versos: inicio } = CITACAO;
    return inicio.map((de, i) => palavras.slice(de, inicio[i + 1] ?? palavras.length));
  }, []);
  const fimDaFala = CITACAO ? CITACAO.palavras[CITACAO.palavras.length - 1][2] : 0;

  return (
    <section className="prologo" data-tempo={tempo} data-falando={falando || undefined} data-parado={parado || undefined} style={{ '--passo': passo, '--fim': `${fimDaFala}s` } as CSSProperties} aria-label="Prólogo">
      <span className="prologo-escuro" aria-hidden="true" />
      <canvas ref={canvasRef} className="prologo-faiscas" aria-hidden="true" />

      {tempo === 'convite' ? (
        <div className="prologo-convite">
          <p className="prologo-marca">{TEXTO.nome}</p>
          <h1>{TEXTO.convite}</h1>
          <div className="prologo-acoes">
            <button type="button" className="ds-botao" data-tipo="primario" onClick={() => comecar(true)}>{TEXTO.comSom}</button>
            <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => comecar(false)}>{TEXTO.semSom}</button>
            {jaTenhoConta ? <a className="prologo-conta" href="/auth">{TEXTO.jaTenhoConta}</a> : null}
          </div>
        </div>
      ) : CITACAO ? (
        <>
          <figure className="prologo-citacao">
            <blockquote>
              <span className="sr-only">{CITACAO.palavras.map(([p]) => p).join(' ')}</span>
              <p ref={fraseRef} aria-hidden="true">
                {versos.map((verso) => (
                  <span key={verso[0][1]} className="prologo-verso">
                    {verso.map(([palavra, de, ate], i) => {
                      const letras = Array.from(palavra);
                      return (
                        <span key={de}>
                          {i ? ' ' : null}
                          <span className="prologo-palavra">
                            {letras.map((l, j) => <i key={j} style={{ '--de': `${(de + ((ate - de) * j) / letras.length).toFixed(2)}s` } as CSSProperties}>{l}</i>)}
                          </span>
                        </span>
                      );
                    })}
                  </span>
                ))}
              </p>
            </blockquote>
            <figcaption onAnimationEnd={(e) => { if (e.animationName === 'prologo-credito') window.setTimeout(() => void sair(), reduzMovimento() ? 3200 : 2100); }}>
              <strong>{CITACAO.autor}</strong>
              <small>{CITACAO.obra}</small>
            </figcaption>
          </figure>
          {tempo === 'citacao' ? <button type="button" className="prologo-pular" onClick={() => void sair()}>{TEXTO.pular}</button> : null}
        </>
      ) : null}
    </section>
  );
}

export default Prologo;
