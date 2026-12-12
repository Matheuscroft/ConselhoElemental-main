/**
 * O ritual de leitura (ADR-014, fase 2): um roteiro opcional, com cada passo podendo ser pulado. Respirar e formular a
 * pergunta vêm antes de abrir a leitura; os outros quatro acompanham a mesa. As ideias de pergunta são só sugestão:
 * o app não bloqueia nem analisa o que a pessoa escreve. EM REVISÃO, como os textos das cartas.
 */
import type { Leitura } from './leitura';

export type EtapaDoRitual = 'respirar' | 'pergunta' | 'embaralhar' | 'abrir' | 'interpretar' | 'encerrar';
export interface Etapa { id: EtapaDoRitual; nome: string; texto: string }

export const ETAPAS_DO_RITUAL: readonly Etapa[] = [
  { id: 'respirar', nome: 'Respirar', texto: 'Antes de tocar nas cartas, chegue aqui. Inspire contando até quatro e solte contando até seis, umas três vezes. O resto do dia pode esperar um pouco.' },
  { id: 'pergunta', nome: 'Formular a pergunta', texto: 'Uma boa pergunta abre espaço em vez de pedir veredito. Escreva do seu jeito ou parta de uma das ideias abaixo. Também dá para seguir sem pergunta.' },
  { id: 'embaralhar', nome: 'Embaralhar', texto: 'Embaralhe com a pergunta em mente. Não há jeito certo: pare quando sentir que é hora.' },
  { id: 'abrir', nome: 'Abrir', texto: 'Vire as cartas uma a uma, sem pressa. Antes de ler o texto, olhe a imagem: o que chama a sua atenção primeiro?' },
  { id: 'interpretar', nome: 'Interpretar', texto: 'Leia cada carta na pergunta da posição dela e depois o conjunto. Anote o que fizer sentido para você: o texto do app é só um ponto de partida.' },
  { id: 'encerrar', nome: 'Encerrar', texto: 'Para fechar, respire de novo, agradeça do seu jeito e guarde as cartas. Se quiser, deixe uma frase para levar com você.' },
];
/** No baralho físico, embaralhar inclui tirar as cartas e registrar cada uma. */
export const EMBARALHAR_NO_MEU_BARALHO = 'Embaralhe o seu baralho com a pergunta em mente e tire as cartas. Depois, toque em cada lugar da mesa e registre a carta que saiu nele.';

export const SOBRE_A_PERGUNTA = 'Perguntas de sim ou não, como "vai dar certo?", fecham a conversa. Experimente "o que preciso enxergar?" no lugar. É só uma sugestão.';
export const IDEIAS_DE_PERGUNTA: readonly string[] = [
  'O que preciso enxergar sobre…',
  'O que está em jogo para mim em…',
  'Como posso cuidar de…',
  'O que me ajuda a escolher entre…',
  'O que ainda não estou vendo em…',
];

export const etapaDoRitual = (id: EtapaDoRitual): Etapa => ETAPAS_DO_RITUAL.find(etapa => etapa.id === id)!;
export const numeroDaEtapa = (id: EtapaDoRitual): number => ETAPAS_DO_RITUAL.findIndex(etapa => etapa.id === id) + 1;

/** Em que passo a mesa está: embaralhar até a última carta ir para a mesa, abrir enquanto houver carta fechada, depois interpretar. */
export function etapaNaMesa(leitura: Leitura): EtapaDoRitual | null {
  if (!leitura.ritual || leitura.estado !== 'aberta') return null;
  const faltaPosicao = leitura.tiragem.posicoes.some(posicao => !leitura.mesa.some(item => item.posicao === posicao.id));
  if (faltaPosicao) return 'embaralhar';
  return leitura.mesa.some(item => !item.virada) ? 'abrir' : 'interpretar';
}
