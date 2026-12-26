/**
 * "Como estou hoje?" (Matheus, 25/12/2026): a roda das qualidades e quatro gestos de um minuto. As qualidades são as de Aristóteles; os gestos juntam a
 * meditação budista dos quatro elementos (sentir) e as quatro qualidades de movimento do ator Michael Chekhov (mover). Nada vem de série ou de jogo. O que
 * cada par diz do dia é leitura do app, em rascunho. Nada é guardado nem vale pontos. Puro.
 */
import type { ElementId } from '@/types';
import type { Cena } from './tipos';

export type Calor = 'quente' | 'frio';
export type Umidade = 'seco' | 'umido';
export type QualidadeId = Calor | Umidade;
export interface Roda { calor?: Calor; umidade?: Umidade }

/** Onde cada uma fica na roda, em cem partes, e o que quer dizer no dia. As opostas ficam de frente. */
export const QUALIDADES: readonly { id: QualidadeId; nome: string; x: number; y: number; diz: string }[] = [
  { id: 'quente', nome: 'Quente', x: 50, y: 12, diz: 'Com energia, querendo agir.' },
  { id: 'umido', nome: 'Úmido', x: 87, y: 50, diz: 'Aberto, tomando a forma do que está em volta.' },
  { id: 'frio', nome: 'Frio', x: 50, y: 88, diz: 'Recolhido, devagar.' },
  { id: 'seco', nome: 'Seco', x: 13, y: 50, diz: 'Firme, guardando a própria forma.' },
];

export const escolher = (roda: Roda, id: QualidadeId): Roda => id === 'quente' || id === 'frio' ? { ...roda, calor: roda.calor === id ? undefined : id } : { ...roda, umidade: roda.umidade === id ? undefined : id };
export const elementoDaRoda = ({ calor, umidade }: Roda): ElementId | undefined => calor && umidade ? calor === 'quente' ? umidade === 'seco' ? 'fogo' : 'ar' : umidade === 'seco' ? 'terra' : 'agua' : undefined;

export interface Estado extends Pick<Cena, 'observe' | 'gestos'> { como: string; oposto: ElementId; porque: string }
/** Os gestos são do elemento de frente, que é o que equilibra. */
export const ESTADOS: Readonly<Record<ElementId, Estado>> = {
  fogo: { como: 'Com pressa, pavio curto, vontade de resolver tudo agora.', oposto: 'agua', porque: 'A água esfria e solta.', observe: 'O que pode esperar até amanhã?', gestos: ['Beber um copo de água devagar', 'Tomar um banho sem pressa', 'Esperar uma hora antes de responder'] },
  ar: { como: 'Animado, falante, com dez ideias e pouco chão.', oposto: 'terra', porque: 'A terra junta e assenta.', observe: 'Qual das ideias cabe hoje?', gestos: ['Escolher uma tarefa e terminar', 'Comer sentado, sem tela', 'Arrumar uma gaveta'] },
  agua: { como: 'Sensível, sem força, levado pelo que os outros sentem.', oposto: 'fogo', porque: 'O fogo aquece e dá direção.', observe: 'O que é meu, e o que é do outro?', gestos: ['Andar rápido por dez minutos', 'Dizer um não com calma', 'Começar pela parte mais fácil'] },
  terra: { como: 'Parado, fechado, preso ao jeito de sempre.', oposto: 'ar', porque: 'O ar abre e faz circular.', observe: 'O que mudaria se eu perguntasse a alguém?', gestos: ['Abrir a janela e respirar', 'Ligar para alguém', 'Fazer um caminho diferente'] },
};

/** O nome e quantos graus a luz da roda anda até o quarto de cada um. */
export const ELEMENTO_NA_RODA: Readonly<Record<ElementId, { nome: string; giro: number }>> = { ar: { nome: 'Ar', giro: 0 }, agua: { nome: 'Água', giro: 90 }, terra: { nome: 'Terra', giro: 180 }, fogo: { nome: 'Fogo', giro: 270 } };

/** O que saiu e o que entrou quando a roda muda um elemento em outro. */
export function comoVirou(antes: ElementId | undefined, depois: ElementId | undefined): string {
  if (!antes || !depois || antes === depois) return '';
  const de = PAR[antes], para = PAR[depois];
  if (de.calor !== para.calor && de.umidade !== para.umidade) return `Mudaram as duas qualidades: ${ARTIGO[antes]} virou ${ARTIGO[depois].slice(2)}.`;
  const troca = de.calor !== para.calor ? para.calor === 'quente' ? 'esquentou' : 'esfriou' : para.umidade === 'seco' ? 'secou' : 'umedeceu';
  return `${ARTIGO[antes][0].toUpperCase()}${ARTIGO[antes].slice(1)} ${troca} e virou ${ARTIGO[depois].slice(2)}.`;
}
const PAR: Readonly<Record<ElementId, { calor: Calor; umidade: Umidade }>> = { fogo: { calor: 'quente', umidade: 'seco' }, ar: { calor: 'quente', umidade: 'umido' }, agua: { calor: 'frio', umidade: 'umido' }, terra: { calor: 'frio', umidade: 'seco' } };
const ARTIGO: Readonly<Record<ElementId, string>> = { fogo: 'o fogo', ar: 'o ar', agua: 'a água', terra: 'a terra' };

/** Quatro passos de quinze segundos: sentir, mover, crescer e parar. */
export const SEGUNDOS_DO_PASSO = 15;
export interface GestoDoCorpo { id: ElementId; nome: string; tema: string; sente: string; passos: readonly [string, string, string, string]; serve: string }
export const GESTOS_DO_CORPO: readonly GestoDoCorpo[] = [
  { id: 'terra', nome: 'Moldar', tema: 'O gesto da terra', sente: 'O que é firme', passos: ['Sinta os pés no chão e o que é duro em você: ossos, dentes.', 'Mova as mãos devagar, como quem molda barro no ar.', 'Dobre um pouco os joelhos e deixe o peso descer.', 'Pare. Sinta a forma que ficou.'], serve: 'Para quando a cabeça não para.' },
  { id: 'agua', nome: 'Fluir', tema: 'O gesto da água', sente: 'O que une e corre', passos: ['Sinta a boca, os olhos e o pulso: o que é molhado e corre.', 'Passe o peso de um pé para o outro, sem pressa.', 'Deixe os braços irem junto, como onda que não para.', 'Vá diminuindo, até parar sozinho.'], serve: 'Para quando você está duro ou com raiva.' },
  { id: 'ar', nome: 'Voar', tema: 'O gesto do ar', sente: 'O que se move', passos: ['Sinta o ar que entra e o ar que sai.', 'Abra os braços, como se nada pesasse.', 'Leve o movimento para longe, com passos leves.', 'Volte. Solte o ar e baixe os braços.'], serve: 'Para quando você está preso no mesmo lugar.' },
  { id: 'fogo', nome: 'Irradiar', tema: 'O gesto do fogo', sente: 'O que aquece', passos: ['Sinta onde está quente: mãos, peito, barriga.', 'Fique de pé, com o peito aberto, como quem acende.', 'Estenda um braço e mande esse calor até a parede.', 'Recolha o braço e guarde o calor.'], serve: 'Para quando falta coragem de começar.' },
];
export const gestoDoCorpo = (id: ElementId) => GESTOS_DO_CORPO.find(item => item.id === id)!;

export const TEXTOS_DO_CORPO = {
  roda: 'Toque em uma qualidade de cada par: quente ou frio, seco ou úmido.',
  falta: 'Falta uma. Toque no outro par.',
  bem: 'Se está bom assim, não precisa mudar nada.',
  corpo: 'Um minuto de movimento para cada elemento. Dá para fazer sentado.',
  cuidado: 'Vá só até onde é confortável. Se ficar tonto ou doer, pare e sente.',
  deOnde: 'As qualidades são de Aristóteles, que explicava assim como um elemento vira outro. Sentir os quatro no corpo vem de uma meditação budista antiga. Moldar, fluir, voar e irradiar são do ator russo Michael Chekhov, que os ligava a terra, água, ar e luz. Juntar os dois num minuto é ideia do app.',
  fontes: [
    { nome: 'Aristóteles, "Da geração e da corrupção"', url: 'http://classics.mit.edu/Aristotle/gener_corr.2.ii.html' },
    { nome: 'A meditação dos quatro elementos (Anālayo, Universidade de Hamburgo)', url: 'https://www.buddhismuskunde.uni-hamburg.de/pdf/5-personen/analayo/fourelementmeditation.pdf' },
    { nome: 'O método de Michael Chekhov (Critical Stages)', url: 'https://www.critical-stages.org/15/the-art-of-michael-chekhovs-chart-a-training-sequence-for-contemporary-practice-in-professional-studios-and-academia/' },
  ],
} as const;
