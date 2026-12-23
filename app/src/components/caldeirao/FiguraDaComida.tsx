import { Retrato } from '@/components/listas/Retrato';
import { corredorSugerido } from '@/lib/listas/corredores';
import { retratoDoItem } from '@/lib/listas/retratos';

/** O retrato que a comida tem na lista de mercado. */
export const FiguraDaComida = ({ nome }: { nome: string }) => <Retrato qual={retratoDoItem({ nome, corredor: corredorSugerido(nome) })} />;
