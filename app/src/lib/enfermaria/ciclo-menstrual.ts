/**
 * Ciclo menstrual (ADR-037). Desligado até a pessoa ligar na Enfermaria. Guarda os dias que ela anotou e estima a próxima
 * menstruação pelos ciclos dela. Não fala em período fértil, gravidez nem diagnóstico, e não paga. Puro.
 */
import { diasEntre, somarDias } from '@/lib/temporal/ultima-vez';
import type { AjustesDoCiclo, DiaMenstrual, Fluxo, RegistroDaEnfermaria } from './tipos';

export const ROTA_DO_CICLO = '/enfermaria/ciclo';
export const ID_DOS_AJUSTES = 'ciclo:ajustes';
export const idDoDiaMenstrual = (dia: string) => `ciclo:dia:${dia}`;

export const FLUXOS: ReadonlyArray<{ id: Fluxo; nome: string }> = [
  { id: 'veio', nome: 'Veio' }, { id: 'leve', nome: 'Leve' }, { id: 'medio', nome: 'Médio' }, { id: 'intenso', nome: 'Intenso' }, { id: 'escape', nome: 'Só um escape' },
];
export const SINTOMAS: ReadonlyArray<{ id: string; nome: string }> = [
  { id: 'colica', nome: 'Cólica' }, { id: 'cabeca', nome: 'Dor de cabeça' }, { id: 'costas', nome: 'Dor nas costas' }, { id: 'seios', nome: 'Seios sensíveis' }, { id: 'inchaco', nome: 'Inchaço' }, { id: 'cansaco', nome: 'Cansaço' },
  { id: 'humor', nome: 'Humor mexido' }, { id: 'sono', nome: 'Sono ruim' }, { id: 'pele', nome: 'Espinhas' }, { id: 'enjoo', nome: 'Enjoo' }, { id: 'intestino', nome: 'Intestino mexido' }, { id: 'fome', nome: 'Mais fome' },
];
export const NOTA_DO_CICLO = 500, COSTUME_MINIMO = 15, COSTUME_MAXIMO = 60;
/** Até quantos dias entre duas anotações ainda são a mesma menstruação: um dia esquecido não abre outra. */
const MESMA_MENSTRUACAO = 3;
/** Quantos ciclos entram na conta, a folga de quem tem poucos anotados e quando a última já está longe demais para prever. */
const ULTIMOS = 6, FOLGA = 3, FOLGA_MINIMA = 2, SEM_PREVISAO_DEPOIS_DE = 90;

const DIA = /^\d{4}-\d{2}-\d{2}$/;
export const ehDoCicloMenstrual = (registro: RegistroDaEnfermaria): registro is AjustesDoCiclo | DiaMenstrual => registro.kind === 'nota' && 'ciclo' in registro;
export const ajustesDoCiclo = (registros: readonly RegistroDaEnfermaria[]) => registros.find((r): r is AjustesDoCiclo => ehDoCicloMenstrual(r) && r.ciclo === 'ajustes');
export const cicloLigado = (registros: readonly RegistroDaEnfermaria[]) => ajustesDoCiclo(registros)?.ligado === true;
export const diasMenstruaisDe = (registros: readonly RegistroDaEnfermaria[]) => registros.filter((r): r is DiaMenstrual => ehDoCicloMenstrual(r) && r.ciclo === 'dia').sort((a, b) => a.dia.localeCompare(b.dia));

export type EntradaDoDia = Pick<DiaMenstrual, 'fluxo' | 'sintomas' | 'nota'>;
/** Sem nada marcado, devolve `null`: o dia sai. */
export function conferirDiaMenstrual(dia: string, entrada: EntradaDoDia, hoje: string): DiaMenstrual | null {
  if (!DIA.test(dia) || dia > hoje) throw new Error('Escolha hoje ou um dia que já passou.');
  const fluxo = FLUXOS.find(item => item.id === entrada.fluxo)?.id, sintomas = SINTOMAS.map(item => item.id).filter(id => entrada.sintomas?.includes(id)), nota = entrada.nota?.trim().slice(0, NOTA_DO_CICLO);
  if (!fluxo && !sintomas.length && !nota) return null;
  return { id: idDoDiaMenstrual(dia), kind: 'nota', ciclo: 'dia', dia, ...(fluxo ? { fluxo } : {}), ...(sintomas.length ? { sintomas } : {}), ...(nota ? { nota } : {}) };
}
export function conferirCostume(costume: number | undefined): number | undefined {
  if (costume === undefined) return undefined;
  if (!Number.isInteger(costume) || costume < COSTUME_MINIMO || costume > COSTUME_MAXIMO) throw new Error(`Diga um número entre ${COSTUME_MINIMO} e ${COSTUME_MAXIMO} dias, ou deixe vazio.`);
  return costume;
}

export interface Menstruacao { inicio: string; fim: string; /** Dias até o começo da seguinte. A última ainda não tem. */ ciclo?: number }
/** Da mais antiga para a mais nova. O escape não abre nem estica uma menstruação. */
export function menstruacoes(registros: readonly RegistroDaEnfermaria[]): Menstruacao[] {
  const lista: Menstruacao[] = [];
  for (const { dia, fluxo } of diasMenstruaisDe(registros)) {
    if (!fluxo || fluxo === 'escape') continue;
    const ultima = lista.at(-1);
    if (ultima && diasEntre(ultima.fim, dia) <= MESMA_MENSTRUACAO) ultima.fim = dia;
    else { if (ultima) ultima.ciclo = diasEntre(ultima.inicio, dia); lista.push({ inicio: dia, fim: dia }); }
  }
  return lista;
}

export interface Previsao { dia: string; de: string; ate: string; /** Pelos ciclos anotados, ou pelo que a pessoa disse. */ por: 'ciclos' | 'costume' }
export interface EstadoDoCiclo {
  menstruacoes: Menstruacao[];
  /** Hoje, contado do começo da última menstruação, que é o dia 1. */
  diaDoCiclo?: number;
  menstruada: boolean;
  previsao?: Previsao;
  /** O tamanho usado na previsão. */
  tamanho?: number;
}
/** Só os ciclos de tamanho plausível entram na conta: fora disso, o mais provável é que falte anotação. */
const contam = (lista: readonly Menstruacao[]) => lista.flatMap(({ ciclo }) => ciclo && ciclo >= COSTUME_MINIMO && ciclo <= COSTUME_MAXIMO ? [ciclo] : []).slice(-ULTIMOS);
const mediana = (valores: readonly number[]) => { const ordem = [...valores].sort((a, b) => a - b), meio = ordem.length >> 1; return ordem.length % 2 ? ordem[meio] : Math.round((ordem[meio - 1] + ordem[meio]) / 2); };

export function estadoDoCiclo(registros: readonly RegistroDaEnfermaria[], hoje: string): EstadoDoCiclo {
  const lista = menstruacoes(registros).filter(item => item.inicio <= hoje), ultima = lista.at(-1), ajustes = ajustesDoCiclo(registros);
  if (!ultima) return { menstruacoes: lista, menstruada: false };
  const passados = diasEntre(ultima.inicio, hoje), base = { menstruacoes: lista, diaDoCiclo: passados + 1, menstruada: diasEntre(ultima.fim, hoje) <= 1 };
  // Com dois ciclos completos valem os da pessoa; antes disso, o que ela disse.
  const medidos = contam(lista), tamanho = medidos.length >= 2 ? mediana(medidos) : ajustes?.costume;
  if (!tamanho || ajustes?.semPrevisao || passados > SEM_PREVISAO_DEPOIS_DE) return base;
  const [curto, longo] = medidos.length >= 3 ? [Math.min(...medidos, tamanho - FOLGA_MINIMA), Math.max(...medidos, tamanho + FOLGA_MINIMA)] : [tamanho - FOLGA, tamanho + FOLGA];
  return { ...base, tamanho, previsao: { dia: somarDias(ultima.inicio, tamanho), de: somarDias(ultima.inicio, curto), ate: somarDias(ultima.inicio, longo), por: medidos.length >= 2 ? 'ciclos' : 'costume' } };
}

const curta = (dia: string) => `${dia.slice(8)}/${dia.slice(5, 7)}`;
export function previsaoFalada({ dia, de, ate }: Previsao, hoje: string): string {
  if (hoje > ate) return `Era esperada por volta de ${curta(dia)}`;
  return hoje >= de ? `Pode vir por estes dias, até ${curta(ate)}` : `Próxima por volta de ${curta(dia)}, entre ${curta(de)} e ${curta(ate)}`;
}
/** Para o cartão do Santuário, que pode estar à vista de outros: só a data. */
export function previsaoCurta({ dia, de, ate }: Previsao, hoje: string): string {
  return hoje > ate ? `Era perto de ${curta(dia)}` : hoje >= de ? 'Por estes dias' : `Perto de ${curta(dia)}`;
}
const POR_EXTENSO = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
export const diaEscrito = (dia: string) => POR_EXTENSO.format(new Date(`${dia}T12:00:00Z`));
