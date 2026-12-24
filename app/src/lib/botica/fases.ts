/**
 * Desmame e aumento gradual: a dose que muda por fase (fase 3 da Botica). Puro.
 *
 * Os horários do item guardam a primeira dose; `fases` guarda só as mudanças seguintes, cada uma com o dia em que começa e a dose
 * de cada horário. Só a quantidade muda: os horários são os mesmos o tempo todo, então o alvo e os pontos do ciclo também são.
 * Os números são os da receita: o app não sugere dose nem ritmo de desmame.
 */
import type { HorarioBotica, ItemBotica } from './itens';

/** Uma mudança de dose: a partir de `de` (YYYY-MM-DD), a dose de cada horário, pelo id dele. */
export interface FaseDaDose { de: string; doses: Record<string, number> }
export const FASES_MAX = 12;

type ComFases = Pick<ItemBotica, 'horarios' | 'inicio'> & { fases?: FaseDaDose[]; fim?: string };

/** As mudanças em ordem; o que veio malformado da conta fica de fora. */
export function fasesDoItem(item: Pick<ComFases, 'fases'>): FaseDaDose[] {
  if (!Array.isArray(item.fases)) return [];
  return item.fases.filter(fase => fase && typeof fase.de === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fase.de) && fase.doses && typeof fase.doses === 'object')
    .sort((a, b) => a.de.localeCompare(b.de));
}

const comDoses = (horarios: readonly HorarioBotica[], fase: FaseDaDose | undefined): HorarioBotica[] => horarios.map(horario => {
  const dose = fase?.doses[horario.id];
  return typeof dose === 'number' && Number.isFinite(dose) && dose > 0 ? { ...horario, dose } : horario;
});

/** Os horários com a dose que vale no dia. Toda tela e toda conta que fala da dose de um dia passa por aqui. */
export function horariosNoDia(item: ComFases, dia: string): HorarioBotica[] {
  if (!item.fases) return item.horarios;
  return comDoses(item.horarios, fasesDoItem(item).filter(fase => fase.de <= dia).at(-1));
}

const vespera = (dia: string) => { const [a, m, d] = dia.split('-').map(Number), data = new Date(Date.UTC(a, m - 1, d - 1)); return data.toISOString().slice(0, 10); };

export interface TrechoDoPlano { de: string; /** Ausente quando segue sem data final. */ ate?: string; horarios: HorarioBotica[] }
/** O plano inteiro, da primeira dose à última; um trecho só quando a dose não muda. */
export function planoDaDose(item: ComFases): TrechoDoPlano[] {
  const fases = fasesDoItem(item);
  return [undefined, ...fases].map((fase, i) => {
    const ate = fases[i] ? vespera(fases[i].de) : item.fim;
    return { de: fase?.de ?? item.inicio, ...(ate ? { ate } : {}), horarios: comDoses(item.horarios, fase) };
  });
}

export interface MomentoDoPlano {
  /** 1 é a primeira dose. */
  numero: number; total: number; atual: TrechoDoPlano; proximo?: TrechoDoPlano; anterior?: TrechoDoPlano;
  /** A dose deste dia começou hoje. */
  mudouHoje: boolean;
}
/** Em que ponto do plano o dia está; `null` sem fases ou fora do tratamento. */
export function momentoDoPlano(item: ComFases, dia: string): MomentoDoPlano | null {
  const plano = planoDaDose(item);
  if (plano.length < 2 || dia < item.inicio || (item.fim && dia > item.fim)) return null;
  const i = plano.filter(trecho => trecho.de <= dia).length - 1;
  return { numero: i + 1, total: plano.length, atual: plano[i], ...(plano[i + 1] ? { proximo: plano[i + 1] } : {}), ...(plano[i - 1] ? { anterior: plano[i - 1] } : {}), mudouHoje: i > 0 && plano[i].de === dia };
}
