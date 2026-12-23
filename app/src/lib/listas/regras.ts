/** Regras puras das Listas (ADR-028): ler o que foi digitado, agrupar por corredor, "os de sempre", o dia da compra e os desejos. */
import { diaDoEncargo } from '@/lib/temporal/dia-do-encargo';
import type { Task } from '@/types';
import { chaveDoNome, corredorSugerido } from './corredores';
import {
  CORREDORES, LIMITES, QUERERES, ehCorredor, itensDaLista,
  type CorredorId, type DeSempre, type Desejo, type ItemDeLista, type Lista, type RegistroDasListas,
} from './tipos';

// ── o que foi digitado ──────────────────────────────────────────────────────────────────────────
export interface ItemLido { nome: string; quantidade?: number; unidade?: string }
const UNIDADES = 'kg|quilos?|g|gramas?|l|litros?|ml|un|unidades?|cx|caixas?|pct|pacotes?|dúzias?|duzias?|garrafas?|latas?|potes?|sacos?|bandejas?|maços?|macos?|rolos?|fardos?|barras?|vidros?|sachês?';
const COM_UNIDADE = new RegExp(`^(\\d{1,4}(?:[.,]\\d{1,3})?)\\s*(${UNIDADES})\\s+(?:de\\s+|do\\s+|da\\s+)?(\\S.*)$`, 'iu');
const SO_NUMERO = /^(\d{1,4}(?:[.,]\d{1,3})?)\s*x?\s+(\S.*)$/iu;

/** "leite", "2 leite" ou "1 kg de tomate". O que não casa fica inteiro no nome. */
export function lerItem(texto: string): ItemLido | null {
  const limpo = texto.replace(/^\s*(?:[-*•]|\[[ x]?\])\s*/iu, '').replace(/\s+/g, ' ').trim();
  if (!limpo) return null;
  const comUnidade = COM_UNIDADE.exec(limpo), numero = comUnidade ?? SO_NUMERO.exec(limpo);
  if (!numero) return { nome: limpo.slice(0, LIMITES.nome) };
  const quantidade = Number(numero[1].replace(',', '.'));
  if (!(quantidade > 0)) return { nome: limpo.slice(0, LIMITES.nome) };
  return comUnidade
    ? { nome: comUnidade[3].slice(0, LIMITES.nome), quantidade, unidade: comUnidade[2].toLowerCase() }
    : { nome: numero[2].slice(0, LIMITES.nome), quantidade };
}
/** Uma linha por item, para colar uma lista pronta. */
export const lerItens = (texto: string): ItemLido[] => texto.split(/\r?\n/).flatMap(linha => lerItem(linha) ?? []).slice(0, LIMITES.colar);

export const quantidadeEscrita = (item: Pick<ItemDeLista, 'quantidade' | 'unidade'>) =>
  item.quantidade ? [item.quantidade.toLocaleString('pt-BR', { maximumFractionDigits: 3, useGrouping: false }), item.unidade].filter(Boolean).join(' ') : '';
/** "Trouxe 1 de 2" só faz sentido em quantidade inteira a partir de 2. */
export const podeTrazerParte = (item: Pick<ItemDeLista, 'quantidade'>) => Number.isInteger(item.quantidade) && item.quantidade! >= 2 && item.quantidade! <= 99;

// ── corredores ──────────────────────────────────────────────────────────────────────────────────
export const idDeSempre = (listaId: string, nome: string) => `sempre:${listaId}:${chaveDoNome(nome).slice(0, LIMITES.nome)}`;
export const deSempreDe = (registros: readonly RegistroDasListas[], listaId: string) => registros.filter((item): item is DeSempre => item.kind === 'sempre' && item.paiId === listaId);

/** O corredor que a pessoa escolheu da última vez ou, sem ele, o sugerido. */
export function corredorDe(registros: readonly RegistroDasListas[], listaId: string, nome: string): CorredorId {
  const id = idDeSempre(listaId, nome);
  return registros.find((item): item is DeSempre => item.kind === 'sempre' && item.id === id)?.corredor ?? corredorSugerido(nome);
}
/** A ordem da pessoa, sem repetir e sem perder nenhum corredor. */
export function ordemDosCorredores(lista: Pick<Lista, 'corredores'>): CorredorId[] {
  const dela = [...new Set((lista.corredores ?? []).filter(ehCorredor))];
  return [...dela, ...CORREDORES.map(corredor => corredor.id).filter(id => !dela.includes(id))];
}
export interface GrupoDaLista { corredor: CorredorId | null; nome: string; itens: ItemDeLista[] }
/** O que falta pegar, por corredor na ordem da pessoa; sem corredores, um grupo só. */
export function gruposDaLista(lista: Lista, itens: readonly ItemDeLista[]): GrupoDaLista[] {
  const faltam = itens.filter(item => !item.marcado);
  if (!lista.porCorredor) return faltam.length ? [{ corredor: null, nome: '', itens: faltam }] : [];
  return ordemDosCorredores(lista).flatMap(corredor => {
    const deles = faltam.filter(item => (item.corredor ?? 'outros') === corredor);
    return deles.length ? [{ corredor, nome: CORREDORES.find(outro => outro.id === corredor)!.nome, itens: deles }] : [];
  });
}

// ── os de sempre ────────────────────────────────────────────────────────────────────────────────
export const MAX_DE_SEMPRE = 30;
/** Os mais comprados que não estão na lista agora. O que só guarda um corredor escolhido (nenhuma compra) fica de fora. */
export function osDeSempre(registros: readonly RegistroDasListas[], listaId: string, itens: readonly ItemDeLista[] = itensDaLista(registros, listaId)): DeSempre[] {
  const naLista = new Set(itens.map(item => chaveDoNome(item.nome)));
  return deSempreDe(registros, listaId).filter(item => item.vezes > 0 && !naLista.has(chaveDoNome(item.nome)))
    .sort((a, b) => b.vezes - a.vezes || (b.ultima ?? '').localeCompare(a.ultima ?? '') || a.nome.localeCompare(b.nome, 'pt-BR')).slice(0, MAX_DE_SEMPRE);
}

// ── o dia da compra ─────────────────────────────────────────────────────────────────────────────
export interface DiaDaCompra { tarefaId: string; dia: string | null; feito: boolean }
/** O encargo da lista, se ainda existe. O dia e o "feito" são sempre os do encargo: mudar lá muda aqui. */
export function diaDaCompra(lista: Pick<Lista, 'tarefaId'> | undefined, tasks: readonly Task[]): DiaDaCompra | null {
  const tarefa = lista?.tarefaId ? tasks.find(task => task.id === lista.tarefaId) : undefined;
  return tarefa ? { tarefaId: tarefa.id, dia: diaDoEncargo(tarefa), feito: !!tarefa.isCompleted } : null;
}
const diasEntre = (de: string, ate: string) => Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86_400_000);
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
/** "hoje", "amanhã", "sábado" ou "03/01"; o que passou é só a data, sem cobrança. */
export function diaFalado(dia: string, hoje: string): string {
  const faltam = diasEntre(hoje, dia);
  if (faltam === 0) return 'hoje';
  if (faltam === 1) return 'amanhã';
  if (faltam > 1 && faltam < 7) return SEMANA[new Date(`${dia}T12:00:00Z`).getUTCDay()];
  return `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
}

// ── desejos ─────────────────────────────────────────────────────────────────────────────────────
export type OrdemDosDesejos = 'querer' | 'preco' | 'data';
export const ORDENS: ReadonlyArray<{ id: OrdemDosDesejos; nome: string }> = [{ id: 'querer', nome: 'Quanto quero' }, { id: 'preco', nome: 'Preço' }, { id: 'data', nome: 'Data' }];
const peso = (desejo: Desejo) => QUERERES.findIndex(item => item.id === desejo.querer);
/** Os abertos na ordem pedida: quanto quer (muito primeiro), preço (menor primeiro, sem preço no fim) ou data (o mais antigo primeiro). */
export function ordenarDesejos(desejos: readonly Desejo[], ordem: OrdemDosDesejos): Desejo[] {
  const porData = (a: Desejo, b: Desejo) => a.cadastro.localeCompare(b.cadastro) || a.nome.localeCompare(b.nome, 'pt-BR');
  return desejos.filter(desejo => !desejo.saida).sort((a, b) =>
    (ordem === 'querer' ? peso(a) - peso(b) : ordem === 'preco' ? (a.preco ?? Infinity) - (b.preco ?? Infinity) || 0 : 0) || porData(a, b));
}
/** "Na lista há 3 meses", sem julgamento. */
export function tempoNaLista(cadastro: string, hoje: string): string {
  const dias = Math.max(0, diasEntre(cadastro, hoje));
  if (dias === 0) return 'Na lista desde hoje';
  if (dias < 30) return `Na lista há ${dias} ${dias === 1 ? 'dia' : 'dias'}`;
  if (dias < 365) { const meses = Math.floor(dias / 30); return `Na lista há ${meses} ${meses === 1 ? 'mês' : 'meses'}`; }
  const anos = Math.floor(dias / 365);
  return `Na lista há ${anos} ${anos === 1 ? 'ano' : 'anos'}`;
}

/** O resumo do Santuário: só quantidades, nunca nomes, desejos ou preços. */
export function resumoDoMercado(quantos: number): string {
  return quantos === 0 ? 'Mercado: nada na lista' : `Mercado: ${quantos} ${quantos === 1 ? 'item' : 'itens'}`;
}
