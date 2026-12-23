/** O desenho de "O que anda junto": a altura das lanternas, a frase e quanto falta para a comparação aparecer. Puro: as contas são de cruzamentos.ts. */
import type { Momento } from '@/lib/lacos/tipos';
import type { Cruzamento } from '@/lib/mare/padroes';
import { somarDiasNaChave } from '@/lib/oficio/jornada';
import { JANELA_DE_DIAS, MINIMO_DE_DIAS, diferencaDoHumor, diferencaDoSono, type OQueAndaJunto } from './cruzamentos';
import { diasDeLazerEm } from './regras';
import type { MomentoDeLazer } from './tipos';

/** O céu do humor e da energia vai de −3 a +3, como na Maré; o do sono, de 4 a 10 horas. */
export const CEU_DO_HUMOR = [-3, 3] as const, CEU_DO_SONO = [4 * 60, 10 * 60] as const;

/** De 0 (rente ao chão) a 1 (no alto do céu). Fora da faixa, para na borda. */
export const altura = (valor: number, [de, ate]: readonly [number, number]): number => Math.min(1, Math.max(0, (valor - de) / (ate - de)));

/** "+1,5", "0", "−0,3". */
export function comSinal(valor: number): string {
  const redondo = Math.round(valor * 10) / 10, texto = Math.abs(redondo).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  return redondo > 0 ? `+${texto}` : redondo < 0 ? `−${texto}` : '0';
}

const IGUAL = 'sem diferença';
const frase = (nome: string, item: Cruzamento | null) => {
  if (!item) return '';
  const diferenca = diferencaDoHumor(item);
  return diferenca === IGUAL ? `${nome} foi igual` : `${nome} ficou ${diferenca}`;
};
/** "Nos dias com lazer, o humor ficou 2 acima, a energia ficou 1,2 acima e a noite seguinte teve 43 min a mais de sono." Diz o que coincidiu, nunca por quê. */
export function resumoDoCeu({ humor, energia, sono }: Pick<OQueAndaJunto, 'humor' | 'energia' | 'sono'>): string {
  const noite = sono && diferencaDoSono(sono);
  const partes = [frase('o humor', humor), frase('a energia', energia), noite && (noite === IGUAL ? 'a noite seguinte foi igual' : `a noite seguinte teve ${noite} de sono`)].filter(Boolean);
  return partes.length ? `Nos dias com lazer, ${partes.length > 1 ? `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}` : partes[0]}.` : '';
}

export interface ParaComparar { com: number; sem: number }
/** Os dias que já servem para comparar, de cada lado e no máximo três. Humor e sono contam à parte: vale o que está mais perto. */
export function diasParaComparar({ registros, momentosDoLacos, mares, noites }: {
  registros: readonly MomentoDeLazer[]; momentosDoLacos: readonly Momento[]; mares: ReadonlyArray<{ dia: string }>; noites: ReadonlyArray<{ dia: string; tipo: string }>;
}, hoje: string): ParaComparar {
  const primeiro = registros.map(item => item.dia).sort()[0], limite = somarDiasNaChave(hoje, -JANELA_DE_DIAS);
  if (!primeiro) return { com: 0, sem: 0 };
  const de = primeiro > limite ? primeiro : limite, lazer = diasDeLazerEm(registros, momentosDoLacos);
  const contar = (dias: readonly string[]): ParaComparar => {
    const valem = [...new Set(dias)].filter(dia => dia >= de && dia < hoje), com = valem.filter(dia => lazer.has(dia)).length;
    return { com: Math.min(com, MINIMO_DE_DIAS), sem: Math.min(valem.length - com, MINIMO_DE_DIAS) };
  };
  const humor = contar(mares.map(item => item.dia)), sono = contar(noites.filter(item => item.tipo === 'noite').map(item => somarDiasNaChave(item.dia, -1)));
  return sono.com + sono.sem > humor.com + humor.sem ? sono : humor;
}

const quantos = (falta: number, resto: string) => falta ? `${falta} ${falta === 1 ? 'dia' : 'dias'} ${resto}` : '';
/** "Faltam 2 dias com lazer e 1 dia sem." */
export function faltaEmTexto({ com, sem }: ParaComparar): string {
  const partes = [quantos(MINIMO_DE_DIAS - com, 'com lazer'), quantos(MINIMO_DE_DIAS - sem, 'sem')].filter(Boolean);
  if (!partes.length) return '';
  return `${partes.length === 1 && partes[0].startsWith('1 ') ? 'Falta' : 'Faltam'} ${partes.join(' e ')}.`;
}
