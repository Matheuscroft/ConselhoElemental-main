/** O elemento que combina com a luta, na ficha do exercício (ADR-031). É uma sugestão: sozinho não muda pontos. */
import { ElementIcon } from '@/components/elemental/ArcaneIcon';
import { ELEMENTS } from '@/constants';
import { elementoDaLuta } from '@/lib/altar/lutas';

export function SeloDaLuta({ luta }: { luta?: string }) {
  const elemento = elementoDaLuta(luta);
  return elemento ? <p className="fitness-exercise-focus fu-foco"><ElementIcon element={elemento} size={16} />Combina com: {ELEMENTS[elemento].name}. No treino, você escolhe se pratica com o elemento.</p> : null;
}
