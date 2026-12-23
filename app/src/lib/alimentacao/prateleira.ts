/** O guarda-comida do "Em casa": em que lugar da prateleira fica cada alimento, e a frase que diz por onde começar. Só desenho. Puro. */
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
