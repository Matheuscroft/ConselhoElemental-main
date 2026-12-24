/** A intenção que a pessoa pôs neste treino, no Altar (ADR-031, fase 4). Sem ela, nada aparece. */
import { fraseDe } from '@/lib/altar/camada';
import { useAppStore } from '@/stores/appStore';
import './praticar-com-elemento.css';

export function IntencaoDoTreino({ treinoId, cicloId }: { treinoId?: string; cicloId?: string }) {
  const frase = useAppStore(state => fraseDe(state.altarItens, [treinoId && `treino:${treinoId}`, cicloId && `ciclo:${cicloId}`]));
  return frase ? <p className="intencao-do-treino">{frase}</p> : null;
}
