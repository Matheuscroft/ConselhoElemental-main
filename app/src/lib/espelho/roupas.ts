/** Que roupa representa cada peça do guarda-roupa, e de que cor ela é, pelas palavras da pessoa. O desenho 3D mora em `components/espelho/roupas.ts`. Puro. */
import { CATEGORIAS_DE_PECA, diarioDe } from './guarda-roupa';
import type { ItemDoEspelho, Peca, Uso } from './tipos';

export type TipoDeRoupa = 'camiseta' | 'regata' | 'camisa' | 'agasalho' | 'jaqueta' | 'moletom' | 'calca' | 'short' | 'vestido' | 'saia' | 'tenis' | 'bota' | 'chapeu' | 'cinto' | 'bolsa' | 'cachecol' | 'gravata' | 'caixinha' | 'dobrada';
export const TIPOS_DE_ROUPA: readonly TipoDeRoupa[] = ['camiseta', 'regata', 'camisa', 'agasalho', 'jaqueta', 'moletom', 'calca', 'short', 'vestido', 'saia', 'tenis', 'bota', 'chapeu', 'cinto', 'bolsa', 'cachecol', 'gravata', 'caixinha', 'dobrada'];

const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const POR_CATEGORIA: Readonly<Record<string, TipoDeRoupa>> = { camiseta: 'camiseta', camisa: 'camisa', agasalho: 'agasalho', calca: 'calca', short: 'short', vestido: 'vestido', calcado: 'tenis', acessorio: 'caixinha', outro: 'dobrada' };
/** O nome só decide dentro da categoria que tem mais de um desenho. */
const PELO_NOME: Readonly<Record<string, readonly (readonly [RegExp, TipoDeRoupa])[]>> = {
  camiseta: [[/regata|cavada/, 'regata']], agasalho: [[/moletom|sueter|sweater|hoodie|canguru|capuz|trico|cardig|blusao|\bla\b/, 'moletom'], [/jaqueta|jeans|denim|bomber|corta.?vento|parka|colete/, 'jaqueta']],
  vestido: [[/\bsaia/, 'saia']], calcado: [[/\bbot(a|as|ina|inas|inha)\b|coturno|galocha/, 'bota']],
  acessorio: [[/chapeu|bone|gorro|boina|touca|viseira/, 'chapeu'], [/cinto|suspensorio/, 'cinto'], [/bolsa|mochila|pochete|carteira|sacola|mala/, 'bolsa'], [/cachecol|lenco|echarpe|pashmina|manta/, 'cachecol'], [/gravata/, 'gravata']],
};
export function roupaDaPeca(peca: Pick<Peca, 'nome' | 'categoria'>): TipoDeRoupa {
  const nome = semAcento(peca.nome);
  return PELO_NOME[peca.categoria]?.find(([regra]) => regra.test(nome))?.[1] ?? POR_CATEGORIA[peca.categoria] ?? 'dobrada';
}

export interface CorDeRoupa { nome: string; hex: string }
/** As cores prontas do formulário. A pessoa pode escrever outra. */
export const CORES_DE_ROUPA: readonly CorDeRoupa[] = [
  { nome: 'Preto', hex: '#262a35' }, { nome: 'Branco', hex: '#f1ede4' }, { nome: 'Cinza', hex: '#8d94a1' }, { nome: 'Azul-marinho', hex: '#22366b' }, { nome: 'Azul', hex: '#3568b8' }, { nome: 'Jeans', hex: '#4c719e' },
  { nome: 'Verde', hex: '#3f8257' }, { nome: 'Vermelho', hex: '#b32a33' }, { nome: 'Vinho', hex: '#6d1d36' }, { nome: 'Rosa', hex: '#dd89a4' }, { nome: 'Roxo', hex: '#704b9e' }, { nome: 'Amarelo', hex: '#deb23f' },
  { nome: 'Laranja', hex: '#cf6c2e' }, { nome: 'Marrom', hex: '#68432b' }, { nome: 'Caramelo', hex: '#b0783f' }, { nome: 'Bege', hex: '#d2bd98' },
];
/** Sem cor escrita, a peça aparece em linho cru. */
export const LINHO_CRU = '#c3b79c';
const hexDe = (nome: string) => CORES_DE_ROUPA.find(cor => cor.nome === nome)!.hex;
/** As mais precisas vêm antes: "azul-marinho" antes de "azul". */
const POR_PALAVRA: readonly (readonly [RegExp, string])[] = [
  [/marinho|azul escur|azul-escur/, hexDe('Azul-marinho')], [/jeans|denim/, hexDe('Jeans')], [/azul clar|azul-clar|celeste|azul bebe/, '#93bce8'], [/turquesa|ciano/, '#35a3ad'], [/verde militar|oliva|musgo/, '#666d40'], [/verde clar|menta/, '#8fc4a2'], [/off.?white|\bcru\b|creme|marfim/, '#e8dcc2'],
  [/pret|\bblack/, hexDe('Preto')], [/branc|\bwhite/, hexDe('Branco')], [/chumbo|grafite/, '#4c525e'], [/cinz|mescla|prata|prateado/, hexDe('Cinza')], [/azul|anil/, hexDe('Azul')], [/verde|esmeralda/, hexDe('Verde')], [/vinho|bordo|marsala/, hexDe('Vinho')], [/vermelh|carmim/, hexDe('Vermelho')],
  [/rosa|pink|salmao/, hexDe('Rosa')], [/lilas|lavanda/, '#b39bd6'], [/rox|violeta|uva/, hexDe('Roxo')], [/mostarda|dourad/, '#c08f2a'], [/amarel/, hexDe('Amarelo')], [/laranj|terracota|coral/, hexDe('Laranja')], [/caramel|camel|couro/, hexDe('Caramelo')], [/marrom|cafe|chocolate/, hexDe('Marrom')], [/beg|nude|caqui|areia/, hexDe('Bege')],
];
/** A cor escrita pela pessoa; sem ela, a cor que o nome da peça disser ("Camisa branca"). Nulo quando não há pista. */
export function corEscrita(peca: Pick<Peca, 'nome' | 'cor'>): string | null {
  for (const texto of [peca.cor, peca.nome]) { const achada = texto && POR_PALAVRA.find(([regra]) => regra.test(semAcento(texto))); if (achada) return achada[1]; }
  return null;
}
export const corDaRoupa = (peca: Pick<Peca, 'nome' | 'cor'>): string => corEscrita(peca) ?? LINHO_CRU;

/** As duas camadas do retrato: o tecido em cinza, que recebe a cor, e o que tem cor própria (cabide, botões, solado). */
export const retratoDaRoupa = (tipo: TipoDeRoupa) => ({ tecido: `/espelho/roupa-${tipo}.webp`, detalhe: `/espelho/roupa-${tipo}-detalhe.webp` });

/** Onde cada roupa fica no mancebo: em cima, embaixo, nos pés, na cabeça ou pendurada do lado. */
export type LugarNoLook = 'corpo' | 'casaco' | 'pernas' | 'pes' | 'cabeca' | 'pescoco' | 'lado';
const LUGARES: Readonly<Record<TipoDeRoupa, LugarNoLook>> = { camiseta: 'corpo', regata: 'corpo', camisa: 'corpo', vestido: 'corpo', agasalho: 'casaco', jaqueta: 'casaco', moletom: 'casaco', calca: 'pernas', short: 'pernas', saia: 'pernas', tenis: 'pes', bota: 'pes', chapeu: 'cabeca', cachecol: 'pescoco', gravata: 'pescoco', cinto: 'lado', bolsa: 'lado', caixinha: 'lado', dobrada: 'lado' };
export const lugarNoLook = (tipo: TipoDeRoupa): LugarNoLook => LUGARES[tipo];

/* ---------- O armário e o diário, para mostrar ---------- */
/** As peças na ordem do varão: por categoria e, dentro dela, pelo nome. */
export const arrumarNoVarao = (pecas: readonly Peca[]): Peca[] => {
  const ordem = (peca: Peca) => { const lugar = CATEGORIAS_DE_PECA.findIndex(item => item.id === peca.categoria); return lugar < 0 ? CATEGORIAS_DE_PECA.length : lugar; };
  return [...pecas].sort((a, b) => ordem(a) - ordem(b) || a.nome.localeCompare(b.nome, 'pt-BR'));
};
/** Os dias do diário em que todas estas peças foram usadas juntas, do mais novo ao mais antigo. Serve à peça e ao look. */
export const diasComPecas = (itens: readonly ItemDoEspelho[], pecaIds: readonly string[]): string[] => pecaIds.length ? diarioDe(itens).filter(uso => pecaIds.every(id => uso.pecaIds.includes(id))).map(uso => uso.dia) : [];
/** Os últimos sete dias, terminando em hoje, com o que está anotado em cada um. */
export function seteDiasDoDiario(itens: readonly ItemDoEspelho[], hoje: string): { dia: string; uso: Uso | undefined }[] {
  const usos = new Map(diarioDe(itens).map(uso => [uso.dia, uso])), fim = Date.parse(`${hoje}T12:00:00Z`);
  return Array.from({ length: 7 }, (_, i) => { const dia = new Date(fim - (6 - i) * 86_400_000).toISOString().slice(0, 10); return { dia, uso: usos.get(dia) }; });
}
