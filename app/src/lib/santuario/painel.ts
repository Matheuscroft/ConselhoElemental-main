/**
 * O painel do Santuário: cartões que a pessoa põe onde quer e redimensiona, como os widgets de um celular.
 * A grade tem 2 colunas e quantas linhas precisar; cada cartão tem uma célula (coluna e linha) e ocupa 1 ou 2 colunas por 1 ou 2 linhas.
 * Puro: lê o que foi gravado em `user.painelSantuario` (sem confiar nele) e devolve o próximo estado.
 * Quando um cartão toma o lugar de outro, o outro desce; depois todos sobem até encostar (sem buraco vertical).
 */
export type TamanhoCartao = '1x1' | '2x1' | '1x2' | '2x2';
import { NOME_DA_BOTICA } from '@/lib/botica/nome';
export type CartaoId = 'botica' | 'treino' | 'hidratacao' | 'leitura' | 'mare' | 'oficio' | 'repouso' | 'alimentacao' | 'idiomas' | 'oraculo' | 'metas' | 'astrolabio' | 'cofre' | 'chakras' | 'liceu' | 'lacos' | 'enfermaria' | 'ciclo' | 'onda' | 'atelie' | 'morada' | 'espelho' | 'arcadia' | 'listas' | 'jardim' | 'bestiario' | 'altar' | 'sopro';

export const COLUNAS = 2;

export interface TamanhoInfo { valor: TamanhoCartao; rotulo: string; colunas: 1 | 2; linhas: 1 | 2 }
export const TAMANHOS: ReadonlyArray<TamanhoInfo> = [
  { valor: '1x1', rotulo: 'Pequeno', colunas: 1, linhas: 1 },
  { valor: '2x1', rotulo: 'Largo', colunas: 2, linhas: 1 },
  { valor: '1x2', rotulo: 'Alto', colunas: 1, linhas: 2 },
  { valor: '2x2', rotulo: 'Grande', colunas: 2, linhas: 2 },
];

export interface CartaoInfo { id: CartaoId; titulo: string; tamanhos: ReadonlyArray<TamanhoCartao>; padrao: TamanhoCartao; /** Coluna no painel de quem nunca mexeu. */ colunaPadrao?: 0 | 1 }
export const CARTOES: ReadonlyArray<CartaoInfo> = [
  // Ordem de quem nunca mexeu: o cuidado do dia em cima (doses, corpo, comida, sono, sentir, saúde e laços), depois estudo, trabalho e arte, e o céu por último.
  { id: 'botica', titulo: NOME_DA_BOTICA, tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '2x1' },
  { id: 'treino', titulo: 'Treinos', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1' },
  { id: 'hidratacao', titulo: 'Hidratação', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 1 },
  { id: 'alimentacao', titulo: 'Caldeirão', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '2x1' },
  { id: 'repouso', titulo: 'Repouso', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1' },
  { id: 'mare', titulo: 'Maré', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 1 },
  { id: 'enfermaria', titulo: 'Enfermaria', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 0 },
  { id: 'lacos', titulo: 'Laços', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 1 },
  { id: 'leitura', titulo: 'Leitura', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '2x1' },
  { id: 'idiomas', titulo: 'Idiomas', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '2x1' },
  { id: 'oficio', titulo: 'Ofício', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1' },
  { id: 'liceu', titulo: 'Liceu', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 1 },
  { id: 'atelie', titulo: 'Ateliê', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 0 },
  { id: 'morada', titulo: 'Morada', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 1 },
  { id: 'espelho', titulo: 'Espelho', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 0 },
  { id: 'arcadia', titulo: 'Arcádia', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 1 },
  { id: 'listas', titulo: 'Listas', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 0 },
  { id: 'jardim', titulo: 'Jardim', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 1 },
  { id: 'bestiario', titulo: 'Bestiário', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 0 },
  { id: 'astrolabio', titulo: 'Astrolábio', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 0 },
  { id: 'metas', titulo: 'Metas do céu', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '2x1' },
  { id: 'oraculo', titulo: 'Oráculo', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '2x1' },
  { id: 'cofre', titulo: 'Cofre', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1' },
  { id: 'chakras', titulo: 'Chakras', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 1 },
  { id: 'altar', titulo: 'Altar', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 0 },
];

/** Não vêm no painel padrão nem entram sozinhos. O ciclo e a onda só se oferecem a quem os ligou; o Sopro se oferece a todos, em Organizar. */
export const CARTOES_A_PEDIR: ReadonlyArray<CartaoInfo> = [
  { id: 'ciclo', titulo: 'Meu ciclo', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 1 },
  { id: 'onda', titulo: 'A onda', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 1 },
  { id: 'sopro', titulo: 'Sopro', tamanhos: ['1x1', '2x1', '1x2', '2x2'], padrao: '1x1', colunaPadrao: 0 },
];
const TODOS: ReadonlyArray<CartaoInfo> = [...CARTOES, ...CARTOES_A_PEDIR];

export interface CartaoNoPainel { id: CartaoId; tamanho: TamanhoCartao; /** 0 = esquerda, 1 = direita. */ col: number; /** 0 = topo. */ linha: number }
export interface PainelSantuario { cartoes: CartaoNoPainel[]; /** Cartões que existiam quando a pessoa salvou: um que não está aqui é novo e entra sozinho. */ conhecidos?: CartaoId[] }

/** Quem salvou antes de `conhecidos` existir só conhecia estes. */
const ANTES_DA_LISTA: ReadonlyArray<CartaoId> = ['botica'];

export const cartaoDe = (id: CartaoId): CartaoInfo => TODOS.find(cartao => cartao.id === id) ?? CARTOES[0];
export const tamanhoDe = (valor: TamanhoCartao): TamanhoInfo => TAMANHOS.find(tamanho => tamanho.valor === valor) ?? TAMANHOS[0];
export const tamanhoPor = (colunas: number, linhas: number): TamanhoCartao => `${colunas}x${linhas}` as TamanhoCartao;

const bate = (a: CartaoNoPainel, b: CartaoNoPainel) => {
  const ta = tamanhoDe(a.tamanho), tb = tamanhoDe(b.tamanho);
  return a.col < b.col + tb.colunas && b.col < a.col + ta.colunas && a.linha < b.linha + tb.linhas && b.linha < a.linha + ta.linhas;
};
/** Abaixo de tudo: um painel acomodado nunca passa de 2 linhas por cartão. O dobro é o teto do que vem do perfil, e o fim fica para quem chega. */
const fundo = (cartoes: readonly CartaoNoPainel[]) => cartoes.length * 2;
const TETO = (cartoes: readonly CartaoNoPainel[]) => cartoes.length * 4;
const ajustarColuna = (cartao: CartaoNoPainel): CartaoNoPainel => ({ ...cartao, col: Math.max(0, Math.min(COLUNAS - tamanhoDe(cartao.tamanho).colunas, Math.trunc(cartao.col) || 0)) });

/**
 * Acomoda os cartões na grade sem sobreposição. `prioridade` é o cartão que a pessoa acabou de mexer: ele fica onde pediu
 * e os outros desviam. Depois de acomodar, cada um sobe até encostar no de cima ou no topo.
 */
export function resolver(cartoes: readonly CartaoNoPainel[], prioridade?: CartaoId): CartaoNoPainel[] {
  const ordem = cartoes.map(ajustarColuna).map(c => ({ ...c, linha: Math.max(0, Math.min(TETO(cartoes), Math.trunc(c.linha) || 0)) }))
    .sort((a, b) => a.linha - b.linha || (a.id === prioridade ? -1 : b.id === prioridade ? 1 : 0) || a.col - b.col);
  const postos: CartaoNoPainel[] = [];
  for (const cartao of ordem) {
    const atual = { ...cartao };
    while (postos.some(outro => bate(atual, outro))) atual.linha += 1;
    postos.push(atual);
  }
  for (const cartao of postos.slice().sort((a, b) => a.linha - b.linha)) {
    while (cartao.linha > 0 && !postos.some(outro => outro !== cartao && bate({ ...cartao, linha: cartao.linha - 1 }, outro))) cartao.linha -= 1;
  }
  const original = new Map(cartoes.map((c, i) => [c.id, i]));
  return postos.sort((a, b) => (original.get(a.id) ?? 0) - (original.get(b.id) ?? 0));
}

/** Painel de quem nunca mexeu: todos os cartões no tamanho padrão, de cima para baixo (os pequenos podem dividir a linha). */
export const painelPadrao = (): PainelSantuario => ({ cartoes: resolver(CARTOES.map(cartao => ({ id: cartao.id, tamanho: cartao.padrao, col: cartao.colunaPadrao ?? 0, linha: 0 }))) });

/**
 * Lê o que veio do perfil sem confiar: ignora cartão desconhecido ou repetido, troca tamanho não permitido pelo padrão e reacomoda.
 * Um cartão criado depois de a pessoa salvar entra no fim do painel; um que ela tirou continua fora.
 */
export function lerPainel(bruto: unknown): PainelSantuario {
  const lista = (bruto as { cartoes?: unknown } | null | undefined)?.cartoes;
  if (!Array.isArray(lista)) return painelPadrao();
  const vistos = new Set<CartaoId>(), cartoes: CartaoNoPainel[] = [];
  for (const entrada of lista) {
    const dado = (entrada ?? {}) as { id?: unknown; tamanho?: unknown; col?: unknown; linha?: unknown };
    const info = TODOS.find(cartao => cartao.id === dado.id);
    if (!info || vistos.has(info.id)) continue;
    vistos.add(info.id);
    cartoes.push({
      id: info.id, tamanho: info.tamanhos.includes(dado.tamanho as TamanhoCartao) ? dado.tamanho as TamanhoCartao : info.padrao,
      col: typeof dado.col === 'number' ? dado.col : 0, linha: typeof dado.linha === 'number' ? dado.linha : cartoes.length * 2,
    });
  }
  const salvos = (bruto as { conhecidos?: unknown }).conhecidos;
  const conhecidos: readonly unknown[] = Array.isArray(salvos) ? salvos : ANTES_DA_LISTA;
  const novos = CARTOES.filter(info => !vistos.has(info.id) && !conhecidos.includes(info.id));
  // Os salvos ficam onde estavam (no máximo até o fundo); os novos entram depois deles, na ordem do catálogo.
  const inicio = Math.min(TETO(cartoes) + novos.length * 4, Math.max(0, ...cartoes.map(c => Math.trunc(c.linha) || 0)) + 2);
  novos.forEach((info, i) => cartoes.push({ id: info.id, tamanho: info.padrao, col: info.colunaPadrao ?? 0, linha: inicio + i * 2 }));
  return { cartoes: resolver(cartoes) };
}

/** O que vai para o perfil: as posições e a lista de cartões que a pessoa já viu. */
export const paraGravar = (painel: PainelSantuario): PainelSantuario => ({ cartoes: painel.cartoes, conhecidos: CARTOES.map(cartao => cartao.id) });

const igual = (a: PainelSantuario, b: PainelSantuario) => a.cartoes.length === b.cartoes.length && a.cartoes.every((c, i) => c.id === b.cartoes[i].id && c.tamanho === b.cartoes[i].tamanho && c.col === b.cartoes[i].col && c.linha === b.cartoes[i].linha);

/** Põe o cartão na célula pedida; quem estava lá desce. Devolve o mesmo objeto se nada mudou. */
export function moverCartao(painel: PainelSantuario, id: CartaoId, col: number, linha: number): PainelSantuario {
  if (!painel.cartoes.some(cartao => cartao.id === id)) return painel;
  const proximo = { cartoes: resolver(painel.cartoes.map(cartao => cartao.id === id ? { ...cartao, col, linha } : cartao), id) };
  return igual(proximo, painel) ? painel : proximo;
}

/** Um passo de célula (teclado). */
export function deslocarCartao(painel: PainelSantuario, id: CartaoId, dcol: number, dlinha: number): PainelSantuario {
  const cartao = painel.cartoes.find(entrada => entrada.id === id);
  return cartao ? moverCartao(painel, id, cartao.col + dcol, cartao.linha + dlinha) : painel;
}

/** Troca o tamanho. Um cartão largo ocupa as duas colunas, então passa para a coluna da esquerda. */
export function mudarTamanho(painel: PainelSantuario, id: CartaoId, tamanho: TamanhoCartao): PainelSantuario {
  if (!cartaoDe(id).tamanhos.includes(tamanho) || !painel.cartoes.some(cartao => cartao.id === id)) return painel;
  const proximo = { cartoes: resolver(painel.cartoes.map(cartao => cartao.id === id ? { ...cartao, tamanho, col: tamanhoDe(tamanho).colunas === 2 ? 0 : cartao.col } : cartao), id) };
  return igual(proximo, painel) ? painel : proximo;
}

export const removerCartao = (painel: PainelSantuario, id: CartaoId): PainelSantuario => ({ cartoes: resolver(painel.cartoes.filter(cartao => cartao.id !== id)) });

export function adicionarCartao(painel: PainelSantuario, id: CartaoId): PainelSantuario {
  if (painel.cartoes.some(cartao => cartao.id === id)) return painel;
  return { cartoes: resolver([...painel.cartoes, { id, tamanho: cartaoDe(id).padrao, col: 0, linha: fundo(painel.cartoes) + 2 }], id) };
}

/** Cartões que a pessoa tirou e pode pôr de volta. `ligados`: os que só existem para quem ligou. */
export const cartoesAusentes = (painel: PainelSantuario, ligados: readonly CartaoId[] = []): CartaoInfo[] => TODOS.filter(cartao => CARTOES.includes(cartao) || ligados.includes(cartao.id)).filter(cartao => !painel.cartoes.some(atual => atual.id === cartao.id));

/** Quantas linhas a grade usa. */
export const linhasUsadas = (painel: PainelSantuario): number => painel.cartoes.reduce((fim, cartao) => Math.max(fim, cartao.linha + tamanhoDe(cartao.tamanho).linhas), 0);
