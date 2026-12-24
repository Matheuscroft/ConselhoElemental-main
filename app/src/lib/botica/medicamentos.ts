/**
 * Nomes de medicamentos e princípios ativos para o cadastro (item H.3), dos dados abertos da ANVISA.
 * O arquivo é estático, do próprio app, e a procura acontece no aparelho: o nome que a pessoa digita é dado de saúde e não sai daqui.
 * Só preenche nome e composição. Concentração, dose e forma a pessoa copia da embalagem.
 */
export interface Medicamento { nome: string; compostos: string[] }
export interface ListaDeMedicamentos { atualizado: string; itens: Medicamento[] }

/** Quem está no arquivo sem nome é genérico: chama-se pela composição. */
interface Arquivo { atualizado: string; substancias: string[]; itens: [string, ...number[]][] }

const norm = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const maiuscula = (texto: string) => texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1);

export function lerLista(arquivo: Arquivo): ListaDeMedicamentos {
  return { atualizado: arquivo.atualizado, itens: arquivo.itens.map(([nome, ...indices]) => {
    const compostos = indices.map(i => arquivo.substancias[i]).filter(Boolean);
    return { nome: nome || maiuscula(compostos.join(' + ')), compostos };
  }).filter(item => item.compostos.length > 0) };
}

let pedido: Promise<ListaDeMedicamentos | null> | null = null;
/** Busca uma vez por sessão; sem rede e sem cópia guardada, `null`, e a próxima tentativa busca de novo. */
export function carregarMedicamentos(): Promise<ListaDeMedicamentos | null> {
  pedido ??= fetch('/dados/medicamentos.json')
    .then(resposta => resposta.ok ? resposta.json() as Promise<Arquivo> : Promise.reject(new Error('sem lista')))
    .then(lerLista)
    .catch(() => { pedido = null; return null; });
  return pedido;
}

export const LETRAS_PARA_BUSCAR = 3;
/** Os nomes que casam com o que foi digitado: cada palavra digitada começa uma palavra do nome. Primeiro quem começa igual, depois os mais curtos. */
export function buscarMedicamentos(lista: ListaDeMedicamentos, digitado: string, limite = 5): Medicamento[] {
  const alvo = norm(digitado);
  if (alvo.replaceAll(' ', '').length < LETRAS_PARA_BUSCAR) return [];
  const pedacos = alvo.split(' ');
  return lista.itens.flatMap(item => {
    const nome = norm(item.nome), palavras = nome.split(' ');
    if (!pedacos.every(pedaco => palavras.some(palavra => palavra.startsWith(pedaco)))) return [];
    return [{ item, peso: nome === alvo ? 0 : nome.startsWith(alvo) ? 1 : 2, tamanho: nome.length }];
  }).sort((a, b) => a.peso - b.peso || a.tamanho - b.tamanho || a.item.nome.localeCompare(b.item.nome, 'pt-BR')).slice(0, limite).map(achado => achado.item);
}

/** A composição escolhida no formato do cadastro; a concentração já escrita fica com a substância que continua. */
export const compostosEscolhidos = (escolhido: Medicamento, atuais: readonly { nome: string; concentracao: string }[]) =>
  escolhido.compostos.map(nome => ({ nome, concentracao: atuais.find(c => norm(c.nome) === norm(nome))?.concentracao ?? '' }));
