import { lazy, Suspense, useCallback, useRef, useState, type ReactNode } from 'react';
import type { SomGrimorio } from '@/lib/intro/som';
import { AberturaSegura } from './AberturaSegura';
import type { CenaDasPerguntas, PonteDoPrologo } from './GrimorioCena';
import { Prologo } from './Prologo';

/** The grimoire is the heavy part: its code, and then its 3D, come only after the first touch. */
const GrimorioCena = lazy(() => import('./GrimorioCena'));

/**
 * The opening as one story: the dark and the epigraph, the book under them, the legend, the four gestures and, on the
 * first open, the questions, all in the same scene and under the same sound.
 */
export function Abertura({ jaTenhoConta, perguntas, aoPerguntar, onComplete, onSkip, aoFalhar }: {
  readonly jaTenhoConta?: boolean;
  readonly perguntas?: (cena: CenaDasPerguntas) => ReactNode;
  readonly aoPerguntar?: () => void;
  readonly onComplete: () => void;
  readonly onSkip: () => void;
  readonly aoFalhar: () => void;
}) {
  const [entrada, setEntrada] = useState<{ som: SomGrimorio | null } | null>(null);
  const [coberta, setCoberta] = useState(true);
  const [prologo, setPrologo] = useState(true);
  const ponte = useRef<PonteDoPrologo>({ selo: () => null, pronta: false });
  const escolher = useCallback((som: SomGrimorio | null) => setEntrada({ som }), []);
  const abrir = useCallback(() => setCoberta(false), []);
  const terminar = useCallback(() => setPrologo(false), []);

  return (
    <>
      {entrada ? (
        <AberturaSegura aoFalhar={() => { void entrada.som?.encerrar(300); aoFalhar(); }}>
          <Suspense fallback={null}>
            <GrimorioCena som={entrada.som} semSom={!entrada.som} coberta={coberta} ponte={ponte} perguntas={perguntas} aoPerguntar={aoPerguntar} onComplete={onComplete} onSkip={onSkip} />
          </Suspense>
        </AberturaSegura>
      ) : null}
      {prologo ? <Prologo ponte={ponte} jaTenhoConta={jaTenhoConta} aoEscolher={escolher} aoAbrir={abrir} aoTerminar={terminar} /> : null}
    </>
  );
}

export default Abertura;
