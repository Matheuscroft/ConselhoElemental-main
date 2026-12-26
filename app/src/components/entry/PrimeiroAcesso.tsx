import { useCallback, useEffect, useState } from 'react';
import { EntryWelcome } from '@/components/entry/EntryWelcome';
import { PesquisaInicial } from '@/components/entry/PesquisaInicial';
import { Abertura } from '@/components/intro/Abertura';
import type { CenaDasPerguntas } from '@/components/intro/GrimorioCena';
import {
  type FirstRunStep,
  initialFirstRunStep,
  clearOpeningAreas,
  nextFirstRunStep,
  rememberAwakeningSeen,
  setOpeningName,
} from '@/lib/sanctuary/first-run';
import { setBirthDatePreference } from '@/lib/sanctuary/zodiac';

/** The questions are the quiet moment to bring the pictures of the entry that comes after them. */
const aquecer = () => { void import('@/components/entry/altar-vivo').then((m) => m.aquecerAltar()).catch(() => undefined); };

const guardar = ({ nome, nascimento }: { nome: string; nascimento: string }) => {
  setOpeningName(nome);
  setBirthDatePreference(nascimento || null);
  clearOpeningAreas();
};

/**
 * The first open as one story: the epigraph, the book, the four elements and four questions over the open page, then
 * the entry that already existed. Someone who has seen the awakening lands straight on the entry, and every auth,
 * import and session guard behind it is untouched. When the grimoire cannot load, the questions stand on their own.
 */
export function PrimeiroAcesso() {
  const [inicial] = useState<FirstRunStep>(() => initialFirstRunStep());
  const [step, setStep] = useState<FirstRunStep>(inicial);

  useEffect(() => { if (step === 'pesquisa') { rememberAwakeningSeen(); aquecer(); } }, [step]);

  const seguir = useCallback(() => setStep((atual) => nextFirstRunStep(atual)), []);
  const entrar = useCallback(() => setStep('entrada'), []);
  const aoPerguntar = useCallback(() => { rememberAwakeningSeen(); aquecer(); }, []);
  const perguntas = useCallback((cena: CenaDasPerguntas) => (
    <PesquisaInicial cena={cena} onConcluir={(r) => { guardar(r); cena.concluir(); }} onPular={cena.concluir} />
  ), []);

  if (step === 'despertar') return <Abertura jaTenhoConta perguntas={perguntas} aoPerguntar={aoPerguntar} onComplete={entrar} onSkip={entrar} aoFalhar={seguir} />;
  if (step === 'pesquisa') return <PesquisaInicial onConcluir={(r) => { guardar(r); entrar(); }} onPular={entrar} />;
  return <EntryWelcome direto={inicial === 'entrada'} />;
}

export default PrimeiroAcesso;
