/**
 * Os sete chakras (ADR-017). Textos em rascunho, em revisão por Matheus. O elemento é só o da tradição: não muda a área
 * nem o elemento de nada no app. Este arquivo é carregado só pela página `/chakras`.
 */
export const IDS_DOS_CHAKRAS = ['raiz', 'sacral', 'plexo', 'cardiaco', 'laringeo', 'frontal', 'coronario'] as const;
export type ChakraId = typeof IDS_DOS_CHAKRAS[number];

export interface Chakra {
  id: ChakraId;
  nome: string;
  sanscrito: string;
  tema: string;
  elemento: string;
  /** A cor do arco-íris, leitura ocidental moderna, clareada para ler sobre o azul-marinho. */
  cor: string;
  /** Como pode aparecer. Descrições próprias: as frases da leitura não aparecem aqui, para não dirigir a resposta. */
  falta: string;
  equilibrio: string;
  excesso: string;
}

/** Da raiz para o alto: a ordem também desempata o foco. */
export const CHAKRAS: readonly Chakra[] = [
  { id: 'raiz', nome: 'Raiz', sanscrito: 'Muladhara', tema: 'segurança', elemento: 'Terra', cor: '#f2766b',
    falta: 'Insegurança com o básico e a sensação de não ter onde se apoiar.',
    equilibrio: 'Presença e confiança no cotidiano.',
    excesso: 'Apego ao conhecido e dificuldade de soltar.' },
  { id: 'sacral', nome: 'Sacral', sanscrito: 'Svadhisthana', tema: 'prazer e emoção', elemento: 'Água', cor: '#f5a04c',
    falta: 'Dias sem gosto e emoções guardadas à distância.',
    equilibrio: 'Sentir, aproveitar e deixar passar.',
    excesso: 'Busca de estímulo atrás de estímulo.' },
  { id: 'plexo', nome: 'Plexo solar', sanscrito: 'Manipura', tema: 'vontade', elemento: 'Fogo', cor: '#f0cf4f',
    falta: 'Hesitação e a impressão de não dar conta.',
    equilibrio: 'Firmeza para escolher e agir.',
    excesso: 'Pressa de controlar e pouca paciência.' },
  { id: 'cardiaco', nome: 'Cardíaco', sanscrito: 'Anahata', tema: 'vínculos', elemento: 'Ar', cor: '#72cf8b',
    falta: 'Distância, guarda alta e dificuldade de receber.',
    equilibrio: 'Afeto que vai e volta, com limites.',
    excesso: 'Entrega sem sobrar espaço para si.' },
  { id: 'laringeo', nome: 'Laríngeo', sanscrito: 'Vishuddha', tema: 'expressão', elemento: 'Éter', cor: '#5cc4e8',
    falta: 'Palavras presas e medo de como vão soar.',
    equilibrio: 'Dizer e escutar na mesma medida.',
    excesso: 'Falar por cima e preencher todo silêncio.' },
  { id: 'frontal', nome: 'Frontal', sanscrito: 'Ajna', tema: 'clareza', elemento: 'Mente', cor: '#96a2f5',
    falta: 'Confusão e dificuldade de separar o que importa.',
    equilibrio: 'Visão clara e escuta da própria percepção.',
    excesso: 'Pensamento que gira sem chegar a lugar.' },
  { id: 'coronario', nome: 'Coronário', sanscrito: 'Sahasrara', tema: 'sentido', elemento: 'Além dos elementos', cor: '#c99bf0',
    falta: 'Rotina vazia e sem um porquê.',
    equilibrio: 'Pertencer a algo maior sem sair do chão.',
    excesso: 'Morar nas ideias e adiar o que é concreto.' },
];

export const chakraPorId = (id: string): Chakra | undefined => CHAKRAS.find(item => item.id === id);

/** O gesto do foco (rascunho, ADR-017). */
export const GESTOS: Record<ChakraId, { recolhido: string; intenso: string }> = {
  raiz: { recolhido: 'Arrume um canto da casa e fique dois minutos sentindo os pés no chão.', intenso: 'Mude uma coisa pequena: outro caminho, outro horário.' },
  sacral: { recolhido: 'Faça dez minutos de algo só porque é gostoso.', intenso: 'Espere dez minutos antes de atender a um impulso e note o que ele pedia.' },
  plexo: { recolhido: 'Escolha uma tarefa pequena e termine hoje.', intenso: 'Deixe uma coisa ser feita do jeito de outra pessoa.' },
  cardiaco: { recolhido: 'Mande uma mensagem para alguém de quem você sente falta.', intenso: 'Diga um não gentil ou peça ajuda em uma coisa.' },
  laringeo: { recolhido: 'Escreva o que ficou sem dizer. Enviar é opcional.', intenso: 'Numa conversa, faça uma pergunta e ouça até o fim.' },
  frontal: { recolhido: 'Escreva em uma frase o que mais importa hoje.', intenso: 'Anote o pensamento que se repete e caminhe um pouco sem o celular.' },
  coronario: { recolhido: 'Fique cinco minutos em silêncio, olhando o céu ou uma planta.', intenso: 'Resolva uma pendência prática que você vem adiando.' },
};
