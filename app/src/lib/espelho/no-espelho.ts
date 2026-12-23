/** O que o espelho mostra de um cuidado: quanto do prazo já passou, o que o dedo escreve na névoa e a frase curta da lista. Puro. */
import type { RelogioDaUltimaVez } from '../temporal/ultima-vez';

export interface NoEspelho {
  /** De 0 (acabou de fazer, vidro limpo) a 1 (chegou o dia, vidro embaçado). */ fracao: number;
  /** Os dias que faltam; `*` no dia, `+3` quando passou. Vazio com o vidro limpo. */ escrito: string;
  /** "Faltam 6 dias", "É hoje": a frase da lista. */ curto: string;
  feitoHoje: boolean;
}

const dias = (quantos: number) => quantos === 1 ? '1 dia' : `${quantos} dias`;

export function noEspelho(relogio: Pick<RelogioDaUltimaVez, 'ultimo' | 'haDias' | 'emDias'>, cadaDias: number): NoEspelho {
  const { ultimo, haDias, emDias } = relogio;
  if (ultimo && haDias === 0) return { fracao: 0, escrito: '', curto: 'Feito hoje', feitoHoje: true };
  // Nunca feito: convida, sem contar atraso.
  if (!ultimo || emDias === null) return { fracao: 1, escrito: '*', curto: 'Quando puder', feitoHoje: false };
  if (emDias > 0) return { fracao: Math.min(1, Math.max(0, 1 - emDias / Math.max(1, cadaDias))), escrito: String(emDias), curto: emDias === 1 ? 'Falta 1 dia' : `Faltam ${emDias} dias`, feitoHoje: false };
  if (emDias === 0) return { fracao: 1, escrito: '*', curto: 'É hoje', feitoHoje: false };
  return { fracao: 1, escrito: `+${Math.min(99, -emDias)}`, curto: `Passou ${dias(-emDias)}`, feitoHoje: false };
}

/** As datas numa linha: cada uma de 0 a 1 entre a primeira e a próxima (ou hoje, o que vier depois). */
export function linhaDoTempo(feitos: readonly string[], hoje: string, proximo: string | null): { feitos: { dia: string; em: number }[]; hoje: number; proximo: number | null } {
  const ms = (dia: string) => Date.parse(`${dia}T00:00:00Z`), datas = [...new Set(feitos)].filter(dia => dia <= hoje).sort().slice(-8);
  const de = ms(datas[0] ?? hoje), ate = Math.max(ms(hoje), proximo ? ms(proximo) : 0), vao = Math.max(1, ate - de), em = (dia: string) => (ms(dia) - de) / vao;
  return { feitos: datas.map(dia => ({ dia, em: em(dia) })), hoje: em(hoje), proximo: proximo && proximo > hoje ? em(proximo) : null };
}
