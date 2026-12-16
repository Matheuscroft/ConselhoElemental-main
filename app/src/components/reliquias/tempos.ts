import { DURATION } from '@/lib/motion/motion';

/** The beats of the chest, shared by the scene and the component (which shows text and buttons on them). */
export const TEMPOS = {
  /** From its place over the week to the middle of the screen. */
  chega: DURATION.conjure * 1.35,
  /** Inside the opening: when the hasp gives, when the lid flies, when the relic is up and can be named. */
  trinco: DURATION.conjure * 0.85,
  estoura: DURATION.conjure * 1.4,
  abre: DURATION.conjure * 3.3,
  /** The relic's flight to the shelf. */
  guarda: DURATION.conjure * 1.25,
} as const;
