/**
 * Receitas do Caldeirão (ADR-011, fase 2): um prato montado com ingredientes de qualquer fonte. Fica na despensa como
 * um alimento comum (por 100 g), com os ingredientes guardados para editar depois. Puro: sem stores nem rede.
 */
import { CAMPOS_DO_ROTULO, validarAlimento, type Alimento, type Nutrientes } from './alimentos';

/** O ingrediente leva os valores por 100 g de quando entrou: a receita não muda sozinha. */
export interface Ingrediente { alimentoId: string; nome: string; gramas: number; por100: Nutrientes }
export interface Receita {
  ingredientes: Ingrediente[];
  /** Quanto a panela pronta pesou; ausente = a soma dos ingredientes. */
  rendimentoG?: number;
  /** Em quantas porções se divide, quando faz sentido. */
  porcoes?: number;
}
export interface EntradaDeReceita extends Receita { nome: string }

export const LIMITES_DA_RECEITA = { ingredientes: 30, rendimento: 50_000, porcoes: 100 } as const;

export const nutrientesDe = (item: Nutrientes): Nutrientes =>
  Object.fromEntries(CAMPOS_DO_ROTULO.map(({ id }) => [id, item[id]])) as unknown as Nutrientes;

export const pesoCru = (ingredientes: readonly Ingrediente[]): number =>
  Math.round(ingredientes.reduce((soma, item) => soma + item.gramas, 0) * 10) / 10;

/** A panela inteira. Um nutriente que falte em algum ingrediente fica sem valor, em vez de parecer menor. */
export function totalDaReceita(ingredientes: readonly Ingrediente[]): Nutrientes {
  const out = {} as Record<keyof Nutrientes, number | null>;
  for (const { id } of CAMPOS_DO_ROTULO) {
    out[id] = ingredientes.every(item => item.por100[id] !== null)
      ? ingredientes.reduce((soma, item) => soma + item.por100[id]! * item.gramas / 100, 0) : null;
  }
  out.kcal ??= 0;
  return out as unknown as Nutrientes;
}

export function montarReceita(entrada: EntradaDeReceita, id: string): Alimento {
  const { ingredientes, rendimentoG, porcoes } = entrada;
  if (!ingredientes.length) throw new Error('Coloque pelo menos um ingrediente.');
  if (ingredientes.length > LIMITES_DA_RECEITA.ingredientes) throw new Error(`Até ${LIMITES_DA_RECEITA.ingredientes} ingredientes.`);
  if (ingredientes.some(item => !Number.isFinite(item.gramas) || item.gramas <= 0)) throw new Error('Informe o peso de cada ingrediente.');
  const dentro = (valor: number, teto: number) => Number.isFinite(valor) && valor > 0 && valor <= teto;
  if (rendimentoG !== undefined && !dentro(rendimentoG, LIMITES_DA_RECEITA.rendimento)) throw new Error('Confira o peso da receita pronta.');
  if (porcoes !== undefined && !dentro(porcoes, LIMITES_DA_RECEITA.porcoes)) throw new Error(`As porções vão até ${LIMITES_DA_RECEITA.porcoes}.`);
  const rendimento = rendimentoG ?? pesoCru(ingredientes);
  const total = totalDaReceita(ingredientes);
  const por100 = Object.fromEntries(CAMPOS_DO_ROTULO.map(({ id: campo }) => [campo, total[campo] === null ? null : Math.round(total[campo]! / rendimento * 100 * 10) / 10])) as unknown as Nutrientes;
  if (por100.kcal > 900) throw new Error('O peso da receita pronta ficou pequeno demais para esses ingredientes. Confira.');
  const medidas = porcoes ? [{ nome: '1 porção', quantidade: Math.round(rendimento / porcoes * 10) / 10 }] : [];
  const alimento = validarAlimento({ ...por100, nome: entrada.nome, base: 'g', medidas }, id);
  return {
    ...alimento,
    receita: {
      ingredientes: ingredientes.map(item => ({ alimentoId: item.alimentoId, nome: item.nome, gramas: item.gramas, por100: nutrientesDe(item.por100) })),
      ...(rendimentoG !== undefined ? { rendimentoG } : {}),
      ...(porcoes !== undefined ? { porcoes } : {}),
    },
  };
}
