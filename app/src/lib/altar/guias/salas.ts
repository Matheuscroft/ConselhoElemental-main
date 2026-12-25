/** Uma tradição contada em salas: um desenho que se toca, e em cada sala uma fila de cenas. Serve à Alquimia e ao Budismo. Só tipos e a busca. */
import type { Cena } from './tipos';

/** As linhas são o que a cena conta, na ordem da tela. */
export interface CenaDeSala extends Pick<Cena, 'id' | 'nome' | 'tema' | 'observe' | 'gestos' | 'cuidado' | 'atalho' | 'modelo'> { linhas: readonly (readonly [nome: string, texto: string])[] }
export interface SalaDeCenas<Id extends string = string> {
  id: Id; nome: string; /** O nome curto, no desenho. */ curto: string; /** O que se toca no desenho. */ lugar: string; /** Onde, em cem partes dele. */ x: number; y: number;
  tema: string; abertura: string; /** O nome de uma cena: "fase", "metal". */ uma?: string; cenas: readonly CenaDeSala[]; deOnde?: string;
}
/** Uma cena também abre a sala dela. */
export const acharSala = <S extends SalaDeCenas>(salas: readonly S[], id: string) => salas.find(sala => sala.id === id) ?? salas.find(sala => sala.cenas.some(cena => cena.id === id));
