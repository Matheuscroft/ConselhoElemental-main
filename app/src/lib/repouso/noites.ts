/**
 * Módulo Repouso, o sono (ADR-010, fase 1; Matheus, 10/12/2026): a noite e o cochilo, um registro por linha em `sleepEntries`.
 * "Noite" é o período principal de sono, em qualquer horário, e pertence ao dia em que a pessoa acorda. O cochilo não soma.
 * A meta se adapta à pessoa, mas nunca fica abaixo da recomendação para a idade. Dado de saúde: nada aqui diagnostica.
 */
import type { DadosDoSonho } from './sonhos';

export const AREA_SONO = 'area-sono';
export const SUBAREA_ROTINA_DE_SONO = 'sub-sono-rotina';
/** A base do ciclo comum (+5 de Terra), sem a régua de tempo. */
export const BASE_DO_REPOUSO = 5;
/** Até quantos dias atrás a pessoa pode registrar (e a noite ainda pagar). */
export const DIAS_PARA_TRAS = 7;
export const PASSO_DA_META = 15;
export const NOITES_PARA_APOIO = 14;
export const LIMITES = { nota: 1000, latencia: 600, despertares: 50, noiteMinutos: 18 * 60, cochiloMinutos: 8 * 60 } as const;

export type TipoDeSono = 'noite' | 'cochilo';
/** O que `sleepEntries` guarda: a noite, o cochilo e o sonho (fase 2, `sonhos.ts`). */
export type TipoDeRegistro = TipoDeSono | 'sonho';
export type OrigemDoSono = 'manual' | 'samsung_export';
export const QUALIDADES: ReadonlyArray<string> = ['Muito ruim', 'Ruim', 'Regular', 'Boa', 'Muito boa'];

/** Um registro, como fica guardado (e como vai para a tabela `sleep_entries`). */
export interface RegistroDeSono {
  id: string;
  tipo: TipoDeRegistro;
  /** O dia local em que a pessoa acordou, `YYYY-MM-DD`. */
  dia: string;
  inicio: string;
  fim: string;
  /** Tempo dormido: acordei − dormi − tempo para pegar no sono. */
  minutos: number;
  /** A meta que valia quando a noite foi registrada; mudar a meta depois não reescreve o passado. Nula no cochilo. */
  metaMinutos: number | null;
  origem: OrigemDoSono;
  /** O id no Samsung Health (fase 2); nulo no manual. */
  idExterno: string | null;
  qualidade: number | null;
  latenciaMinutos: number | null;
  despertares: number | null;
  /** Minutos por fase, só com pulseira (fase 2). */
  fases: { profundo: number; leve: number; rem: number; acordado: number } | null;
  nota?: string;
  /** Só no registro de sonho: o texto, as etiquetas e os selos. Os campos de sono ficam vazios. */
  sonho?: DadosDoSonho;
}

export interface EntradaDeSono {
  tipo: TipoDeSono;
  dia: string;
  /** Hora local, `HH:MM`. */
  dormiu: string;
  acordou: string;
  qualidade?: number | null;
  latenciaMinutos?: number | null;
  despertares?: number | null;
  nota?: string;
}

// ---------- dias e horas ----------

export const chaveDoDia = (data: Date): string =>
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
export const dataDaChave = (chave: string): Date => { const [a, m, d] = chave.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export const diasAntes = (data: Date, dias: number): Date => new Date(data.getFullYear(), data.getMonth(), data.getDate() - dias, 12);
export const horaLocal = (iso: string): string => { const d = new Date(iso); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
/** "7h30", "8h", "45 min". */
export const duracao = (minutos: number): string => {
  const h = Math.floor(minutos / 60), m = minutos % 60;
  return h === 0 ? `${m} min` : m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
};

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Os instantes de dormir e acordar: se a hora de dormir não vem antes da de acordar no mesmo dia, foi na véspera. */
export function periodo(dia: string, dormiu: string, acordou: string): { inicio: Date; fim: Date; naVespera: boolean } | null {
  const d = HORA.exec(dormiu), a = HORA.exec(acordou);
  if (!DIA.test(dia) || !d || !a) return null;
  const [ano, mes, numero] = dia.split('-').map(Number);
  const fim = new Date(ano, mes - 1, numero, Number(a[1]), Number(a[2]));
  const naVespera = Number(d[1]) * 60 + Number(d[2]) >= Number(a[1]) * 60 + Number(a[2]);
  const inicio = new Date(ano, mes - 1, numero - (naVespera ? 1 : 0), Number(d[1]), Number(d[2]));
  return { inicio, fim, naVespera };
}

const inteiroOpcional = (valor: number | null | undefined, minimo: number, maximo: number, erro: string): number | null => {
  if (valor === null || valor === undefined) return null;
  if (!Number.isInteger(valor) || valor < minimo || valor > maximo) throw new Error(erro);
  return valor;
};

export function validarSono(entrada: EntradaDeSono, id: string, metaMinutos: number | null, agora: Date = new Date()): RegistroDeSono {
  if (entrada.tipo !== 'noite' && entrada.tipo !== 'cochilo') throw new Error('Escolha noite ou cochilo.');
  const quando = periodo(entrada.dia, entrada.dormiu, entrada.acordou);
  if (!quando) throw new Error('Informe a hora em que dormiu e a hora em que acordou.');
  if (quando.fim.getTime() > agora.getTime() + 60_000) throw new Error('A hora de acordar ainda não chegou.');
  const total = Math.round((quando.fim.getTime() - quando.inicio.getTime()) / 60_000);
  const limite = entrada.tipo === 'noite' ? LIMITES.noiteMinutos : LIMITES.cochiloMinutos;
  if (total > limite) throw new Error(`Isso dá ${duracao(total)}. Confira as horas: ${entrada.tipo === 'noite' ? 'a noite' : 'o cochilo'} vai até ${duracao(limite)}.`);
  const latencia = inteiroOpcional(entrada.latenciaMinutos, 0, LIMITES.latencia, 'O tempo para pegar no sono vai de 0 a 600 minutos.');
  if ((latencia ?? 0) >= total) throw new Error('O tempo para pegar no sono não pode ser maior que o tempo na cama.');
  const nota = (entrada.nota ?? '').trim();
  if (nota.length > LIMITES.nota) throw new Error(`A nota vai até ${LIMITES.nota} caracteres.`);
  return {
    id, tipo: entrada.tipo, dia: entrada.dia, inicio: quando.inicio.toISOString(), fim: quando.fim.toISOString(),
    minutos: total - (latencia ?? 0), metaMinutos: entrada.tipo === 'noite' ? metaMinutos : null, origem: 'manual', idExterno: null,
    qualidade: inteiroOpcional(entrada.qualidade, 1, 5, 'A qualidade vai de 1 a 5.'),
    latenciaMinutos: latencia,
    despertares: inteiroOpcional(entrada.despertares, 0, LIMITES.despertares, 'Confira quantas vezes acordou.'),
    fases: null,
    ...(nota ? { nota } : {}),
  };
}

// ---------- meta ----------

export interface FaixaDaMeta { minimo: number; maximo: number; padrao: number; rotulo: string }
const faixa = (minimo: number, maximo: number, padrao: number, rotulo: string): FaixaDaMeta => ({ minimo: minimo * 60, maximo: maximo * 60, padrao: padrao * 60, rotulo });
/** Tabela confirmada por Matheus em 10/12/2026 (ADR-010, seção Meta). */
export function faixaDaMeta(idade: number | null): FaixaDaMeta {
  if (idade === null) return faixa(7, 9, 7.5, 'sem data de nascimento');
  if (idade <= 12) return faixa(9, 12, 10, 'até 12 anos');
  if (idade <= 17) return faixa(8, 10, 9, '13 a 17 anos');
  if (idade <= 64) return faixa(7, 9, 7.5, '18 a 64 anos');
  return faixa(7, 8, 7.5, '65 anos ou mais');
}

/** A idade completa no dia; nula sem uma data de nascimento que faça sentido. */
export function idadeEm(nascimento: string | null | undefined, dia: string): number | null {
  if (!nascimento || !DIA.test(nascimento) || !DIA.test(dia) || nascimento > dia) return null;
  const anos = Number(dia.slice(0, 4)) - Number(nascimento.slice(0, 4)) - (dia.slice(5) < nascimento.slice(5) ? 1 : 0);
  return anos <= 130 ? anos : null;
}

/** Fica em `user.repouso`: a meta escolhida e a data de nascimento, para o mínimo por idade valer em todos os aparelhos. */
export interface RepousoSettings { metaMinutos?: number; nascimento?: string }
export function lerRepouso(bruto: unknown): RepousoSettings {
  if (!bruto || typeof bruto !== 'object') return {};
  const { metaMinutos, nascimento } = bruto as Record<string, unknown>;
  return {
    ...(typeof metaMinutos === 'number' && Number.isFinite(metaMinutos) ? { metaMinutos } : {}),
    ...(typeof nascimento === 'string' && DIA.test(nascimento) ? { nascimento } : {}),
  };
}

/** A meta que vale num dia: a escolhida, sempre presa à faixa da idade naquele dia. */
export function metaEm(settings: RepousoSettings, nascimento: string | null | undefined, dia: string): number {
  const { minimo, maximo, padrao } = faixaDaMeta(idadeEm(nascimento ?? settings.nascimento, dia));
  return Math.max(minimo, Math.min(maximo, settings.metaMinutos ?? padrao));
}

// ---------- leitura dos registros ----------

export const noiteDoDia = (lista: readonly RegistroDeSono[], dia: string): RegistroDeSono | undefined =>
  lista.find(item => item.tipo === 'noite' && item.dia === dia);
export const cochilosDoDia = (lista: readonly RegistroDeSono[], dia: string): RegistroDeSono[] =>
  lista.filter(item => item.tipo === 'cochilo' && item.dia === dia).sort((a, b) => a.inicio.localeCompare(b.inicio));
export const bateuAMeta = (noite: RegistroDeSono | undefined): boolean =>
  !!noite && noite.metaMinutos !== null && noite.minutos >= noite.metaMinutos;

export interface DiaDeSono { dia: string; noite: RegistroDeSono | undefined }
/** Os `n` dias que terminam em `fim` (inclusive), do mais antigo para o mais novo. */
export const ultimosDias = (lista: readonly RegistroDeSono[], fim: Date, n: number): DiaDeSono[] =>
  Array.from({ length: n }, (_, indice) => { const dia = chaveDoDia(diasAntes(fim, n - 1 - indice)); return { dia, noite: noiteDoDia(lista, dia) }; });

export interface NoiteCurta { dia: string; minutos: number; metaMinutos: number; faltou: number }
/** As noites abaixo da meta nos últimos `n` dias (dia sem registro não conta), da mais recente para a mais antiga, e quanto faltou ao todo. */
export function abaixoDaMeta(lista: readonly RegistroDeSono[], fim: Date, n: number): { noites: NoiteCurta[]; faltou: number; registradas: number } {
  const dias = ultimosDias(lista, fim, n).filter(item => item.noite);
  const noites = dias.flatMap(({ dia, noite }) => noite && noite.metaMinutos !== null && noite.minutos < noite.metaMinutos
    ? [{ dia, minutos: noite.minutos, metaMinutos: noite.metaMinutos, faltou: noite.metaMinutos - noite.minutos }] : []).reverse();
  return { noites, faltou: noites.reduce((soma, item) => soma + item.faltou, 0), registradas: dias.length };
}

/** Muitas noites ruins seguidas (abaixo da meta ou "muito ruim"); dia sem registro não quebra a contagem, mas o período precisa ser recente. */
export function sugerirProfissional(lista: readonly RegistroDeSono[], hoje: string): boolean {
  const noites = lista.filter(item => item.tipo === 'noite' && item.dia <= hoje).sort((a, b) => b.dia.localeCompare(a.dia));
  if (!noites.length || noites[0].dia < chaveDoDia(diasAntes(dataDaChave(hoje), NOITES_PARA_APOIO))) return false;
  const primeiraBoa = noites.findIndex(item => bateuAMeta(item) && item.qualidade !== 1);
  return (primeiraBoa === -1 ? noites.length : primeiraBoa) >= NOITES_PARA_APOIO;
}
