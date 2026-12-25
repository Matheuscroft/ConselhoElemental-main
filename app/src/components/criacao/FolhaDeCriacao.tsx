import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion, useIsPresent } from 'framer-motion';
import { ArcaneIcon, type ArcaneIconName } from '@/components/elemental/ArcaneIcon';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { ELEMENTS } from '@/constants';
import { beat, DURATION } from '@/lib/motion/motion';
import { ACENTO, type ElementoId } from '@/lib/design/palette';
import '@/styles/elemental-criacao.css';

export interface Etapa {
  id: string;
  rotulo: string;
  pergunta: string;
  /** The supporting sentence under the question. */
  apoio?: string;
  /** Whether the person can leave this step forward. */
  pronta: boolean;
  /** The element that washes the sheet on this step, when it differs from the one the caller holds (null shows the ring). */
  elemento?: ElementoId | null;
  conteudo: ReactNode;
  /** What the foot says on this step; the final summary is the default. A function receives the way to jump on. */
  rodape?: ReactNode | ((acoes: { ir: (etapa: number) => void }) => ReactNode);
}

export type TipoDeCriacao = 'ciclo' | 'ritual' | 'jornada' | 'obra' | 'invocar';

const KICKERS: Record<TipoDeCriacao, string> = { ciclo: 'Novo ciclo', ritual: 'Novo encargo', jornada: 'Nova jornada', obra: 'Nova grande obra', invocar: 'Invocar' };
const ICONES: Record<TipoDeCriacao, ArcaneIconName> = { ciclo: 'ciclo', ritual: 'ritual', jornada: 'jornada', obra: 'obra', invocar: 'invocar' };

export interface FolhaDeCriacaoProps {
  tipo: TipoDeCriacao;
  /** "folha" is the bottom sheet; "pagina" is the same anatomy without the grip, for a whole page. */
  modo?: 'folha' | 'pagina';
  etapas: readonly Etapa[];
  /** The element that washes the sheet: null shows the ring of the four colours. */
  elemento: ElementoId | null;
  /** `area` is only for callers that want to name it elsewhere; the kicker stays short (kind and element). */
  cabeca: { nome: string; meta?: ReactNode; area?: string | null };
  /** The whole sentence the foot shows on the last step. */
  resumo: string;
  /** The gold action of the last step: "Conjurar ciclo", "Criar ritual". */
  acaoFinal: string;
  rotuloContinuar?: (etapa: number) => string;
  /** Runs when the person goes forward by the primary action, before the step changes. */
  aoAvancar?: (de: number) => void;
  onConcluir: () => void;
  onCancelar: () => void;
  /** Shown in the foot, without clearing anything; pass it already as role="alert". */
  erro?: ReactNode;
  rotuloDosPassos?: string;
  /** The step it opens on (0 by default); a deep link or a test can open any step. */
  etapaInicial?: number;
  /**
   * The mature sheet (the new ritual): the head becomes the card the thing will be in the list (arch window with the seal,
   * title, and the meta once the last step is reached), the gold action sends a ring of light once the sheet is complete,
   * and creating seals the card before the sheet goes down. Off by default, so the other flows keep their head.
   */
  madura?: boolean;
}

/** One step: it slides in from the side you are going to (only a fade when motion is reduced) and cannot be touched while leaving. */
function EtapaAnimada({ chave, direcao, reduzido, aoTerminar, children }: { chave: string; direcao: 1 | -1; reduzido: boolean; aoTerminar: () => void; children: ReactNode }) {
  const presente = useIsPresent();
  return (
    <motion.div key={chave} className="cr-etapa-motion" inert={!presente} custom={direcao}
      initial="entra" animate="visivel" exit="sai"
      variants={{
        entra: (d: number) => ({ opacity: 0, x: reduzido ? 0 : d * 24 }),
        visivel: { opacity: 1, x: 0, transition: beat(reduzido ? 'feedback' : 'reveal') },
        sai: { opacity: 0, x: 0, transition: beat('feedback') },
      }}
      onAnimationComplete={(estado) => { if (estado === 'visivel') aoTerminar(); }}>
      {children}
    </motion.div>
  );
}

/**
 * The one sheet everything is created on: a living head (the element's seal, what is being created, the sentence it is
 * becoming), a brass line of steps, one question at a time on a scrolling stage, and a fixed foot with Back and a single
 * gold action. It owns only which step you are on; the values belong to whoever renders it, so the command that creates
 * the thing is untouched. The element's colour washes every step; with no element the wash is the four-colour ring.
 */
export function FolhaDeCriacao({ tipo, modo = 'folha', etapas, elemento: elementoDaFolha, cabeca, resumo, acaoFinal, rotuloContinuar, aoAvancar, onConcluir, onCancelar, erro, rotuloDosPassos = 'Passos da criação', etapaInicial = 0, madura = false }: FolhaDeCriacaoProps) {
  const [passo, setPasso] = useState(Math.min(Math.max(etapaInicial, 0), etapas.length - 1));
  const [direcao, setDirecao] = useState<1 | -1>(1);
  const reduzido = useMotionPreference();
  const perguntaRef = useRef<HTMLHeadingElement>(null);
  const [selando, setSelando] = useState(false);
  const selo = useRef<number | undefined>(undefined);
  // the seal timer never outlives the sheet, and a creation that fails (the caller shows an error) releases the card
  useEffect(() => () => window.clearTimeout(selo.current), []);
  const selado = selando && !erro;
  const etapa = etapas[passo];
  const ultimo = passo === etapas.length - 1;
  const elemento = etapa.elemento !== undefined ? etapa.elemento : elementoDaFolha;
  const ir = (proximo: number) => { if (proximo === passo || proximo < 0 || proximo >= etapas.length) return; setDirecao(proximo > passo ? 1 : -1); setPasso(proximo); };
  const avancar = () => { if (!etapa.pronta) return; aoAvancar?.(passo); ir(passo + 1); };
  // each step takes the focus once it has arrived, so a screen reader and the keyboard follow the screen
  const focarPergunta = () => { if (passo > 0) perguntaRef.current?.focus({ preventScroll: true }); };

  const estilo = { '--cr-n': etapas.length, '--cr-prog': etapas.length > 1 ? passo / (etapas.length - 1) : 0, ...(elemento ? { '--cr-cor': ACENTO[elemento] } : {}) } as CSSProperties;
  const kicker = [KICKERS[tipo], elemento ? ELEMENTS[elemento].name : ''].filter(Boolean).join(' · ');
  /** Creating: on the mature sheet the card is sealed for one settle beat (still when motion is reduced), then the caller creates. */
  const concluir = () => {
    if (!madura || reduzido) { onConcluir(); return; }
    if (selado) return;
    setSelando(true);
    selo.current = window.setTimeout(onConcluir, DURATION.settle);
  };
  const rotulo = ultimo ? acaoFinal : rotuloContinuar?.(passo) ?? 'Continuar';
  const rodape = typeof etapa.rodape === 'function' ? etapa.rodape({ ir }) : etapa.rodape;

  return (
    <form className="cr-folha" data-tipo={tipo} data-modo={modo} data-elemento={elemento ?? undefined} data-element={elemento ?? undefined} data-passo={passo} data-heroi={(passo === 0 && !madura) || undefined} data-madura={madura || undefined} style={estilo}
      onSubmit={(evento) => { evento.preventDefault(); if (!etapa.pronta) return; if (ultimo) concluir(); else avancar(); }}>
      <span className="cr-wash" aria-hidden="true" />
      <span className="cr-borda" aria-hidden="true" />
      <span className="cr-alca" aria-hidden="true" />

      {madura ? (
        <header className="cr-cabeca cr-previa" data-selando={selado || undefined}>
          <span className="cr-janela" aria-hidden="true">
            {elemento
              ? <span key={elemento} className="cr-selo"><SeloElemental element={elemento} diametro={40} ativo decorativo /></span>
              : <span className="cr-selo-neutro"><ArcaneIcon name={ICONES[tipo]} size={22} /></span>}
          </span>
          <div>
            <small className="cr-kicker">{kicker}</small>
            <strong className="cr-nome">{cabeca.nome}</strong>
            {cabeca.meta && ultimo ? <p className="cr-meta">{cabeca.meta}</p> : null}
          </div>
        </header>
      ) : (
        <header className="cr-cabeca">
          {elemento
            ? <span key={elemento} className="cr-selo"><SeloElemental element={elemento} diametro={passo === 0 ? 88 : 52} ativo decorativo /></span>
            : <span className="cr-selo-neutro" aria-hidden="true"><ArcaneIcon name={ICONES[tipo]} size={26} /></span>}
          <div>
            <small className="cr-kicker">{kicker}</small>
            <strong className="cr-nome">{cabeca.nome}</strong>
            {cabeca.meta ? <p className="cr-meta">{cabeca.meta}</p> : null}
          </div>
        </header>
      )}
      <hr className="ds-filete" />

      <ol className="cr-passos" aria-label={rotuloDosPassos}>
        {etapas.map((e, i) => (
          <li key={e.id} data-estado={i < passo ? 'feito' : i === passo ? 'atual' : 'depois'}>
            <button type="button" disabled={i > passo && !etapa.pronta} aria-current={i === passo ? 'step' : undefined} data-complete={i < passo ? 'true' : undefined}
              onClick={() => { if (i <= passo || etapa.pronta) ir(i); }}>
              <i aria-hidden="true">{i < passo ? <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 6.4 5 8.8 9.6 3.6" /></svg> : null}</i><span>{e.rotulo}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="cr-palco" data-direcao={direcao === 1 ? 'avanca' : 'volta'}>
        <AnimatePresence mode="wait" initial={false} custom={direcao}>
          <EtapaAnimada key={etapa.id} chave={etapa.id} direcao={direcao} reduzido={reduzido} aoTerminar={focarPergunta}>
            <section className="cr-etapa" aria-labelledby={`cr-pergunta-${etapa.id}`}>
              <h3 id={`cr-pergunta-${etapa.id}`} ref={perguntaRef} className="cr-pergunta" tabIndex={-1}>{etapa.pergunta}</h3>
              {etapa.apoio ? <p className="cr-apoio">{etapa.apoio}</p> : null}
              {etapa.conteudo}
            </section>
          </EtapaAnimada>
        </AnimatePresence>
      </div>

      <footer className="cr-pe">
        {erro ? <div className="cr-erro">{erro}</div> : null}
        <div className="cr-resumo" aria-live="polite">{rodape ?? (ultimo ? resumo : '')}</div>
        {/* "Continuar com Encargo" não cabe ao lado do Cancelar na letra cheia: o par inteiro diminui, para continuar igual. */}
        <div className="cr-botoes" data-longo={rotulo.length > 18 ? '' : undefined}>
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={passo === 0 ? onCancelar : () => ir(passo - 1)}>{passo === 0 ? 'Cancelar' : 'Voltar'}</button>
          {madura ? (
            <span className="cr-primario">
              <button type="submit" className="ds-botao" data-tipo="primario" disabled={!etapa.pronta || selado}>{rotulo}</button>
              {ultimo && etapa.pronta ? <span className="cr-anel" aria-hidden="true" /> : null}
            </span>
          ) : (
            <button type="submit" className="ds-botao" data-tipo="primario" disabled={!etapa.pronta}>{rotulo}</button>
          )}
        </div>
      </footer>
    </form>
  );
}

export default FolhaDeCriacao;
