/**
 * A busca do Caldeirão: nomes de gente e apelidos primeiro, nomes técnicos da tabela depois.
 * Não mexe em `buscarAlimentos` (a IA e a despensa continuam com ela). Puro: sem stores nem rede.
 */
import { semAcento } from './alimentos';
import { comumPorId, ordemDoComum, termosDoComum } from './comuns';

type Base = { id: string; nome: string; marca?: string };
/** Quando o alimento tem entrada curada, `nome` é o amigável e `tecnico` o nome da tabela. */
export type Exibido<T> = T & { tecnico?: string };

/** O mesmo alimento com o nome de gente (e o nome técnico guardado à parte). Sem entrada curada, volta igual. */
export function comNomeAmigavel<T extends Base>(item: T): Exibido<T> {
  const comum = comumPorId.get(item.id);
  if (!comum || comum.nome === item.nome) return item;
  // "Mandioca, cozida" e "Mandioca cozida" são o mesmo nome: não repete embaixo.
  const igual = semAcento(item.nome.replace(/,/g, '')) === semAcento(comum.nome);
  return igual ? { ...item, nome: comum.nome } : { ...item, nome: comum.nome, tecnico: item.nome };
}

const palavrasDe = (texto: string) => semAcento(texto).split(/[\s,]+/).filter(Boolean);
/** "ovos" acha "ovo": o plural simples não atrapalha. */
const acha = (alvo: string, palavra: string) => alvo.includes(palavra) || (palavra.length > 3 && palavra.endsWith('s') && alvo.includes(palavra.slice(0, -1)));

/**
 * Ordem: 0 o nome amigável ou um apelido é a busca; 1 começa pela busca (comuns); 2 o nome da tabela começa pela busca;
 * 3 um comum contém as palavras; 4 o resto, pelo tamanho do nome. Dentro de cada grau, a ordem dos comuns e depois o tamanho.
 * Itens com o mesmo nome (já amigável) aparecem uma vez.
 */
export function buscarNoCaldeirao<T extends Base>(lista: readonly T[], busca: string, limite = 40): Array<Exibido<T>> {
  const palavras = palavrasDe(busca);
  const inteira = palavras.join(' ');
  const singular = inteira.length > 3 && inteira.endsWith('s') ? inteira.slice(0, -1) : inteira;
  const e = (termo: string) => termo === inteira || termo === singular;
  const comeca = (termo: string) => termo.startsWith(inteira) || termo.startsWith(singular);
  if (!palavras.length) return lista.slice(0, limite).map(comNomeAmigavel);
  const pontuados: Array<{ item: Exibido<T>; grau: number; ordem: number }> = [];
  for (const original of lista) {
    const comum = comumPorId.get(original.id);
    const termos = comum ? termosDoComum(comum) : [];
    const tecnico = semAcento(`${original.nome} ${original.marca ?? ''}`);
    const alvo = [tecnico, ...termos].join(' | ');
    if (!palavras.every(palavra => acha(alvo, palavra))) continue;
    const nomeTecnico = semAcento(original.nome).replace(/[\s,]+/g, ' ');
    const normal = (texto: string) => texto.replace(/[\s,]+/g, ' ');
    const grau = comum && termos.some(termo => e(normal(termo))) ? 0
      : comum && termos.some(termo => comeca(normal(termo))) ? 1
        : comeca(nomeTecnico) || (palavras.length === 1 && palavrasDe(original.nome)[0]?.startsWith(palavras[0])) ? 2
          : comum ? 3 : 4;
    pontuados.push({ item: comNomeAmigavel(original), grau, ordem: ordemDoComum.get(original.id) ?? Infinity });
  }
  pontuados.sort((a, b) => a.grau - b.grau || a.ordem - b.ordem || a.item.nome.length - b.item.nome.length);
  const vistos = new Set<string>(), out: Array<Exibido<T>> = [];
  for (const { item } of pontuados) {
    const chave = semAcento(`${item.nome}|${item.marca ?? ''}`);
    if (vistos.has(chave)) continue;
    vistos.add(chave); out.push(item);
    if (out.length === limite) break;
  }
  return out;
}
