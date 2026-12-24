/**
 * A reforma (ADR-026, fase 5): etapas, orçamentos comparados por serviço e o dinheiro, previsto, combinado e gasto. Só registro:
 * nada paga ponto. Valores em centavos. Puro.
 */
import type { EtapaDaReforma, ItemDaMorada, Orcamento, Reforma, RegistroDaMorada, RegistroDeGasto } from './tipos';

export interface EntradaDeReforma { nome: string; comodo?: string; previsto?: number; prazo?: string; nota?: string }
export interface EntradaDeOrcamento { servico: string; quem: string; contato?: string; valor: number; nota?: string }

const VALOR_MAX = 9_999_999_999;
const escrito = (valor: string | undefined, limite: number) => valor?.trim().replace(/\s+/g, ' ').slice(0, limite) || undefined;
const semVazios = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined)) as T;
const valorCerto = (valor: number) => Number.isInteger(valor) && valor > 0 && valor <= VALOR_MAX;
const chave = (nome: string) => nome.trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

export function conferirReforma(entrada: EntradaDeReforma) {
  const nome = escrito(entrada.nome, 80);
  if (!nome) throw new Error('Diga o que vai reformar.');
  if (entrada.previsto !== undefined && !valorCerto(entrada.previsto)) throw new Error('Informe um valor previsto válido, ou deixe em branco.');
  if (entrada.prazo && !/^\d{4}-\d{2}-\d{2}$/.test(entrada.prazo)) throw new Error('Escolha um dia válido.');
  return semVazios({ nome, comodo: escrito(entrada.comodo, 60), previsto: entrada.previsto, prazo: entrada.prazo || undefined, nota: escrito(entrada.nota, 1000) });
}
export function conferirOrcamento(entrada: EntradaDeOrcamento) {
  const servico = escrito(entrada.servico, 60), quem = escrito(entrada.quem, 80);
  if (!servico) throw new Error('Diga para qual serviço é o orçamento.');
  if (!quem) throw new Error('Diga de quem é o orçamento.');
  if (!valorCerto(entrada.valor)) throw new Error('Informe o valor do orçamento.');
  return semVazios({ servico, quem, contato: escrito(entrada.contato, 120), valor: entrada.valor, nota: escrito(entrada.nota, 500) });
}
export const mesmoServico = (a: Pick<Orcamento, 'servico'>, b: Pick<Orcamento, 'servico'>) => chave(a.servico) === chave(b.servico);

/** As em curso primeiro, a de prazo mais perto na frente; depois as terminadas, da mais nova para a mais antiga. */
export function reformasDe(itens: readonly ItemDaMorada[]): { emCurso: Reforma[]; terminadas: Reforma[] } {
  const todas = itens.filter((item): item is Reforma => item.kind === 'reforma'), desempate = (a: Reforma, b: Reforma) => a.nome.localeCompare(b.nome, 'pt-BR') || a.id.localeCompare(b.id);
  return {
    emCurso: todas.filter(item => !item.terminou).sort((a, b) => (a.prazo ?? '9999').localeCompare(b.prazo ?? '9999') || desempate(a, b)),
    terminadas: todas.filter(item => item.terminou).sort((a, b) => b.terminou!.localeCompare(a.terminou!) || desempate(a, b)),
  };
}
/** Dois aparelhos podem dar a mesma ordem a etapas diferentes: o id desempata igual nos dois. */
export const etapasDa = (itens: readonly ItemDaMorada[], reformaId: string) =>
  itens.filter((item): item is EtapaDaReforma => item.kind === 'etapa' && item.paiId === reformaId).sort((a, b) => a.ordem - b.ordem || a.id.localeCompare(b.id));

export interface ServicoOrcado { servico: string; orcamentos: Orcamento[]; escolhido?: Orcamento }
/** Os orçamentos juntos por serviço, do mais barato ao mais caro. */
export function servicosOrcados(itens: readonly ItemDaMorada[], reformaId: string): ServicoOrcado[] {
  const grupos = new Map<string, Orcamento[]>();
  for (const item of itens) if (item.kind === 'orcamento' && item.paiId === reformaId) grupos.set(chave(item.servico), [...(grupos.get(chave(item.servico)) ?? []), item]);
  return [...grupos.values()].map(grupo => {
    const orcamentos = grupo.sort((a, b) => a.valor - b.valor || a.id.localeCompare(b.id));
    // Escolhas diferentes em dois aparelhos: vale uma só, a mesma nos dois.
    return { servico: orcamentos[0].servico, orcamentos, escolhido: orcamentos.find(item => item.escolhido) };
  }).sort((a, b) => a.servico.localeCompare(b.servico, 'pt-BR'));
}
export const gastosDaReforma = (registros: readonly RegistroDaMorada[], reformaId: string) =>
  registros.filter((item): item is RegistroDeGasto => item.kind === 'gasto' && item.paiId === reformaId).sort((a, b) => b.dia.localeCompare(a.dia) || a.id.localeCompare(b.id));

export interface ContasDaReforma { previsto?: number; /** Soma dos orçamentos escolhidos. */ combinado: number; gasto: number; /** Do previsto menos o gasto; negativo é o que passou. */ sobra?: number }
export function contasDaReforma(reforma: Reforma, itens: readonly ItemDaMorada[], registros: readonly RegistroDaMorada[]): ContasDaReforma {
  const combinado = servicosOrcados(itens, reforma.id).reduce((soma, { escolhido }) => soma + (escolhido?.valor ?? 0), 0);
  const gasto = gastosDaReforma(registros, reforma.id).reduce((soma, item) => soma + item.valor, 0);
  return { ...(reforma.previsto ? { previsto: reforma.previsto, sobra: reforma.previsto - gasto } : {}), combinado, gasto };
}
export function andamentoDaReforma(reforma: Reforma, itens: readonly ItemDaMorada[]) {
  const etapas = etapasDa(itens, reforma.id), feitas = etapas.filter(etapa => etapa.feita).length, proxima = etapas.find(etapa => !etapa.feita);
  return { total: etapas.length, feitas, proxima, texto: reforma.terminou ? 'Terminada' : !etapas.length ? 'Sem etapas ainda' : feitas === etapas.length ? 'Todas as etapas prontas' : `${feitas} de ${etapas.length} ${etapas.length === 1 ? 'etapa pronta' : 'etapas prontas'}` };
}
