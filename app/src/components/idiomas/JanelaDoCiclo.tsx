import { Folha } from './Folha';
import { PlanoDoEstudo } from './PlanoDoEstudo';

/** A folha do ciclo de estudo: quais idiomas, em que ordem, em que dias e por quanto tempo. */
export function JanelaDoCiclo({ aberta, selecionados, aoFechar, aoSalvar }: { aberta: boolean; selecionados: readonly string[]; aoFechar: () => void; aoSalvar: () => void }) {
  return <Folha aberta={aberta} aoFechar={aoFechar} titulo="Ciclo de estudo" descricao="Um idioma sozinho ou vários que se revezam." mostrarDescricao><PlanoDoEstudo selecionados={selecionados} aoSalvar={aoSalvar} /></Folha>;
}
