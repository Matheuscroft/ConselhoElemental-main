/**
 * "Avanço, cedo ou escuto?" (Matheus, 25/12/2026): três das forças treinadas do tai chi (jin) como ajuda para decidir. Os nomes e o que cada uma é saem das
 * fontes citadas; levar isso para uma conversa ou uma escolha é ideia do app. Nada é guardado nem vale pontos. Puro.
 */
import type { Cena } from './tipos';

export type JeitoId = 'avancar' | 'ceder' | 'escutar';
export interface Jeito extends Pick<Cena, 'id' | 'nome' | 'observe' | 'gestos'> { id: JeitoId; jin: string; noTreino: string; naVida: string; serve: string; atrapalha: string }

export const JEITOS: readonly Jeito[] = [
  { id: 'escutar', nome: 'Escutar', jin: 'Ting jin', noTreino: 'Sentir com o corpo todo o que o outro vai fazer, pelo toque. As outras forças dependem desta.', naVida: 'Célia ia responder a mensagem na hora. Perguntou antes: "o que você quis dizer?". Era outra coisa.', serve: 'Quando falta informação, ou quando a raiva está alta.', atrapalha: 'Quando vira desculpa para não decidir.', observe: 'O que eu ainda não sei sobre isso?', gestos: ['Fazer uma pergunta antes de responder', 'Ouvir até o fim, sem interromper', 'Esperar até amanhã para decidir'] },
  { id: 'ceder', nome: 'Ceder', jin: 'Hua jin', noTreino: 'Desfazer a força que chega, com suavidade, em vez de bater de frente.', naVida: 'O irmão de Nilo quer o almoço no sábado. Nilo queria domingo. Muda o dia e guarda a briga para o que importa.', serve: 'Quando a relação vale mais que o ponto.', atrapalha: 'Quando é sempre você que cede.', observe: 'Daqui a um mês, isso ainda vai importar?', gestos: ['Dar razão no que o outro tem razão', 'Oferecer um meio-termo', 'Deixar passar uma coisa pequena'] },
  { id: 'avancar', nome: 'Avançar', jin: 'Fa jin', noTreino: 'Soltar de uma vez a força que estava guardada. Vem depois de escutar e de desfazer.', naVida: 'Há três meses Iara faz o trabalho de dois. Já conversou, já esperou. Hoje marca a reunião e diz o número que quer.', serve: 'Quando já se ouviu, e a hora é agora.', atrapalha: 'Quando é só pressa de se livrar do assunto.', observe: 'Qual é a frase mais curta que diz o que eu quero?', gestos: ['Dizer o que eu quero em uma frase', 'Marcar a conversa', 'Dar o primeiro passo hoje'] },
];
export const jeitoPorId = (id: JeitoId) => JEITOS.find(item => item.id === id)!;

/** Sim ou não, nesta ordem. */
export const PERGUNTAS_DO_JEITO = ['Já ouvi o outro lado inteiro?', 'Estou calmo?', 'Se eu esperar, perco algo importante?', 'Isso passa de um limite meu?'] as const;
/** Sem ouvir ou sem calma, primeiro se escuta. Com as duas, o prazo ou o limite pedem avançar; sem eles, dá para ceder. Só responde com tudo respondido. */
export function qualJeito(respostas: readonly (boolean | undefined)[]): JeitoId | undefined {
  const [ouvi, calmo, prazo, limite] = respostas;
  if (ouvi === undefined || calmo === undefined || prazo === undefined || limite === undefined) return undefined;
  return !ouvi || !calmo ? 'escutar' : prazo || limite ? 'avancar' : 'ceder';
}

export const TEXTOS_DO_JIN = {
  abertura: 'No tai chi, a força treinada se chama jin, e há muitas. Três delas servem para pensar uma conversa difícil ou uma escolha.',
  perguntas: 'Pense numa situação sua e responda.',
  sugestao: 'É uma sugestão. Quem conhece a situação é você.',
  aviso: 'Se alguém machuca ou ameaça você, não é hora de ceder nem de escutar. Ligue 190, ou 180 em caso de violência contra a mulher.',
  palavras: 'Jin, a força treinada, não é jing, a essência dos três tesouros. São duas palavras chinesas diferentes, que costumam ser confundidas.',
  deOnde: 'Os nomes e o sentido no treino vêm das fontes. As listas de jin mudam de escola para escola. Usar as três para decidir é ideia do app.',
  fontes: [
    { nome: 'Escutar e interpretar (Tai Chi Union)', url: 'https://www.taichiunion.com/news/a-journey-through-the-jins-listening-and-interpreting/' },
    { nome: 'O que é jin (Yin Cheng Gong Fa)', url: 'https://www.ycgf.org/Articles/TJ_Jin/TJ_Jin3.html' },
    { nome: 'Fa jin', url: 'https://en.wikipedia.org/wiki/Fa_jin' },
  ],
} as const;
