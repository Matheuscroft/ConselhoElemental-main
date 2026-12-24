/**
 * O catálogo de práticas do Altar (ADR-031; levantamento, seção 16). Tudo é Água; `sobre` diz o outro elemento quando a prática é
 * sobre ele. `quem` diz o que se faz sozinho e o que se recebe ou pede orientação: esses só se registram, sem passo a passo.
 * Textos em rascunho. Nada retém ou acelera a respiração, nada se ingere, nada promete efeito. Puro.
 */
import type { ElementId } from '@/types';

export type QuemFaz = 'sozinho' | 'orientacao' | 'recebida' | 'comunidade';
export const QUEM_FAZ: Record<QuemFaz, string> = { sozinho: 'Dá para fazer sozinho', orientacao: 'Pede orientação', recebida: 'Recebida de quem pode dar', comunidade: 'Feita em comunidade' };

export type GrupoDePratica = 'palavra' | 'quietude' | 'corpo' | 'natureza' | 'simbolo' | 'encontro';
export const GRUPOS_DE_PRATICA: readonly { id: GrupoDePratica; nome: string }[] = [
  { id: 'palavra', nome: 'Palavra' }, { id: 'quietude', nome: 'Quietude' }, { id: 'corpo', nome: 'Corpo e energia' },
  { id: 'natureza', nome: 'Natureza e casa' }, { id: 'simbolo', nome: 'Símbolo e intenção' }, { id: 'encontro', nome: 'Encontro' },
];

export interface Pratica { id: string; nome: string; descricao: string; grupo: GrupoDePratica; quem: QuemFaz; sobre?: readonly ElementId[]; aviso?: string; /** Não pede nem conta minutos: no Sol, mais tempo não pode valer mais. */ semTempo?: true }

const CHAMA = 'Vela longe de tecido, criança e bicho, e nunca acesa sem você por perto.';
const SOL = 'Nunca olhe direto para o Sol: isso pode ferir a vista para sempre. Proteja a pele e evite o Sol forte, das 10 às 16 horas.';
const ERVA = 'Confira se a planta é segura para a sua pele. Nada aqui é para beber ou comer.';

export const PRATICAS_DO_ALTAR: readonly Pratica[] = [
  { id: 'oracao', nome: 'Oração', descricao: 'Prece, novena ou terço, com as suas palavras ou as da sua tradição.', grupo: 'palavra', quem: 'sozinho' },
  { id: 'bencao', nome: 'Bênção', descricao: 'Abençoar ou consagrar alguém, algo ou um lugar.', grupo: 'palavra', quem: 'sozinho' },
  { id: 'mantra', nome: 'Mantra', descricao: 'Repetir um som ou um nome sagrado.', grupo: 'palavra', quem: 'sozinho' },
  { id: 'gratidao', nome: 'Gratidão', descricao: 'Dizer ou escrever o que se agradece hoje.', grupo: 'palavra', quem: 'sozinho' },
  { id: 'afirmacao', nome: 'Afirmação', descricao: 'Uma frase dita a si, com atenção.', grupo: 'palavra', quem: 'sozinho' },
  { id: 'sombra', nome: 'Escrita de sombra', descricao: 'Escrever sobre algo seu que você costuma evitar.', grupo: 'palavra', quem: 'sozinho', aviso: 'Não é terapia. Vá até onde for confortável e pare quando quiser.' },

  { id: 'meditacao', nome: 'Meditação', descricao: 'Sentar em silêncio e voltar a atenção com gentileza.', grupo: 'quietude', quem: 'sozinho' },
  { id: 'visualizacao', nome: 'Visualização', descricao: 'Imaginar com emoção. Vale imagem, som, sensação ou palavra.', grupo: 'quietude', quem: 'sozinho' },
  { id: 'trataka', nome: 'Trataka', descricao: 'Pousar o olhar na chama de uma vela e, depois, fechar os olhos.', grupo: 'quietude', quem: 'sozinho', sobre: ['fogo'], aviso: `${CHAMA} Pisque à vontade e pare se arder. Quem tem epilepsia ou problema de vista deve falar antes com um médico.` },
  { id: 'nidra', nome: 'Yoga nidra', descricao: 'Descanso guiado, deitado, entre a vigília e o sono.', grupo: 'quietude', quem: 'sozinho' },
  { id: 'contemplar-agua', nome: 'Contemplar a água', descricao: 'Mar, rio, chuva ou um copo: olhar e escutar.', grupo: 'quietude', quem: 'sozinho' },

  { id: 'respiracao', nome: 'Respiração', descricao: 'Ritmo suave, sem prender o ar.', grupo: 'corpo', quem: 'sozinho', sobre: ['ar'], aviso: 'Se der tontura ou desconforto, pare e respire como quiser.' },
  { id: 'aterramento', nome: 'Aterramento', descricao: 'Pés ou mãos na terra, sentindo o peso do corpo.', grupo: 'corpo', quem: 'sozinho', sobre: ['terra'] },
  { id: 'mudra', nome: 'Mudra', descricao: 'Um gesto das mãos, sustentado com atenção.', grupo: 'corpo', quem: 'sozinho' },
  { id: 'energia-maos', nome: 'Energia nas mãos', descricao: 'Aproximar e afastar as palmas e notar o que se sente: qi, chi, ki, prana ou mana.', grupo: 'corpo', quem: 'sozinho' },
  { id: 'qigong', nome: 'Qigong', descricao: 'Movimentos lentos com respiração e atenção.', grupo: 'corpo', quem: 'sozinho' },
  { id: 'danca', nome: 'Dança ou tambor', descricao: 'Mover-se ou tocar até o corpo soltar.', grupo: 'corpo', quem: 'sozinho' },

  { id: 'banho-ervas', nome: 'Banho de ervas', descricao: 'Usar a erva na água, com uma intenção.', grupo: 'natureza', quem: 'sozinho', aviso: ERVA },
  { id: 'defumacao', nome: 'Defumação ou incenso', descricao: 'Passar a fumaça pela casa ou pelo corpo.', grupo: 'natureza', quem: 'sozinho', aviso: 'Janela aberta. Evite perto de bebês, bichos e de quem tem asma.' },
  { id: 'sache', nome: 'Sachê de ervas', descricao: 'Guardar ervas num saquinho, com uma intenção.', grupo: 'natureza', quem: 'sozinho', aviso: ERVA },
  { id: 'cristais', nome: 'Cristais', descricao: 'Segurar ou dispor uma pedra como foco.', grupo: 'natureza', quem: 'sozinho', aviso: 'Não ponha pedra na água de beber.' },
  { id: 'oferenda', nome: 'Oferenda no altar da casa', descricao: 'Flor, água, luz ou alimento, em agradecimento.', grupo: 'natureza', quem: 'sozinho' },
  { id: 'antepassados', nome: 'Memória de quem veio antes', descricao: 'Uma foto, uma luz, uma lembrança.', grupo: 'natureza', quem: 'sozinho' },
  { id: 'festa-do-ano', nome: 'Roda do ano ou Lua', descricao: 'Celebrar a estação, uma data santa ou a fase da Lua.', grupo: 'natureza', quem: 'sozinho' },
  { id: 'saudar-sol', nome: 'Saudar o Sol', descricao: 'Receber a luz ao amanhecer ou ao entardecer, com uma palavra, um gesto ou silêncio.', grupo: 'natureza', quem: 'sozinho', sobre: ['fogo'], aviso: SOL, semTempo: true },
  { id: 'banho-sol', nome: 'Banho de sol', descricao: 'Deixar o Sol manso tocar a pele, com uma intenção: aquecer, agradecer, renovar.', grupo: 'natureza', quem: 'sozinho', sobre: ['fogo'], aviso: SOL, semTempo: true },
  { id: 'caminhada', nome: 'Caminhada ou peregrinação', descricao: 'Andar com uma intenção, também num labirinto.', grupo: 'natureza', quem: 'sozinho' },

  { id: 'vela', nome: 'Vela com intenção', descricao: 'Acender uma vela por alguém ou por algo.', grupo: 'simbolo', quem: 'sozinho', aviso: CHAMA },
  { id: 'sigilo', nome: 'Sigilo, yantra ou mandala', descricao: 'Desenhar ou contemplar um símbolo.', grupo: 'simbolo', quem: 'sozinho' },
  { id: 'quadro', nome: 'Quadro de visão', descricao: 'Juntar imagens do que se quer cultivar.', grupo: 'simbolo', quem: 'sozinho' },
  { id: 'nos', nome: 'Magia dos nós', descricao: 'Atar ou desatar uma intenção num fio.', grupo: 'simbolo', quem: 'sozinho' },
  { id: 'circulo', nome: 'Círculo ou limpeza do espaço', descricao: 'Abrir, proteger ou limpar um lugar.', grupo: 'simbolo', quem: 'sozinho' },

  { id: 'passe', nome: 'Passe, johrei, Reiki ou shaktipat', descricao: 'Anotar o que você recebeu.', grupo: 'encontro', quem: 'recebida' },
  { id: 'celebracao', nome: 'Missa, culto, gira ou cerimônia', descricao: 'Anotar a celebração de que você participou.', grupo: 'encontro', quem: 'comunidade' },
  { id: 'transe', nome: 'Jornada ou transe', descricao: 'Anotar uma prática conduzida por alguém experiente.', grupo: 'encontro', quem: 'orientacao' },
];

/** Onde a parte de Água cai, dentro de Espiritualidade. O grupo decide; as exceções vêm antes. */
const SUBAREA_DO_GRUPO: Record<GrupoDePratica, string> = { palavra: 'oracao', quietude: 'meditacao', corpo: 'meditacao', natureza: 'ritual', simbolo: 'magia', encontro: 'ritual' };
const SUBAREA_PROPRIA: Readonly<Record<string, string>> = { sombra: 'autoconhecimento', danca: 'ritual', 'banho-ervas': 'magia', defumacao: 'magia', sache: 'magia', cristais: 'magia', circulo: 'ritual' };
export const subareaDaPratica = (pratica: Pratica) => `sub-espiritualidade-${SUBAREA_PROPRIA[pratica.id] ?? SUBAREA_DO_GRUPO[pratica.grupo]}`;

export const praticaPorId = (id: string | undefined) => PRATICAS_DO_ALTAR.find(pratica => pratica.id === id);
export const elementosDaPratica = (pratica: Pratica): ElementId[] => ['agua', ...(pratica.sobre ?? [])];

/** O ciclo de uma prática que não conta tempo: o cartão dele não tem cronômetro. */
export const cicloSemTempo = (habit: { sourceModule?: string; sourceRefId?: string | null }): boolean =>
  habit.sourceModule === 'modulo_altar' && !!habit.sourceRefId?.startsWith('pratica:') && !!praticaPorId(habit.sourceRefId.slice('pratica:'.length))?.semTempo;
