/**
 * Os dados de nascimento que o mapa usa. Ficam em `user.astrologia`, para o mapa aparecer em todos os aparelhos
 * (ADR-013). A data é a mesma preferência de `lib/sanctuary/zodiac.ts`; o que está aqui é a cópia dela que
 * viaja com a conta, como no Repouso. O mapa calculado nunca é guardado.
 * Dado sensível: não vai para serviço externo nem para IA.
 */
import { fusoExiste } from './fuso';

export interface Cidade {
  nome: string;
  /** Estado no Brasil, país fora dele; vazio em coordenadas digitadas à mão. */
  regiao: string;
  latitude: number;
  longitude: number;
  fuso: string;
}

export interface AstrologiaSettings {
  nascimento?: string;
  /** HH:MM no relógio do lugar. */
  hora?: string;
  /** A pessoa disse que não sabe: diferente de ainda não ter respondido. */
  semHora?: boolean;
  cidade?: Cidade;
  /** Só para a hora que se repetiu na saída do horário de verão. */
  ocorrencia?: 'segunda';
}

export const ANO_MINIMO = 1900;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export function lerData(bruto: unknown, hoje = new Date()): { ano: number; mes: number; dia: number } | null {
  const partes = typeof bruto === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(bruto) : null;
  if (!partes) return null;
  const [ano, mes, dia] = partes.slice(1).map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  if (data.getUTCMonth() !== mes - 1 || data.getUTCDate() !== dia) return null;
  return ano >= ANO_MINIMO && data.getTime() <= hoje.getTime() ? { ano, mes, dia } : null;
}

export const horaValida = (bruto: unknown): bruto is string => typeof bruto === 'string' && HORA.test(bruto);

export function lerCidade(bruto: unknown): Cidade | null {
  if (!bruto || typeof bruto !== 'object') return null;
  const { nome, regiao, latitude, longitude, fuso } = bruto as Record<string, unknown>;
  if (typeof nome !== 'string' || !nome.trim() || typeof fuso !== 'string' || !fusoExiste(fuso)) return null;
  if (typeof latitude !== 'number' || !(Math.abs(latitude) <= 90) || typeof longitude !== 'number' || !(Math.abs(longitude) <= 180)) return null;
  return { nome: nome.trim(), regiao: typeof regiao === 'string' ? regiao : '', latitude, longitude, fuso };
}

export function lerAstrologia(bruto: unknown): AstrologiaSettings {
  if (!bruto || typeof bruto !== 'object') return {};
  const { nascimento, hora, semHora, cidade, ocorrencia } = bruto as Record<string, unknown>;
  const lida = lerCidade(cidade);
  return {
    ...(lerData(nascimento) ? { nascimento: nascimento as string } : {}),
    ...(horaValida(hora) ? { hora } : {}),
    ...(semHora === true && !horaValida(hora) ? { semHora: true } : {}),
    ...(lida ? { cidade: lida } : {}),
    ...(ocorrencia === 'segunda' ? { ocorrencia } : {}),
  };
}

/** Dá para desenhar o mapa: a data, e ou a hora com a cidade, ou o aviso de que a hora não é conhecida. */
export const mapaPronto = (dados: AstrologiaSettings, nascimento: string | null | undefined): boolean =>
  !!lerData(nascimento) && (dados.semHora === true || (!!dados.hora && !!dados.cidade));
