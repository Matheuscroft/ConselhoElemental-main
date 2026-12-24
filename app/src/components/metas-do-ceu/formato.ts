import { dataDaChave, diasEntre, nomeDaEstacao } from '@/lib/metas-do-ceu/periodos';

/** "21 de dezembro", com espaços que não quebram: a data fica inteira na mesma linha. */
export const dia = (chave: string): string => dataDaChave(chave).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }).replace(/ /g, '\u00a0');

/**
 * O nome da estação de uma meta. As datas são as mesmas nos dois hemisférios; só o nome troca. Se a meta foi feita no
 * outro hemisfério (numa viagem), o nome dela fica e ganha o lugar: "Inverno, no hemisfério norte".
 */
export function nomeDaEstacaoDaMeta(inicio: string, daMeta: 'north' | 'south' | undefined, agora: 'north' | 'south'): string {
  const nome = nomeDaEstacao(inicio, daMeta ?? agora);
  return daMeta && daMeta !== agora ? `${nome}, no hemisfério ${daMeta === 'north' ? 'norte' : 'sul'}` : nome;
}

export function tempoRestante(hoje: string, fim: string): string {
  const dias = diasEntre(hoje, fim);
  if (dias <= 0) return 'termina hoje';
  return dias === 1 ? 'falta 1 dia' : `faltam ${dias} dias`;
}
