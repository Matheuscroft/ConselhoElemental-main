/**
 * O resumo da Botica para o cartão do Santuário: o que falta hoje, a adesão da semana e o que pede atenção.
 * Puro: só lê itens, doses já marcadas e a data. Não grava nada e não pontua nada.
 */
import {
  adesaoDosDias, dosesDoDia, estoqueDe, resumoDeAdesao, situacaoDaValidade, situacaoDoEstoque,
  type BoticaSettings, type DoseDoDia, type EntradaDose,
} from './itens';

export interface AtencaoBotica { itemId: string; nome: string; texto: string }
export interface ResumoBotica {
  /** Itens ativos (não arquivados). */
  itens: number;
  doses: DoseDoDia[];
  tomadas: number;
  /** Doses de hoje ainda sem registro, na ordem do horário. */
  pendentes: DoseDoDia[];
  /** Adesão dos últimos 7 dias, de 0 a 1; `null` quando ainda não há dose vencida. */
  adesao: number | null;
  atencao: AtencaoBotica[];
}

const dataChave = (data: Date) => `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;

export function resumoDaBotica(settings: BoticaSettings, entradas: ReadonlyMap<string, readonly EntradaDose[]>, hoje: Date): ResumoBotica {
  const doses = dosesDoDia(settings, entradas, hoje, dataChave(hoje));
  const pendentes = doses.filter(dose => dose.estado === 'pendente');
  const adesao = resumoDeAdesao(adesaoDosDias(settings, entradas, hoje, 7)).taxa;
  const atencao: AtencaoBotica[] = [];
  const ativos = settings.itens.filter(item => !item.arquivado);
  for (const item of ativos) {
    if (situacaoDaValidade(item, hoje)?.vencida) atencao.push({ itemId: item.id, nome: item.nome, texto: 'Embalagem vencida' });
    const estoque = estoqueDe(item, settings, (entradas.get(item.id) ?? []).map(entrada => ({ ...entrada, itemId: item.id })));
    const situacao = situacaoDoEstoque(item, estoque, hoje, entradas.get(item.id));
    if (situacao?.acabou) atencao.push({ itemId: item.id, nome: item.nome, texto: 'Acabou' });
    else if (situacao?.avisar && situacao.diasRestantes !== null) {
      const dias = situacao.diasRestantes;
      atencao.push({ itemId: item.id, nome: item.nome, texto: dias === 0 ? 'Acaba hoje' : `Estoque para ${dias} ${dias === 1 ? 'dia' : 'dias'}` });
    }
  }
  return { itens: ativos.length, doses, tomadas: doses.filter(dose => dose.estado === 'tomada').length, pendentes, adesao, atencao };
}
