/** O guarda-comida do "Em casa": em que lugar da prateleira fica cada alimento, e a frase que diz por onde começar. Só desenho. Puro. */
import { chaveDoNome } from '@/lib/listas/corredores';
import type { Alimento } from './alimentos';
import { prazoFalado, quantoDizer, somarDiasNaChave, venceEm, type AlimentoEmCasa } from './em-casa';

const CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export interface LugarDoDia { dia: string; rotulo: string; itens: AlimentoEmCasa[] }
export interface Prateleiras { semana: LugarDoDia[]; vencidos: AlimentoEmCasa[]; depois: AlimentoEmCasa[] }

const porPrazo = (a: AlimentoEmCasa, b: AlimentoEmCasa) => venceEm(a).localeCompare(venceEm(b)) || a.nome.localeCompare(b.nome, 'pt-BR');
/** Hoje e os sete dias seguintes: quem anota "1 semana" encontra o alimento na prateleira de cima. */
export const DIAS_NA_PRATELEIRA = 8;
/** Um lugar para cada dia, de hoje a daqui a uma semana; embaixo, o que passou da data e o que vence depois. */
export function prateleiras(itens: readonly AlimentoEmCasa[], hoje: string): Prateleiras {
  const ordem = [...itens].sort(porPrazo), fim = somarDiasNaChave(hoje, DIAS_NA_PRATELEIRA - 1);
  const semana = Array.from({ length: DIAS_NA_PRATELEIRA }, (_, i) => {
    const dia = somarDiasNaChave(hoje, i);
    return { dia, rotulo: i ? CURTOS[new Date(`${dia}T12:00:00Z`).getUTCDay()] : 'Hoje', itens: ordem.filter(item => venceEm(item) === dia) };
  });
  return { semana, vencidos: ordem.filter(item => venceEm(item) < hoje), depois: ordem.filter(item => venceEm(item) > fim) };
}

export const maiuscula = (texto: string) => texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1);
/** "Leite e Alface vencem amanhã." Fala só do primeiro dia que vem; `tambem` lembra o que já passou da data, sem dizer o que fazer com ele. */
export function fraseDosPrazos(itens: ReadonlyArray<{ nome: string; dia: string }>, hoje: string, coisas = 'alimentos'): { frase: string; tambem: string } {
  const fim = somarDiasNaChave(hoje, DIAS_NA_PRATELEIRA - 1), passaram = itens.filter(item => item.dia < hoje), semana = itens.filter(item => item.dia >= hoje && item.dia <= fim);
  const dia = semana.reduce((menor, item) => !menor || item.dia < menor ? item.dia : menor, ''), nomes = semana.filter(item => item.dia === dia).map(item => item.nome);
  const passou = passaram.length === 1 ? `${maiuscula(passaram[0].nome)} já passou da data.` : '';
  if (!nomes.length) return { frase: !itens.length ? '' : !passaram.length ? 'Nada vence nos próximos 7 dias.' : passou || `${passaram.length} ${coisas} já passaram da data.`, tambem: '' };
  const quem = nomes.length === 1 ? nomes[0] : nomes.length === 2 ? `${nomes[0]} e ${nomes[1]}` : `${nomes[0]} e mais ${nomes.length - 1}`, quando = prazoFalado(dia, hoje);
  return { frase: `${maiuscula(quem)} ${nomes.length === 1 ? quando : quando.replace('vence', 'vencem')}.`, tambem: passou || (passaram.length ? `E ${passaram.length} já passaram da data.` : '') };
}
export const porOndeComecar = ({ semana, vencidos, depois }: Prateleiras, hoje: string) =>
  fraseDosPrazos([...vencidos, ...semana.flatMap(lugar => lugar.itens), ...depois].map(item => ({ nome: item.nome, dia: venceEm(item) })), hoje);

/** Um número solto não diz nada: "12" vira "12 unidades". */
export const quantoTem = (item: Pick<AlimentoEmCasa, 'quantidade' | 'unidade'>): string => {
  const texto = quantoDizer(item);
  return texto && !item.unidade ? `${texto} unidades` : texto;
};

/** As receitas da pessoa que levam este alimento: pelo registro da despensa ou pelo nome ("Leite" é "Leite, de vaca, integral", mas não "Leite condensado"). */
export function receitasCom(item: Pick<AlimentoEmCasa, 'nome' | 'alimentoId'>, despensa: ReadonlyArray<Pick<Alimento, 'nome' | 'receita'> & { arquivado?: boolean }>): string[] {
  const chave = chaveDoNome(item.nome);
  return despensa.filter(outro => !outro.arquivado && outro.receita?.ingredientes.some(parte => Boolean(item.alimentoId) && parte.alimentoId === item.alimentoId
    || chaveDoNome(parte.nome) === chave || chaveDoNome(parte.nome.split(',')[0]) === chave)).map(outro => outro.nome);
}
/** Do que vence primeiro, a receita em que ele entra. O que passou da data nunca vira sugestão. */
export function receitaParaUsar({ semana }: Prateleiras, despensa: Parameters<typeof receitasCom>[1]): { alimento: string; receita: string } | null {
  for (const { itens } of semana) for (const item of itens) { const [receita] = receitasCom(item, despensa); if (receita) return { alimento: item.nome, receita }; }
  return null;
}

/** Quantas linhas a lista mostra antes de "Ver todos": o armário já mostra tudo, então ela começa pelo que pede atenção. */
const DE_CADA = { vencidos: 2, semana: 4, depois: 4 } as const;
export function linhasCurtas({ semana, vencidos, depois }: Prateleiras): { vencidos: AlimentoEmCasa[]; semana: AlimentoEmCasa[]; depois: AlimentoEmCasa[]; escondidos: number } {
  const dias = semana.flatMap(lugar => lugar.itens), urgente = vencidos.length + dias.length > 0;
  const curtas = { vencidos: vencidos.slice(0, DE_CADA.vencidos), semana: dias.slice(0, DE_CADA.semana), depois: urgente ? [] : depois.slice(0, DE_CADA.depois) };
  const escondidos = vencidos.length + dias.length + depois.length - curtas.vencidos.length - curtas.semana.length - curtas.depois.length;
  // Esconder um só não economiza nada: o botão ocupa o mesmo lugar.
  return escondidos > 1 ? { ...curtas, escondidos } : { vencidos, semana: dias, depois, escondidos: 0 };
}
