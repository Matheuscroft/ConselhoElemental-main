/**
 * As atividades de cada tipo de arte (ADR-022, fase 5; Matheus, 19/12/2026). A pessoa escolhe o que está fazendo ("aquecimento
 * vocal", "compor") e a atividade já diz o tipo de sessão, que diz para onde vão os 30% de fora de Fogo (`pontos.ts`). Ninguém
 * escolhe área na sessão. O id da atividade fica na sessão, para o histórico; mudar o nome aqui não muda o que já foi feito.
 * Puro: só constantes.
 */
import { tipoDe, type GrupoDeArte, type TipoDeSessao } from './tipos';

export interface Atividade { id: string; nome: string; tipo: TipoDeSessao }

const a = (id: string, nome: string, tipo: TipoDeSessao): Atividade => ({ id, nome, tipo });

const INSTRUMENTO = [
  a('escalas', 'Escalas e técnica', 'pratica'), a('repertorio', 'Repertório', 'pratica'), a('leitura', 'Leitura e teoria', 'estudo'),
  a('percepcao', 'Percepção e ouvido', 'estudo'), a('composicao', 'Composição', 'criacao'), a('improviso', 'Improviso', 'criacao'), a('ensaio', 'Ensaio', 'ensaio'),
];
const CANTO = [
  a('aquecimento-vocal', 'Aquecimento vocal', 'pratica'), a('tecnica-vocal', 'Técnica vocal', 'pratica'), a('repertorio', 'Repertório', 'pratica'),
  a('percepcao', 'Teoria e percepção', 'estudo'), a('composicao', 'Composição', 'criacao'), a('improviso', 'Improviso', 'criacao'), a('ensaio', 'Ensaio', 'ensaio'),
];
const DANCA = [
  a('aquecimento', 'Aquecimento e condicionamento', 'pratica'), a('tecnica', 'Técnica e passos', 'pratica'), a('coreografia', 'Coreografia aprendida', 'pratica'),
  a('estilos', 'História e estilos', 'estudo'), a('criacao-coreografica', 'Criação coreográfica', 'criacao'), a('improviso', 'Improviso', 'criacao'), a('ensaio', 'Ensaio', 'ensaio'),
];
const TEATRO = [
  a('corpo-voz', 'Corpo e voz', 'pratica'), a('decorar', 'Decorar texto', 'pratica'), a('personagem', 'Estudo de texto e personagem', 'estudo'),
  a('improviso', 'Improviso', 'criacao'), a('escrita-cena', 'Escrita de cena', 'criacao'), a('ensaio', 'Ensaio', 'ensaio'),
];
const CIRCO = [
  a('aparelho', 'Técnica do aparelho', 'pratica'), a('condicionamento', 'Condicionamento', 'pratica'), a('estudo', 'Estudo de números', 'estudo'),
  a('criacao-numero', 'Criação de número', 'criacao'), a('ensaio', 'Ensaio', 'ensaio'),
];
const STAND_UP = [
  a('ensaio-texto', 'Passar o texto', 'pratica'), a('estudo', 'Estudo de comediantes', 'estudo'), a('escrita-material', 'Escrita de material', 'criacao'),
  a('improviso', 'Improviso', 'criacao'), a('ensaio', 'Ensaio', 'ensaio'),
];
const DESENHO = [
  a('traco', 'Estudo de traço e croqui', 'pratica'), a('referencia', 'Cópia de referência', 'pratica'), a('teoria', 'Perspectiva, anatomia e cor', 'estudo'),
  a('obra-autoral', 'Obra autoral', 'criacao'), a('esboco-livre', 'Esboço livre', 'criacao'), a('preparar-mostra', 'Preparar mostra', 'ensaio'),
];
const MATERIAIS = [
  a('tecnica', 'Técnica e acabamento', 'pratica'), a('preparo', 'Preparo do material', 'pratica'), a('estudo', 'Estudo de técnicas', 'estudo'),
  a('peca-autoral', 'Peça autoral', 'criacao'), a('preparar-mostra', 'Preparar mostra', 'ensaio'),
];
const IMAGEM = [
  a('exercicio', 'Exercício de técnica', 'pratica'), a('edicao', 'Edição e tratamento', 'pratica'), a('linguagem', 'Estudo de luz e linguagem', 'estudo'),
  a('projeto-autoral', 'Projeto autoral', 'criacao'), a('preparar-mostra', 'Preparar exposição ou estreia', 'ensaio'),
];
const ESCRITA = [
  a('exercicio', 'Exercício de escrita', 'pratica'), a('revisao', 'Revisão', 'pratica'), a('estudo', 'Leitura de estudo e técnica', 'estudo'),
  a('texto-autoral', 'Texto autoral', 'criacao'), a('ensaio-leitura', 'Ensaio de leitura', 'ensaio'),
];

const POR_TIPO: Record<string, readonly Atividade[]> = {
  instrumento: INSTRUMENTO, canto: CANTO, danca: DANCA, teatro: TEATRO, circo: CIRCO, 'stand-up': STAND_UP,
  desenho: DESENHO, pintura: DESENHO, escultura: MATERIAIS, ceramica: MATERIAIS, artesanato: MATERIAIS,
};
const POR_GRUPO: Record<GrupoDeArte, readonly Atividade[]> = { musica: INSTRUMENTO, cenicas: TEATRO, visuais: DESENHO, imagem: IMAGEM, escrita: ESCRITA };

/** As atividades de uma arte, pelo tipo dela; um tipo sem lista própria usa a do grupo. */
export function atividadesDe(tipo: string): readonly Atividade[] {
  return POR_TIPO[tipo] ?? POR_GRUPO[tipoDe(tipo).grupo];
}

export const atividadeDe = (tipo: string, id: string | undefined): Atividade | undefined => id ? atividadesDe(tipo).find(atividade => atividade.id === id) : undefined;
