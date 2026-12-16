/** Datas do Cofre: vencimentos, períodos e as ocorrências de um item. Puro. */
import type { ItemDoCofre, Repeticao, Versao } from './tipos';

const pad = (valor: number) => String(valor).padStart(2, '0');
export const chaveDe = (data: Date) => `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())}`;
export const dataDe = (chave: string) => { const [a, m, d] = chave.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export const CHAVE = /^\d{4}-\d{2}-\d{2}$/;
export const somarDias = (chave: string, dias: number) => { const data = dataDe(chave); data.setDate(data.getDate() + dias); return chaveDe(data); };
export const diasEntre = (de: string, ate: string) => Math.round((dataDe(ate).getTime() - dataDe(de).getTime()) / 86_400_000);
const ultimoDia = (ano: number, mes: number) => new Date(ano, mes, 0).getDate();
export const fimDoMes = (chave: string) => { const [a, m] = chave.split('-').map(Number); return `${a}-${pad(m)}-${pad(ultimoDia(a, m))}`; };
export const inicioDoMes = (chave: string) => `${chave.slice(0, 7)}-01`;
export const segundaDe = (chave: string) => somarDias(chave, -((dataDe(chave).getDay() + 6) % 7));
export const mesSeguinte = (mes: string, passos = 1) => { const [a, m] = mes.split('-').map(Number); const data = new Date(a, m - 1 + passos, 1, 12); return `${data.getFullYear()}-${pad(data.getMonth() + 1)}`; };

const MESES: Record<Exclude<Repeticao, 'semanal'>, number> = { mensal: 1, trimestral: 3, semestral: 6, anual: 12 };

/** A n-ésima data (0 é a primeira). Dia 29, 30 ou 31 em mês mais curto vira o último dia, sem perder o dia original. */
export function dataNumero(primeira: string, repeticao: Repeticao, n: number): string {
  if (repeticao === 'semanal') return somarDias(primeira, 7 * n);
  const [a, m, d] = primeira.split('-').map(Number);
  const alvo = new Date(a, m - 1 + MESES[repeticao] * n, 1, 12);
  const ano = alvo.getFullYear(), mes = alvo.getMonth() + 1;
  return `${ano}-${pad(mes)}-${pad(Math.min(d, ultimoDia(ano, mes)))}`;
}

/** A chave do período de um vencimento: o mês, o ano (anual) ou o próprio dia (semanal). */
export const periodoDe = (repeticao: Repeticao, dia: string) => repeticao === 'semanal' ? dia : repeticao === 'anual' ? dia.slice(0, 4) : dia.slice(0, 7);

/** Dois períodos são o mesmo: na semanal vale a semana (mudar o dia do vencimento não abre um pagamento novo nela). */
export const mesmoPeriodo = (a: string, b: string) => a.length === 10 && b.length === 10 ? segundaDe(a) === segundaDe(b) : a === b;

export interface Ocorrencia { vencimento: string; periodo: string; valor: number; cobradaEm?: string }

/** As versões do item, a atual por último, cada uma com o intervalo em que vale. */
function trechos(item: ItemDoCofre): (Versao & { de: string })[] {
  const atual: Versao = { ate: '9999-12-31', valor: item.valor, primeira: item.primeira, repeticao: item.repeticao, ativa: !item.estado, cobradaEm: item.cobradaEm };
  let de = '0000-01-01';
  return [...(item.historico ?? []), atual].map(versao => { const trecho = { ...versao, de }; de = versao.ate; return trecho; });
}

/** As ocorrências de um item entre dois dias, inclusive. Um período aparece uma vez só, mesmo que a agenda mude no meio. */
export function ocorrencias(item: ItemDoCofre, de: string, ate: string): Ocorrencia[] {
  const vistos = new Set<string>(), saida: Ocorrencia[] = [];
  for (const versao of trechos(item)) {
    if (versao.de > ate) break;
    for (let n = 0; n < 2000; n++) {
      const dia = dataNumero(versao.primeira, versao.repeticao, n);
      if (dia > ate || dia >= versao.ate) break;
      if (dia < versao.de) continue;
      const periodo = periodoDe(versao.repeticao, dia);
      if (vistos.has(periodo)) continue;
      vistos.add(periodo);
      if (!versao.ativa || (item.testeAte && dia < item.testeAte) || dia < de) continue;
      saida.push({ vencimento: dia, periodo, valor: versao.valor, ...(versao.cobradaEm ? { cobradaEm: versao.cobradaEm } : {}) });
    }
  }
  return saida.sort((a, b) => a.vencimento.localeCompare(b.vencimento));
}

/** A próxima data do item a partir de um dia (para mostrar e para preencher o formulário). */
export const proximaData = (item: ItemDoCofre, aPartirDe: string): string | null =>
  ocorrencias({ ...item, estado: undefined, testeAte: undefined }, aPartirDe, somarDias(aPartirDe, 800))[0]?.vencimento ?? null;
