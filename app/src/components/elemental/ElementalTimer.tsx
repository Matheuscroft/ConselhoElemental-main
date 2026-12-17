import './elemental-timer.css';
import { FocoTimer, type FocoTimerProps } from '@/components/foco/FocoTimer';

export type ElementalTimerProps = FocoTimerProps;

/**
 * The timer of every activity, as the immersive focus screen. Presentation only:
 * time, pause, completion and reward stay with the owner and arrive as props.
 * It fills the dialog its owner styles with `foco-dialog`.
 */
export function ElementalTimer(props: ElementalTimerProps) {
  return <FocoTimer {...props} />;
}
