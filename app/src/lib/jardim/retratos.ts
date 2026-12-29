import { canteiroVazio, type Planta, type RegistroDoJardim, type TipoDePlanta } from './tipos';
import { regaDoDia } from './rega';

/** A foto de um tipo de planta, tirada da estufa em 3D (`estufa-cena.ts`). */
export const fotoDaPlanta = (tipo: TipoDePlanta | 'broto' | undefined): string => `/jardim/${tipo ?? 'folhagem'}.webp`;

export interface VasoDaEstufa { id: string; tipo: TipoDePlanta; sede: boolean; molhada: boolean; vazio: boolean }
/**
 * Os vasos na ordem da bancada: primeiro quem pede água ou já teve resposta hoje, depois as outras, por nome. A ordem não muda quando a
 * pessoa responde, para o vaso não fugir debaixo do dedo. Sem tipo escolhido, a planta aparece como folhagem.
 */
export function vasosDaEstufa(plantas: readonly Planta[], registros: readonly RegistroDoJardim[], hoje: string): VasoDaEstufa[] {
  const { faltam, respondidas } = regaDoDia(plantas, registros, hoje), sede = new Set(faltam.map(item => item.planta.id)), resposta = new Map(respondidas.map(item => [item.planta.id, item.resposta!.resposta]));
  const doDia = (id: string) => sede.has(id) || resposta.has(id);
  return plantas.filter(planta => !planta.guardada).sort((a, b) => Number(doDia(b.id)) - Number(doDia(a.id)) || Number(canteiroVazio(a)) - Number(canteiroVazio(b)) || a.nome.localeCompare(b.nome, 'pt-BR'))
    .map(planta => ({ id: planta.id, tipo: planta.tipo ?? 'folhagem', sede: sede.has(planta.id), molhada: resposta.get(planta.id) === 'regada', vazio: canteiroVazio(planta) }));
}
