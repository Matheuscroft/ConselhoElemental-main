/**
 * O catálogo do Espelho (ADR-024): as manutenções com o N sugerido e os modelos de rotina. Tudo é sugestão: a pessoa troca o N e
 * os passos. Só aparece o que um interruptor ligado pede; quem não liga a barba nunca vê a barba.
 */
import {
  SUBAREA_BARBA, SUBAREA_CABELO, SUBAREA_HIGIENE, SUBAREA_MAQUIAGEM, SUBAREA_PELE, SUBAREA_UNHAS,
  type AgendaDaRotina, type InterruptorId, type Interruptores, type ItemDoEspelho, type Manutencao, type PassoDaRotina, type PeriodoDaRotina, type QuemFaz,
} from './tipos';

export interface ItemDoCatalogo {
  id: string; titulo: string; subarea: string; cadaDias: number; quem: QuemFaz;
  /** Aparece se algum destes interruptores estiver ligado; vazio, aparece sempre (higiene de todos). */
  interruptores: readonly InterruptorId[];
}
/** A escova mora na Boca (ADR-027; Matheus, 22/12/2026): o registro e o ciclo são estes mesmos, mas o Espelho não a mostra. */
export const TROCA_DA_ESCOVA = 'troca-da-escova';
export const moraNaBoca = (manutencao: Pick<Manutencao, 'tipo'>) => manutencao.tipo === TROCA_DA_ESCOVA;
/** As manutenções que o Espelho mostra. */
export const manutencoesDoEspelho = (itens: readonly ItemDoEspelho[]) => itens.filter((item): item is Manutencao => item.kind === 'manutencao' && !moraNaBoca(item));
/** Corte 30, barba 7, lâmina 14 e escova 90 vêm do ADR-024; os outros intervalos são a proposta do módulo, para Matheus conferir. */
export const CATALOGO_DE_MANUTENCOES: readonly ItemDoCatalogo[] = [
  { id: 'corte-de-cabelo', titulo: 'Corte de cabelo', subarea: SUBAREA_CABELO, cadaDias: 30, quem: 'profissional', interruptores: ['cabelo'] },
  { id: 'raiz-ou-tintura', titulo: 'Raiz ou tintura', subarea: SUBAREA_CABELO, cadaDias: 45, quem: 'casa', interruptores: ['cabelo'] },
  { id: 'hidratacao-profunda', titulo: 'Hidratação profunda', subarea: SUBAREA_CABELO, cadaDias: 15, quem: 'casa', interruptores: ['cabelo'] },
  { id: 'aparar-a-barba', titulo: 'Aparar a barba', subarea: SUBAREA_BARBA, cadaDias: 7, quem: 'casa', interruptores: ['barba'] },
  { id: 'desenhar-a-barba', titulo: 'Desenhar a barba', subarea: SUBAREA_BARBA, cadaDias: 14, quem: 'profissional', interruptores: ['barba'] },
  { id: 'sobrancelha', titulo: 'Sobrancelha', subarea: SUBAREA_BARBA, cadaDias: 21, quem: 'profissional', interruptores: ['pelos'] },
  { id: 'depilacao', titulo: 'Depilação', subarea: SUBAREA_BARBA, cadaDias: 28, quem: 'casa', interruptores: ['pelos'] },
  { id: 'unha-da-mao', titulo: 'Unha da mão', subarea: SUBAREA_UNHAS, cadaDias: 14, quem: 'casa', interruptores: ['unhas'] },
  { id: 'unha-do-pe', titulo: 'Unha do pé', subarea: SUBAREA_UNHAS, cadaDias: 21, quem: 'casa', interruptores: ['unhas'] },
  { id: 'troca-da-lamina', titulo: 'Troca da lâmina', subarea: SUBAREA_HIGIENE, cadaDias: 14, quem: 'casa', interruptores: ['barba', 'pelos'] },
  { id: TROCA_DA_ESCOVA, titulo: 'Troca da escova de dentes', subarea: SUBAREA_HIGIENE, cadaDias: 90, quem: 'casa', interruptores: [] },
  { id: 'lavar-os-pinceis', titulo: 'Lavar os pincéis de maquiagem', subarea: SUBAREA_MAQUIAGEM, cadaDias: 14, quem: 'casa', interruptores: ['maquiagem'] },
];
export const itemDoCatalogo = (id: string) => CATALOGO_DE_MANUTENCOES.find(item => item.id === id);

const ligado = (interruptores: Interruptores, ids: readonly InterruptorId[]) => ids.length === 0 || ids.some(id => interruptores[id]);
/** As manutenções que os interruptores ligados pedem. */
export const catalogoVisivel = (interruptores: Interruptores): ItemDoCatalogo[] => CATALOGO_DE_MANUTENCOES.filter(item => item.id !== TROCA_DA_ESCOVA && ligado(interruptores, item.interruptores));

export interface ModeloDeRotina {
  id: string; titulo: string; subarea: string; agenda: AgendaDaRotina; periodo?: PeriodoDaRotina; interruptores: readonly InterruptorId[]; passos: readonly PassoDaRotina[];
}
/** Modelos para começar; a pessoa troca os passos e o tempo. Textos propostos pelo módulo, para Matheus conferir. */
export const MODELOS_DE_ROTINA: readonly ModeloDeRotina[] = [
  { id: 'pele-manha', titulo: 'Pele, manhã', subarea: SUBAREA_PELE, agenda: { tipo: 'diaria' }, periodo: 'manha', interruptores: ['pele'],
    passos: [{ titulo: 'Limpar o rosto', minutos: 2 }, { titulo: 'Hidratar', minutos: 1 }, { titulo: 'Passar o protetor solar', minutos: 1 }] },
  { id: 'pele-noite', titulo: 'Pele, noite', subarea: SUBAREA_PELE, agenda: { tipo: 'diaria' }, periodo: 'noite', interruptores: ['pele'],
    passos: [{ titulo: 'Remover a maquiagem ou o protetor', minutos: 2 }, { titulo: 'Limpar o rosto', minutos: 2 }, { titulo: 'Tratar, se você usa algum produto', minutos: 1 }, { titulo: 'Hidratar', minutos: 1 }] },
  { id: 'banho', titulo: 'Banho', subarea: SUBAREA_HIGIENE, agenda: { tipo: 'diaria' }, interruptores: [],
    passos: [{ titulo: 'Lavar o corpo', minutos: 5 }, { titulo: 'Lavar o cabelo, se for dia', minutos: 3 }, { titulo: 'Secar e hidratar o corpo', minutos: 3 }] },
  { id: 'cabelo', titulo: 'Cabelo, cuidado da semana', subarea: SUBAREA_CABELO, agenda: { tipo: 'semana', dias: [0] }, interruptores: ['cabelo'],
    passos: [{ titulo: 'Lavar com shampoo', minutos: 4 }, { titulo: 'Hidratar ou passar a máscara', minutos: 10 }, { titulo: 'Enxaguar', minutos: 2 }, { titulo: 'Secar e pentear', minutos: 6 }] },
  { id: 'barba', titulo: 'Barba, de todo dia', subarea: SUBAREA_BARBA, agenda: { tipo: 'diaria' }, interruptores: ['barba'],
    passos: [{ titulo: 'Lavar a barba', minutos: 2 }, { titulo: 'Pentear ou escovar', minutos: 2 }, { titulo: 'Passar óleo ou balm', minutos: 1 }] },
];
export const modeloDeRotina = (id: string) => MODELOS_DE_ROTINA.find(modelo => modelo.id === id);
export const modelosVisiveis = (interruptores: Interruptores): ModeloDeRotina[] => MODELOS_DE_ROTINA.filter(modelo => ligado(interruptores, modelo.interruptores));
export const tempoDaRotina = (passos: readonly PassoDaRotina[]): number => passos.reduce((soma, passo) => soma + (passo.minutos ?? 0), 0);
