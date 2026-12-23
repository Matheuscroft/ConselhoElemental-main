/**
 * O guarda-roupa do Espelho (ADR-024, fase 4): peças, o diário do que vesti, looks e a lista de desejos. Só registro: nada paga.
 * Costureira, lavanderia e sapateiro são encargos comuns, criados pela ação do módulo. Puro.
 */
import type { ItemDoEspelho, Peca, Uso } from './tipos';

export const CATEGORIAS_DE_PECA = [
  { id: 'camiseta', nome: 'Camiseta' }, { id: 'camisa', nome: 'Camisa ou blusa' }, { id: 'agasalho', nome: 'Casaco ou agasalho' },
  { id: 'calca', nome: 'Calça' }, { id: 'short', nome: 'Short ou bermuda' }, { id: 'vestido', nome: 'Vestido ou saia' },
  { id: 'calcado', nome: 'Calçado' }, { id: 'acessorio', nome: 'Acessório' }, { id: 'outro', nome: 'Outro' },
] as const;
export const ESTACOES_DA_PECA = [{ id: 'verao', nome: 'Calor' }, { id: 'meia', nome: 'Meia-estação' }, { id: 'inverno', nome: 'Frio' }] as const;
export const OCASIOES = [{ id: 'dia', nome: 'Dia a dia' }, { id: 'trabalho', nome: 'Trabalho' }, { id: 'festa', nome: 'Festa' }, { id: 'treino', nome: 'Treino' }] as const;
export const CUIDADOS_DA_PECA = [{ id: 'costureira', nome: 'Costureira' }, { id: 'lavanderia', nome: 'Lavanderia' }, { id: 'sapateiro', nome: 'Sapateiro' }] as const;
export type CuidadoDaPeca = (typeof CUIDADOS_DA_PECA)[number]['id'];
/** Por que a peça saiu do guarda-roupa; o histórico fica. */
export const SAIDAS = [{ id: 'doada', nome: 'Doei' }, { id: 'vendida', nome: 'Vendi' }, { id: 'guardada', nome: 'Guardei longe' }] as const;
export type SaidaDaPeca = (typeof SAIDAS)[number]['id'];
/** "Parada há meio ano". */
export const PARADA_DIAS = 182;

export const nomeNaLista = (lista: ReadonlyArray<{ id: string; nome: string }>, id: string | undefined) => lista.find(item => item.id === id)?.nome;

const utc = (chave: string) => { const [a, m, d] = chave.split('-').map(Number); return Date.UTC(a, m - 1, d); };
export const diasSemUsar = (de: string, hoje: string) => Math.round((utc(hoje) - utc(de)) / 86_400_000);

/** A última vez que cada peça foi usada, pelo diário. */
export function ultimoUsoPorPeca(itens: readonly ItemDoEspelho[]): Map<string, string> {
  const ultimos = new Map<string, string>();
  for (const item of itens) {
    if (item.kind !== 'uso') continue;
    for (const id of item.pecaIds) if ((ultimos.get(id) ?? '') < item.dia) ultimos.set(id, item.dia);
  }
  return ultimos;
}

export interface PecaParada { peca: Peca; dias: number; /** Nunca marcada como usada. */ nunca: boolean }
/** Sem uso há 6 meses. A nunca usada conta desde o cadastro: quem acabou de cadastrar o armário não é cobrado. */
export function pecasParadas(itens: readonly ItemDoEspelho[], hoje: string): PecaParada[] {
  const ultimos = ultimoUsoPorPeca(itens);
  return itens.flatMap(item => {
    if (item.kind !== 'peca' || item.saida) return [];
    const ultimo = ultimos.get(item.id), dias = diasSemUsar(ultimo ?? item.cadastro, hoje);
    return dias >= PARADA_DIAS ? [{ peca: item as Peca, dias, nunca: !ultimo }] : [];
  }).sort((a, b) => b.dias - a.dias);
}

/** O diário, do dia mais novo ao mais antigo. */
export const diarioDe = (itens: readonly ItemDoEspelho[]): Uso[] => itens.filter((item): item is Uso => item.kind === 'uso').sort((a, b) => b.dia.localeCompare(a.dia));
export const idDoUso = (dia: string) => `uso-${dia}`;
