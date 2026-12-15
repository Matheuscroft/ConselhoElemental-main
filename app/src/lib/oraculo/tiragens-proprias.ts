/**
 * Tiragens próprias (ADR-014, fase 2): a pessoa cria posições, nomes e perguntas. Cada uma vira uma linha `tiragem` em
 * `oracle_entries`. A leitura guarda uma cópia das posições, então editar ou apagar uma tiragem não muda leituras antigas.
 * Nada aqui pontua.
 */
import type { Posicao, Tiragem } from './tiragens';

export interface TiragemPropria { id: string; nome: string; descricao?: string; posicoes: Posicao[]; criadaEm: string; atualizadaEm: string }
export interface RascunhoDaPosicao { id?: string; nome: string; pergunta: string }
export interface RascunhoDaTiragem { nome: string; descricao?: string; posicoes: readonly RascunhoDaPosicao[] }

/** Até 13 posições: o tamanho da maior tiragem pronta, o ano. */
export const LIMITES_DA_TIRAGEM = { nome: 60, descricao: 160, posicoes: 13, nomeDaPosicao: 40, pergunta: 200 } as const;
/** O prefixo separa as próprias das prontas: um id nunca coincide com o de uma tiragem do app. */
export const PREFIXO_DA_PROPRIA = 'propria-';
const ID_DA_POSICAO = /^[a-z0-9-]{1,40}$/;

const limpar = (bruto: string | undefined, limite: number, rotulo: string): string => {
  const limpo = (bruto ?? '').trim();
  if (limpo.length > limite) throw new Error(`${rotulo} vai até ${limite} caracteres.`);
  return limpo;
};

/** Confere o rascunho e devolve a tiragem pronta para guardar. Mantém os ids das posições que já existiam. */
export function montarTiragem(rascunho: RascunhoDaTiragem, { id, agora, criadaEm }: { id: string; agora: Date; criadaEm?: string }): TiragemPropria {
  if (!id.startsWith(PREFIXO_DA_PROPRIA)) throw new Error('Id de tiragem inválido.');
  const nome = limpar(rascunho.nome, LIMITES_DA_TIRAGEM.nome, 'O nome');
  if (!nome) throw new Error('Dê um nome à tiragem.');
  const descricao = limpar(rascunho.descricao, LIMITES_DA_TIRAGEM.descricao, 'A descrição');
  if (!rascunho.posicoes.length) throw new Error('A tiragem precisa de pelo menos uma posição.');
  if (rascunho.posicoes.length > LIMITES_DA_TIRAGEM.posicoes) throw new Error(`A tiragem vai até ${LIMITES_DA_TIRAGEM.posicoes} posições.`);
  const usados = new Set<string>();
  const posicoes = rascunho.posicoes.map((item, i) => {
    const nomeDaPosicao = limpar(item.nome, LIMITES_DA_TIRAGEM.nomeDaPosicao, `O nome da posição ${i + 1}`);
    if (!nomeDaPosicao) throw new Error(`Dê um nome à posição ${i + 1}.`);
    const pergunta = limpar(item.pergunta, LIMITES_DA_TIRAGEM.pergunta, `A pergunta da posição ${i + 1}`);
    const posicaoId = item.id && ID_DA_POSICAO.test(item.id) && !usados.has(item.id) ? item.id : undefined;
    if (posicaoId) usados.add(posicaoId);
    return { posicaoId, nome: nomeDaPosicao, pergunta };
  }).map(item => {
    let posicaoId = item.posicaoId;
    for (let n = 1; !posicaoId; n++) if (!usados.has(`p${n}`)) { posicaoId = `p${n}`; usados.add(posicaoId); }
    return { id: posicaoId, nome: item.nome, pergunta: item.pergunta };
  });
  return { id, nome, ...(descricao ? { descricao } : {}), posicoes, criadaEm: criadaEm ?? agora.toISOString(), atualizadaEm: agora.toISOString() };
}

export const novoIdDeTiragem = (): string => `${PREFIXO_DA_PROPRIA}${crypto.randomUUID()}`;

/** Na lista da nova leitura, a própria se comporta como uma pronta de versão única. */
export const comoTiragem = (propria: TiragemPropria): Tiragem => ({
  id: propria.id, nome: propria.nome, descricao: propria.descricao ?? (propria.posicoes.length === 1 ? 'Uma carta.' : `${propria.posicoes.length} cartas.`),
  versoes: [{ id: 'padrao', nome: 'Padrão', posicoes: propria.posicoes }],
});

const texto = (valor: unknown, limite: number) => typeof valor === 'string' && valor.length <= limite;
const tiragemValida = (item: unknown): item is TiragemPropria => {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const t = item as Record<string, unknown>;
  if (typeof t.id !== 'string' || !t.id.startsWith(PREFIXO_DA_PROPRIA) || !texto(t.nome, LIMITES_DA_TIRAGEM.nome) || !(t.nome as string).trim()) return false;
  if (t.descricao !== undefined && !texto(t.descricao, LIMITES_DA_TIRAGEM.descricao)) return false;
  if (typeof t.criadaEm !== 'string' || typeof t.atualizadaEm !== 'string' || !Array.isArray(t.posicoes)) return false;
  if (!t.posicoes.length || t.posicoes.length > LIMITES_DA_TIRAGEM.posicoes) return false;
  const ids = new Set<unknown>();
  return t.posicoes.every(p => {
    if (!p || typeof p !== 'object') return false;
    const posicao = p as Record<string, unknown>;
    const ok = typeof posicao.id === 'string' && ID_DA_POSICAO.test(posicao.id) && !ids.has(posicao.id) && texto(posicao.nome, LIMITES_DA_TIRAGEM.nomeDaPosicao) && texto(posicao.pergunta, LIMITES_DA_TIRAGEM.pergunta);
    ids.add(posicao.id);
    return ok;
  });
};
/** Lê o que veio da conta sem confiar: descarta o que não tem a forma de uma tiragem. Mais antiga primeiro. */
export const lerTiragensProprias = (bruto: unknown): TiragemPropria[] =>
  Array.isArray(bruto) ? bruto.filter(tiragemValida).sort((a, b) => a.criadaEm.localeCompare(b.criadaEm)) : [];
