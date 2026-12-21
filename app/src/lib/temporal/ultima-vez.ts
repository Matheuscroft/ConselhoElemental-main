/**
 * O relógio "da última vez": "último há 84 dias · próximo por volta do dia 26". Uma peça só, usada pela Morada (ADR-026) e,
 * quando for construído, pelo Espelho (ADR-024): os dois contam N dias da última conclusão (`recurrenceConfig.fromLast`,
 * ADR-009 §8). Convite, nunca cobrança: passar do ponto não tira nada, só muda a frase. Puro; os dias são `AAAA-MM-DD`.
 */
const CHAVE = /^\d{4}-\d{2}-\d{2}$/;
const MS_DIA = 86_400_000;
const emUtc = (dia: string) => Date.UTC(Number(dia.slice(0, 4)), Number(dia.slice(5, 7)) - 1, Number(dia.slice(8, 10)));
const paraDia = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Dias entre duas datas (`ate` − `de`), contando dias de calendário. */
export const diasEntre = (de: string, ate: string): number => Math.round((emUtc(ate) - emUtc(de)) / MS_DIA);
export const somarDias = (dia: string, dias: number): string => paraDia(emUtc(dia) + dias * MS_DIA);

export type EstadoDoRelogio = 'nunca' | 'em-dia' | 'hoje' | 'atrasado';

export interface RelogioDaUltimaVez {
  estado: EstadoDoRelogio;
  /** A última vez que foi feito (até hoje), se houve. */
  ultimo: string | null;
  haDias: number | null;
  /** O dia em que vence: o último + N (a referência, se nunca foi feito). */
  proximo: string | null;
  /** Dias até vencer (negativo: passou). */
  emDias: number | null;
  /** Quantos dias passou do ponto; 0 quando não passou. */
  atraso: number;
  /** A média real entre as vezes feitas, com três registros ou mais. Só oferece; nunca ajusta sozinha. */
  mediaReal: number | null;
  /** A frase do relógio, sem cobrança. */
  texto: string;
}

/** A média, em dias, entre registros seguidos; `null` com menos de três registros em dias diferentes. */
export function mediaRealDeDias(feitos: readonly string[]): number | null {
  const dias = [...new Set(feitos.filter(dia => CHAVE.test(dia)))].sort();
  if (dias.length < 3) return null;
  return Math.round(diasEntre(dias[0], dias[dias.length - 1]) / (dias.length - 1));
}

const unidade = (dias: number) => dias === 1 ? '1 dia' : `${dias} dias`;
/** "dia 26" no mês de hoje; "26/01" em outro mês. */
export function diaPorExtenso(dia: string, hoje: string): string {
  return dia.slice(0, 7) === hoje.slice(0, 7) ? `dia ${Number(dia.slice(8, 10))}` : `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
}

/**
 * `feitos` são os dias em que foi feito; os depois de `hoje` não contam. `referencia` é o dia em que vence a primeira vez, quando
 * nunca foi feito (a data de cadastro, em geral): sem ela, o estado é "nunca" e a frase só convida.
 */
export function relogioDaUltimaVez(feitos: readonly string[], cadaDias: number, hoje: string, referencia?: string | null): RelogioDaUltimaVez {
  const passados = feitos.filter(dia => CHAVE.test(dia) && dia <= hoje).sort();
  const ultimo = passados.at(-1) ?? null;
  const mediaReal = mediaRealDeDias(passados);
  const intervalo = Number.isInteger(cadaDias) && cadaDias > 0 ? cadaDias : null;
  if (!ultimo) {
    const proximo = referencia && CHAVE.test(referencia) ? referencia : null;
    if (!proximo || !intervalo) return { estado: 'nunca', ultimo: null, haDias: null, proximo, emDias: null, atraso: 0, mediaReal, texto: 'Ainda sem registro' };
    const emDias = diasEntre(hoje, proximo);
    return {
      estado: emDias > 0 ? 'em-dia' : emDias === 0 ? 'hoje' : 'atrasado', ultimo: null, haDias: null, proximo, emDias, atraso: Math.max(0, -emDias), mediaReal,
      texto: emDias > 0 ? `Ainda sem registro · primeira vez por volta do ${diaPorExtenso(proximo, hoje)}` : 'Ainda sem registro · primeira vez quando puder',
    };
  }
  const haDias = diasEntre(ultimo, hoje);
  const quando = haDias === 0 ? 'hoje' : haDias === 1 ? 'ontem' : `há ${haDias} dias`;
  if (!intervalo) return { estado: 'em-dia', ultimo, haDias, proximo: null, emDias: null, atraso: 0, mediaReal, texto: `Último ${quando}` };
  const proximo = somarDias(ultimo, intervalo), emDias = diasEntre(hoje, proximo);
  const estado: EstadoDoRelogio = emDias > 0 ? 'em-dia' : emDias === 0 ? 'hoje' : 'atrasado';
  const fim = estado === 'em-dia' ? `próximo por volta do ${diaPorExtenso(proximo, hoje)}` : estado === 'hoje' ? 'próximo é hoje' : `próximo era por volta do ${diaPorExtenso(proximo, hoje)}`;
  return { estado, ultimo, haDias, proximo, emDias, atraso: Math.max(0, -emDias), mediaReal, texto: `Último ${quando} · ${fim}` };
}

/** "em 6 dias", "hoje", "faz 3 dias": a distância até o próximo, para um cartão pequeno. */
export function distanciaCurta(emDias: number | null): string {
  if (emDias === null) return '';
  return emDias > 0 ? `em ${unidade(emDias)}` : emDias === 0 ? 'hoje' : `faz ${unidade(-emDias)}`;
}
