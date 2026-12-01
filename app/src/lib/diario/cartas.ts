import type { CapituloId, VozId } from './ids.ts';

export interface CartaDoConselho {
  readonly numero: 1 | 2 | 3 | 4 | 5;
  readonly capitulo: CapituloId;
  readonly voz: VozId;
  readonly linhas: readonly string[];
  readonly assinatura: string;
}

/** Uma carta por capítulo selado. O texto é o aprovado no briefing; este módulo só o guarda. */
export const CARTAS: readonly CartaDoConselho[] = [
  { numero: 1, capitulo: 'despertar', voz: 'agua', assinatura: 'Água, pelo Conselho', linhas: [
    'Você chegou, e isso já conta.',
    'Aqui ninguém cobra pressa. O Conselho escuta antes de pedir.',
    'Você escolheu suas áreas: é por elas que vamos caminhar.',
    'Quando quiser, faça uma coisa pequena. Estaremos olhando.',
  ] },
  { numero: 2, capitulo: 'ritual', voz: 'fogo', assinatura: 'Fogo, pelo Conselho', linhas: [
    'Você fez. Não planejou, não prometeu: fez.',
    'Cada encargo concluído vira força do seu elemento, e essa força não some.',
    'Você já acendeu duas forças. O Pilares mostra o equilíbrio delas.',
    'Agora, repita. É aí que a chama pega.',
  ] },
  { numero: 3, capitulo: 'ciclo', voz: 'terra', assinatura: 'Terra, pelo Conselho', linhas: [
    'Três dias seguidos. É assim que se constrói.',
    'Um ciclo não precisa ser grande; precisa voltar.',
    'O Temporal guarda sua semana inteira: o que vem e o que já foi.',
    'Siga no seu ritmo. A pedra não corre e mesmo assim chega.',
  ] },
  { numero: 4, capitulo: 'trilha', voz: 'ar', assinatura: 'Ar, pelo Conselho', linhas: [
    'Você dividiu um objetivo em passos e deu o primeiro.',
    'Esse é o segredo das trilhas: o grande fica pequeno.',
    'O que ainda não tem lugar fica na Forja, sem se perder.',
    'Olhe o caminho de vez em quando. Ele já está desenhado.',
  ] },
  { numero: 5, capitulo: 'grimorio', voz: 'conselho', assinatura: 'O Conselho', linhas: [
    'Terra: você aprendeu a voltar.',
    'Fogo: você aprendeu a fazer.',
    'Água: você aprendeu a cuidar sem se cobrar.',
    'Ar: você aprendeu a ver o caminho.',
    'O Diário fica com você. Algumas páginas do Grimório ainda estão perdidas.',
  ] },
];
