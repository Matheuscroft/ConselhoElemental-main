/** O guarda-comida do "Em casa": em que lugar da prateleira fica cada alimento, e a frase que diz por onde começar. Só desenho. Puro. */
import { chaveDoNome } from '@/lib/listas/corredores';
import type { Alimento } from './alimentos';
import { faixaDe, prazoFalado, quantoDizer, somarDiasNaChave, venceEm, type AlimentoEmCasa } from './em-casa';

const CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export interface LugarDoDia { dia: string; rotulo: string; itens: AlimentoEmCasa[] }
export interface Prateleiras { semana: LugarDoDia[]; vencidos: AlimentoEmCasa[]; depois: AlimentoEmCasa[] }

const porPrazo = (a: AlimentoEmCasa, b: AlimentoEmCasa) => venceEm(a).localeCompare(venceEm(b)) || a.nome.localeCompare(b.nome, 'pt-BR');
/** Um lugar para cada um dos sete dias a partir de hoje; embaixo, o que passou da data e o que vence depois. */
export function prateleiras(itens: readonly AlimentoEmCasa[], hoje: string): Prateleiras {
  const ordem = [...itens].sort(porPrazo), da = (faixa: string) => ordem.filter(item => faixaDe(venceEm(item), hoje) === faixa);
  const semana = Array.from({ length: 7 }, (_, i) => {
    const dia = somarDiasNaChave(hoje, i);
    return { dia, rotulo: i ? CURTOS[new Date(`${dia}T12:00:00Z`).getUTCDay()] : 'Hoje', itens: ordem.filter(item => venceEm(item) === dia) };
  });
  return { semana, vencidos: da('vencidos'), depois: da('depois') };
}

/** "Leite e Alface vencem amanhã." Fala só do primeiro dia que vem; o resto a prateleira mostra. */
export function porOndeComecar({ semana, vencidos, depois }: Prateleiras, hoje: string): string {
  const primeiro = semana.find(lugar => lugar.itens.length);
  if (!primeiro) return depois.length || vencidos.length ? 'Nada vence nos próximos 7 dias.' : '';
  const nomes = primeiro.itens.map(item => item.nome), quando = prazoFalado(primeiro.dia, hoje);
  if (nomes.length === 1) return `${nomes[0]} ${quando}.`;
  return `${nomes.length === 2 ? `${nomes[0]} e ${nomes[1]}` : `${nomes[0]} e mais ${nomes.length - 1}`} ${quando.replace('vence', 'vencem')}.`;
}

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
