import './elemental-timer.css';
import { FocoTimer, type FocoTimerProps } from '@/components/foco/FocoTimer';
import { fraseDe } from '@/lib/altar/camada';
import { useAppStore } from '@/stores/appStore';

/** `alvo`: "encargo:<id>" ou "ciclo:<id>". A intenção que a pessoa pôs nele, no Altar, aparece embaixo do título (ADR-031, fase 4). */
export type ElementalTimerProps = FocoTimerProps & { alvo?: string };

/**
 * The timer of every activity, as the immersive focus screen. Presentation only:
 * time, pause, completion and reward stay with the owner and arrive as props.
 * It fills the dialog its owner styles with `foco-dialog`.
 */
export function ElementalTimer({ alvo, ...props }: ElementalTimerProps) {
  const frase = useAppStore(state => alvo ? fraseDe(state.altarItens, [alvo]) : undefined);
  return <FocoTimer {...props} detalhe={[props.detalhe, frase].filter(Boolean).join(' · ') || undefined} />;
}
