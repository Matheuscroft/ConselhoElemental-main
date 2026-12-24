/**
 * Objetos consagrados (ADR-031, fase 3). O poder é uma ação do app, escolhida pela pessoa ao consagrar: aparece no Altar, no dia em que
 * ela está com o objeto. Nada aqui paga; consagrar com um ritual paga como o ritual. A história mostra o que andou junto, sem dizer que
 * uma coisa causou a outra, e não se mede força. Puro.
 */
import type { RegistroMare } from '../mare/registros';
import { valorDoDia } from '../mare/registros';
import type { ItemDoEspelho } from '../espelho/tipos';
import type { Comigo, Consagrado, Feito, ItemDoAltar, PoderId, RegistroDoAltar, TipoDeObjeto } from './tipos';

export const TIPOS_DE_OBJETO: readonly { id: TipoDeObjeto; nome: string }[] = [
  { id: 'colar', nome: 'Colar' }, { id: 'anel', nome: 'Anel' }, { id: 'pulseira', nome: 'Pulseira ou fita' }, { id: 'medalha', nome: 'Medalha' }, { id: 'escapulario', nome: 'Escapulário' },
  { id: 'terco', nome: 'Terço, guia ou japamala' }, { id: 'patua', nome: 'Patuá' }, { id: 'talisma', nome: 'Talismã ou amuleto' }, { id: 'omamori', nome: 'Omamori' }, { id: 'figa', nome: 'Figa' },
  { id: 'cristal', nome: 'Cristal ou pedra' }, { id: 'vela', nome: 'Vela' }, { id: 'imagem', nome: 'Imagem' }, { id: 'instrumento', nome: 'Instrumento' }, { id: 'tatuagem', nome: 'Tatuagem' },
  { id: 'baralho', nome: 'Baralho' }, { id: 'outro', nome: 'Outro' },
];
export const nomeDoTipo = (id: TipoDeObjeto) => TIPOS_DE_OBJETO.find(tipo => tipo.id === id)?.nome ?? '';

/** `pede`: o que a pessoa completa ao escolher. */
export interface Poder { id: PoderId; nome: string; oQueFaz: string; pede?: 'frase' | 'hora' | 'pessoa' | 'meta' | 'lembranca' }
export const PODERES: readonly Poder[] = [
  { id: 'compromisso', nome: 'Compromisso', oQueFaz: 'Lembra a sua oração ou promessa.', pede: 'frase' },
  { id: 'protecao', nome: 'Proteção', oQueFaz: 'Abre e fecha o dia com a sua frase ou oração.', pede: 'frase' },
  { id: 'coragem', nome: 'Coragem', oQueFaz: 'Traz para a frente o encargo que espera há mais tempo.' },
  { id: 'foco', nome: 'Foco', oQueFaz: 'Abre o cronômetro com a sua intenção escrita.', pede: 'frase' },
  { id: 'calma', nome: 'Calma', oQueFaz: 'Uma respiração suave, a um toque.' },
  { id: 'amor', nome: 'Amor', oQueFaz: 'Lembra alguém do Laços.', pede: 'pessoa' },
  { id: 'fartura', nome: 'Fartura', oQueFaz: 'Mostra uma meta do Cofre.', pede: 'meta' },
  { id: 'sono', nome: 'Sono', oQueFaz: 'Convida a desligar na hora que você escolher.', pede: 'hora' },
  { id: 'memoria', nome: 'Memória', oQueFaz: 'Mostra uma lembrança do Laços.', pede: 'lembranca' },
];
export const poderDe = (id: PoderId | undefined) => PODERES.find(poder => poder.id === id);

export const PRAZOS_DE_RENOVAR = [1, 3, 6, 12] as const;
export const consagradosDe = (itens: readonly ItemDoAltar[]) => itens.filter((item): item is Consagrado => item.kind === 'consagrado');
export const idDoComigo = (objetoId: string, dia: string) => `comigo:${objetoId}:${dia}`;

/** O mesmo dia, tantos meses depois; 31 de janeiro + 1 mês é o último dia de fevereiro. */
export function somarMeses(dia: string, meses: number): string {
  const [ano, mes, d] = dia.split('-').map(Number), ultimo = new Date(Date.UTC(ano, mes - 1 + meses + 1, 0));
  return new Date(Date.UTC(ultimo.getUTCFullYear(), ultimo.getUTCMonth(), Math.min(d, ultimo.getUTCDate()))).toISOString().slice(0, 10);
}
export const ultimaConsagracao = (objeto: Consagrado) => [objeto.dia, ...(objeto.renovado ?? [])].reduce((a, b) => a > b ? a : b);
export const renovarEm = (objeto: Consagrado) => objeto.renovaEmMeses ? somarMeses(ultimaConsagracao(objeto), objeto.renovaEmMeses) : null;
/** O app só pergunta: passada a data, o objeto continua valendo igual. */
export const perguntaRenovar = (objeto: Consagrado, hoje: string) => { const dia = renovarEm(objeto); return !objeto.guardado && !!dia && dia <= hoje; };

/** Os dias com o objeto: os que a pessoa marcou e, se ele é uma peça do Espelho, os dias de "Usei hoje". */
export function diasCom(objeto: Consagrado, registros: readonly RegistroDoAltar[], espelho: readonly ItemDoEspelho[]): string[] {
  const marcados = registros.filter((item): item is Comigo => item.kind === 'comigo' && item.paiId === objeto.id).map(item => item.dia);
  const vestidos = objeto.pecaId ? espelho.flatMap(item => item.kind === 'uso' && item.pecaIds.includes(objeto.pecaId!) ? [item.dia] : []) : [];
  return [...new Set([...marcados, ...vestidos])].sort();
}
export const comigoNoDia = (itens: readonly ItemDoAltar[], registros: readonly RegistroDoAltar[], espelho: readonly ItemDoEspelho[], dia: string) =>
  consagradosDe(itens).filter(objeto => !objeto.guardado && diasCom(objeto, registros, espelho).includes(dia));

const DIAS_PARA_MARE = 3;
export interface Historia { dias: number; ultimo?: string; praticas: { nome: string; vezes: number }[]; /** Média da Maré, de -3 a 3; só com três dias anotados. */ mare?: { media: number; dias: number } }
export function historiaDo(objeto: Consagrado, registros: readonly RegistroDoAltar[], espelho: readonly ItemDoEspelho[], mares: readonly RegistroMare[]): Historia {
  const dias = diasCom(objeto, registros, espelho), nesses = new Set(dias), vezes = new Map<string, number>();
  for (const feito of registros.filter((item): item is Feito => item.kind === 'feito' && !item.apagado && nesses.has(item.dia))) vezes.set(feito.nome, (vezes.get(feito.nome) ?? 0) + 1);
  const humores = dias.flatMap(dia => valorDoDia(mares, dia) ?? []);
  return {
    dias: dias.length, ultimo: dias.at(-1), praticas: [...vezes].map(([nome, quantas]) => ({ nome, vezes: quantas })).sort((a, b) => b.vezes - a.vezes || a.nome.localeCompare(b.nome, 'pt-BR')),
    ...(humores.length >= DIAS_PARA_MARE ? { mare: { media: humores.reduce((soma, valor) => soma + valor, 0) / humores.length, dias: humores.length } } : {}),
  };
}

/** O encargo que espera há mais tempo: primeiro o que passou do prazo, depois o mais antigo. O que é para depois não entra. */
export function encargoQueEspera<T extends { id: string; title: string; isCompleted: boolean; dueDate?: string | null; createdAt: Date | string }>(encargos: readonly T[], hoje: string): T | undefined {
  const criado = (item: T) => new Date(item.createdAt).getTime() || 0;
  return encargos.filter(item => !item.isCompleted && (!item.dueDate || item.dueDate <= hoje))
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || criado(a) - criado(b))[0];
}
