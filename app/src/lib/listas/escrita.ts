/**
 * O jeito como a pessoa escreve a lista: "arroz, feijão, meia dúzia de ovos e 1 kg de carne" são quatro itens. Aqui o texto vira uma linha
 * por item, o formato que as regras já leem. Também sugere o resto da palavra e escreve a lista para mandar a alguém. Puro.
 */
import { gruposDaLista, lerItem, quantidadeEscrita } from './regras';
import { chaveDoNome, corredorSugerido } from './corredores';
import { CONHECIDOS, retratoDoItem } from './retratos';
import { LIMITES, type ItemDeLista, type Lista } from './tipos';

const POR_EXTENSO: Record<string, string> = { um: '1', uma: '1', dois: '2', duas: '2', tres: '3', quatro: '4', cinco: '5', seis: '6', sete: '7', oito: '8', nove: '9', dez: '10', doze: '12' };
const semAcento = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const DE = '(?:\\s+de)?\\s+(\\S.*)$';
const TROCAS: ReadonlyArray<readonly [RegExp, string]> = [
  [new RegExp(`^meia\\s+d[uú]zia${DE}`, 'i'), '6 $1'], [new RegExp(`^meio\\s+(?:quilo|kg)${DE}`, 'i'), '500 g de $1'], [new RegExp(`^meio\\s+litro${DE}`, 'i'), '500 ml de $1'],
  [/^(\D.*?)\s+(?:x\s?(\d{1,3})|(\d{1,3})\s?x)$/i, '$2$3 $1'],
];

/** "dois leites" é "2 leites", "maçã x4" é "4 maçã", "meia dúzia de ovos" são 6. */
function emNumeros(parte: string): string {
  const limpa = parte.replace(/^\s*(?:[-*•]|\[[ x]?\])\s*/iu, '').replace(/\s+/g, ' ').trim();
  for (const [de, para] of TROCAS) if (de.test(limpa)) return limpa.replace(de, para);
  const [primeira, ...resto] = limpa.split(' '), numero = POR_EXTENSO[semAcento(primeira)];
  return numero && resto.length ? [numero, ...resto].join(' ') : limpa;
}
const conhecidos = new Set(CONHECIDOS.map(chaveDoNome));
const nomeDe = (parte: string) => lerItem(emNumeros(parte))?.nome ?? '';
const comecaComNumero = (parte: string) => /^\d/.test(emNumeros(parte));

/** "queijo e presunto" são dois; "biscoito de água e sal" é um. Na dúvida, fica junto. */
function separarOE(parte: string, temVirgula: boolean): string[] {
  const achou = /^(.*\S)\s+e\s+(\S.*)$/i.exec(parte);
  if (!achou) return [parte];
  const [, antes, depois] = achou, nome = nomeDe(antes), inteiro = conhecidos.has(chaveDoNome(nome)) || !/\s(?:de|com|sem|sabor)\s/i.test(nome);
  const separa = comecaComNumero(depois) || (inteiro && (temVirgula || (corredorSugerido(nome) !== 'outros' && corredorSugerido(depois) !== 'outros')));
  return separa ? [...separarOE(antes, temVirgula), depois] : [parte];
}
const porVirgula = (linha: string) => linha.replace(/(\d),(\d)/g, '$1\u0001$2').split(/[,;]/).map(parte => parte.split('\u0001').join(',').trim()).filter(Boolean);

/** Um item por parte. Colando várias linhas, as que terminam em ":" são títulos e ficam de fora. */
export function separarItens(texto: string): string[] {
  const linhas = texto.split(/\r?\n/).map(linha => linha.trim()).filter(Boolean), varias = linhas.length > 1;
  return linhas.filter(linha => !varias || !/:$/.test(linha)).flatMap(linha => {
    const partes = porVirgula(linha);
    return partes.flatMap(parte => separarOE(parte, partes.length > 1));
  }).map(emNumeros).filter(Boolean).slice(0, LIMITES.colar);
}

export interface Sugestao { nome: string; /** O texto inteiro, com a palavra completada. */ texto: string }
/** Completa a última palavra: primeiro o que a pessoa costuma comprar, depois o que o app conhece. */
export function sugestoesPara(texto: string, sempre: readonly string[], naLista: readonly string[], /** Coisas parecidas com as desta lista: numa farmácia, paracetamol vem antes de parmesão. */ parecidas: readonly string[] = [], quantas = 4): Sugestao[] {
  const partes = porVirgula(texto), ultima = partes.at(-1) ?? '', lido = /[,;]\s*$/.test(texto) ? null : lerItem(emNumeros(ultima)), chave = lido ? chaveDoNome(lido.nome) : '';
  if (!lido || chave.length < 2) return [];
  const fora = new Set([...naLista, ...partes.slice(0, -1).map(nomeDe)].map(chaveDoNome)), quanto = quantidadeEscrita(lido), vistos = new Set<string>(), figura = (nome: string) => retratoDoItem({ nome, corredor: corredorSugerido(nome) }), daqui = new Set(parecidas.map(figura));
  const nota = (nome: string, dela: string) => (dela.startsWith(chave) ? 0 : dela.includes(` ${chave}`) ? 2 : 9) + (sempre.includes(nome) ? -1 : daqui.size && daqui.has(figura(nome)) ? -.5 : 0);
  return [...sempre, ...CONHECIDOS].map(nome => ({ nome, dela: chaveDoNome(nome) })).filter(({ nome, dela }) => {
    if (dela === chave || fora.has(dela) || vistos.has(dela) || nota(nome, dela) > 3) return false;
    vistos.add(dela); return true;
  }).sort((a, b) => nota(a.nome, a.dela) - nota(b.nome, b.dela) || a.nome.length - b.nome.length).slice(0, quantas)
    .map(({ nome }) => ({ nome, texto: [...partes.slice(0, -1), `${quanto}${quanto ? lido.unidade ? ' de ' : ' ' : ''}${nome}`].join(', ') }));
}

/** O que ainda falta, para mandar a alguém. Colado de volta no app, vira a mesma lista. */
export function listaParaMandar(lista: Lista, itens: readonly ItemDeLista[]): string {
  const linha = (item: ItemDeLista) => { const quanto = quantidadeEscrita(item); return `• ${quanto}${quanto ? item.unidade ? ' de ' : ' ' : ''}${item.nome}${item.nota ? ` (${item.nota})` : ''}`; };
  return [`${lista.titulo}:`, ...gruposDaLista(lista, itens).map(grupo => [...(grupo.nome ? [`${grupo.nome}:`] : []), ...grupo.itens.map(linha)].join('\n'))].join(lista.porCorredor ? '\n\n' : '\n');
}
