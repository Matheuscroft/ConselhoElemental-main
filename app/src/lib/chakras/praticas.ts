/**
 * As práticas dos chakras (ADR-017, fase 2). Ritmos e durações aprovados por Matheus em 16/12/2026; os textos são
 * rascunho. Nada daqui retém o ar, acelera a respiração ou promete efeito. Os pontos são os do Altar (`lib/altar/pontos.ts`). Puro.
 */
import { IDS_DOS_CHAKRAS, type ChakraId } from './chakras';

export const RITMOS = [
  { id: 'suave', nome: 'Suave', inspirar: 4, soltar: 4 },
  { id: 'longo', nome: 'Longo', inspirar: 4, soltar: 6 },
] as const;
export type Ritmo = typeof RITMOS[number];

export const MINUTOS_DA_RESPIRACAO = [2, 3, 5] as const;
export const MINUTOS_DA_MEDITACAO = [3, 5, 10] as const;

/** A sessão termina num ciclo inteiro: nunca no meio de uma inspiração. Em segundos. */
export const duracaoDaRespiracao = (ritmo: Ritmo, minutos: number) =>
  Math.ceil(minutos * 60 / (ritmo.inspirar + ritmo.soltar)) * (ritmo.inspirar + ritmo.soltar);

export function faseDaRespiracao(ritmo: Ritmo, segundos: number): { fase: 'inspirar' | 'soltar'; resta: number } {
  const ponto = segundos % (ritmo.inspirar + ritmo.soltar);
  return ponto < ritmo.inspirar ? { fase: 'inspirar', resta: Math.ceil(ritmo.inspirar - ponto) }
    : { fase: 'soltar', resta: Math.ceil(ritmo.inspirar + ritmo.soltar - ponto) };
}

const CHEGADA = 'Sente-se de um jeito confortável. Os olhos podem ficar fechados ou pousados num ponto.';
const SAIDA = 'Deixe a atenção voltar ao lugar onde você está. Mova as mãos e os pés no seu tempo.';

/** Meditação por texto: o tema de cada um, sem dizer o que a pessoa deve sentir. */
const MIOLO: Record<ChakraId, readonly string[]> = {
  raiz: ['Note onde o corpo se apoia: os pés, o assento, o encosto.', 'Deixe o peso descer para o apoio, sem forçar.', 'Lembre de uma coisa no seu dia que é firme.', 'Se vier uma preocupação, dê um nome a ela e volte ao apoio.'],
  sacral: ['Repare no que está agradável agora, mesmo que seja pequeno.', 'Deixe o ar entrar e sair no ritmo que ele quiser.', 'Se houver uma emoção por perto, note sem precisar mudar.', 'Lembre de algo que te deu gosto há pouco.'],
  plexo: ['Perceba a postura e deixe-a um pouco mais ereta, sem dureza.', 'Lembre de algo que você decidiu e fez.', 'Pense num próximo passo pequeno. Só um.', 'O que não depende de você pode ficar onde está.'],
  cardiaco: ['Traga à mente alguém de quem você gosta.', 'Deseje a essa pessoa um dia bom, com as suas palavras.', 'Agora deseje o mesmo para você.', 'Se vier distância ou mágoa, note e não se apresse.'],
  laringeo: ['Solte o maxilar e os ombros.', 'Escute os sons ao redor, um de cada vez.', 'Pergunte a si: o que eu quero dizer e ainda não disse?', 'Não precisa responder agora, nem contar a ninguém.'],
  frontal: ['Deixe os pensamentos passarem sem seguir nenhum.', 'Quando perceber que foi atrás de um, volte ao ar entrando e saindo.', 'Pergunte a si: o que importa hoje?', 'Fique com a primeira resposta por alguns instantes.'],
  coronario: ['Fique em silêncio e apenas perceba que está aqui.', 'Lembre de algo maior que o seu dia: o céu, uma árvore, quem veio antes.', 'Note o que liga você a isso.', 'Não precisa concluir nada.'],
};

export const roteiroDaMeditacao = (chakra: ChakraId): readonly string[] => [CHEGADA, ...MIOLO[chakra], SAIDA];

/** A linha do roteiro num instante; o tempo é dividido por igual. */
export const linhaDaMeditacao = (total: number, linhas: number, segundos: number) => Math.min(linhas - 1, Math.floor(segundos / (total / linhas)));

/** Poses que já existem no catálogo do Treinos, que continua dono dos cuidados e do nível. */
export const POSES: Record<ChakraId, readonly string[]> = {
  raiz: ['tadasana', 'malasana'],
  sacral: ['baddha-konasana', 'eka-pada-rajakapotasana'],
  plexo: ['navasana', 'kumbhakasana'],
  cardiaco: ['ustrasana', 'salamba-bhujangasana'],
  laringeo: ['matsyasana', 'setu-bandhasana'],
  frontal: ['balasana'],
  coronario: ['sukhasana', 'savasana'],
};

export const PRATICAS = { respiracao: 'Respiração', meditacao: 'Meditação' } as const;
export type TipoDePratica = keyof typeof PRATICAS;

/** Registro opcional de uma prática: mora na lista das leituras, marcado por `tipo`. */
export interface PraticaDosChakras {
  id: string;
  tipo: 'pratica';
  /** Dia local, AAAA-MM-DD. */
  dia: string;
  feitaEm: string;
  chakra: ChakraId;
  pratica: TipoDePratica;
  minutos: number;
}

const ehPratica = (item: unknown): item is PraticaDosChakras => {
  const p = item as Partial<PraticaDosChakras> | null;
  return !!p && typeof p === 'object' && p.tipo === 'pratica' && typeof p.id === 'string' && typeof p.dia === 'string' && typeof p.feitaEm === 'string'
    && (IDS_DOS_CHAKRAS as readonly string[]).includes(p.chakra as string) && Object.hasOwn(PRATICAS, p.pratica as string) && typeof p.minutos === 'number' && p.minutos > 0;
};

/** Da mais nova à mais antiga; o que não é uma prática fica de fora, sem ser apagado. */
export const lerPraticasDosChakras = (guardado: unknown): PraticaDosChakras[] =>
  (Array.isArray(guardado) ? guardado.filter(ehPratica) : []).sort((a, b) => b.feitaEm.localeCompare(a.feitaEm));

/** O ciclo comum que "Colocar nos Ciclos" cria: este campo é como o módulo o reconhece depois. */
export const refDoCiclo = (chakra: ChakraId) => `chakra:${chakra}`;
