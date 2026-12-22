/** O teto pessoal da Arcádia (ADR-025, fase 2): quanto do dia já foi e como se diz. Só avisa; nunca tira ponto. Puro. */
import { horas } from './regras';
import { nomeDaSubarea, type MomentoDeLazer, type TetoDoDia } from './tipos';

const quanto = (teto: Pick<TetoDoDia, 'por'>, valor: number) => teto.por === 'minutos' ? horas(valor) : `${valor} ${valor === 1 ? 'registro' : 'registros'}`;

/** O que já foi no dia: minutos anotados ou quantos registros. Sem duração, o momento não soma minutos. */
export const usoDoTeto = (teto: TetoDoDia, registros: readonly MomentoDeLazer[], dia: string): number => {
  const doDia = registros.filter(item => item.dia === dia && item.subarea === teto.subarea);
  return teto.por === 'registros' ? doDia.length : doDia.reduce((soma, item) => soma + (item.minutos ?? 0), 0);
};

/** "2 h", "3 registros". */
export const limiteCurto = (teto: TetoDoDia): string => quanto(teto, teto.limite);
/** "2 h de jogos", "3 registros de filmes e séries". */
export const limiteEmTexto = (teto: TetoDoDia): string => `${quanto(teto, teto.limite)} de ${nomeDaSubarea(teto.subarea).toLocaleLowerCase('pt-BR')}`;
/** "1 h 20 de 2 h hoje". */
export const usoEmTexto = (teto: TetoDoDia, uso: number): string => `${teto.por === 'minutos' ? horas(uso) : uso} de ${quanto(teto, teto.limite)} hoje`;
