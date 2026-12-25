/**
 * As palavras de cada arte (ADR-022, 25/12/2026): quem pinta tem quadros e mostras; quem escreve, poemas e publicações. Só muda o que
 * a tela diz: a situação, as abas e os registros guardados continuam os mesmos. Puro.
 */
import { SITUACOES_DA_OBRA, tipoDe, type SituacaoDaObra } from './tipos';

export interface Palavras {
  /** O nome da aba das obras. */ obras: string;
  /** O rótulo do campo de uma obra nova. */ nova: string;
  exemplo: string;
  /** O nome da aba dos eventos. */ palco: string;
  /** O nome da aba das ideias. */ caderno: string;
}
const p = (obras: string, nova: string, exemplo: string, palco = 'Palco', caderno = 'Caderno'): Palavras => ({ obras, nova, exemplo, palco, caderno });

const DO_TIPO: Readonly<Record<string, Palavras>> = {
  instrumento: p('Repertório', 'Nova música', 'Asa Branca'),
  canto: p('Repertório', 'Nova música', 'Carinhoso'),
  teatro: p('Cenas', 'Nova cena ou peça', 'Cena da varanda'),
  danca: p('Danças', 'Nova coreografia', 'Solo de fim de ano'),
  circo: p('Números', 'Novo número', 'Malabares com cinco bolas'),
  'stand-up': p('Textos', 'Novo texto', 'A fila do mercado'),
  desenho: p('Desenhos', 'Novo desenho', 'Mãos da minha avó', 'Mostras'),
  pintura: p('Quadros', 'Novo quadro', 'Natureza-morta com caju', 'Mostras'),
  escultura: p('Esculturas', 'Nova escultura', 'Busto em argila', 'Mostras'),
  ceramica: p('Peças', 'Nova peça', 'Jogo de xícaras', 'Mostras'),
  artesanato: p('Peças', 'Nova peça', 'Manta de crochê', 'Mostras'),
  fotografia: p('Séries', 'Nova série ou foto', 'Janelas do bairro', 'Mostras'),
  audiovisual: p('Vídeos', 'Novo vídeo', 'Curta da feira', 'Exibições'),
  poesia: p('Poemas', 'Novo poema', 'Poema da chuva', 'Publicações', 'Rascunhos'),
  ficcao: p('Histórias', 'Nova história', 'O farol apagado', 'Publicações', 'Rascunhos'),
  roteiro: p('Roteiros', 'Novo roteiro', 'Piloto da série', 'Publicações', 'Rascunhos'),
  letra: p('Letras', 'Nova letra', 'Refrão da estrada', 'Publicações', 'Rascunhos'),
};
export const palavrasDe = (tipo: string): Palavras => DO_TIPO[tipoDe(tipo).id];

const FAZER: Readonly<Record<SituacaoDaObra, string>> = { quero: 'Quero fazer', aprendendo: 'Fazendo', pronto: 'Terminei', repertorio: 'Já mostrei', aposentado: 'Guardei' };
const ESCREVER: Readonly<Record<SituacaoDaObra, string>> = { quero: 'Quero escrever', aprendendo: 'Escrevendo', pronto: 'Terminei', repertorio: 'Publiquei', aposentado: 'Na gaveta' };

/** As situações da obra com as palavras da arte, na ordem de sempre. */
export function situacoesDe(tipo: string): { id: SituacaoDaObra; nome: string }[] {
  const { grupo } = tipoDe(tipo), nomes = grupo === 'visuais' || grupo === 'imagem' ? FAZER : grupo === 'escrita' ? ESCREVER : null;
  return SITUACOES_DA_OBRA.map(item => ({ id: item.id, nome: nomes?.[item.id] ?? item.nome }));
}
export const nomeDaSituacao = (tipo: string, situacao: SituacaoDaObra): string => situacoesDe(tipo).find(item => item.id === situacao)?.nome ?? '';
