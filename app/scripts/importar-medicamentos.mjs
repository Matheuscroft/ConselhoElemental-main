/*
 * Importa os nomes de medicamentos e os princípios ativos para a Botica (item H.3). Roda quando se quiser atualizar
 * (`npm run medicamentos:importar`) e escreve um arquivo pequeno, `public/dados/medicamentos.json`, que o app só busca quando a
 * pessoa digita o nome de um remédio. A procura acontece no aparelho: o que ela digita não sai dali.
 *
 * Fonte: ANVISA, dados abertos, DADOS_ABERTOS_MEDICAMENTOS.csv (uns 46 MB; licença aberta com citação da fonte). Só entram registros
 * ativos com composição declarada. Ficam de fora homeopáticos, radiofármacos e quem tem mais substâncias do que o cadastro aceita.
 * A base não traz concentração, dose nem forma, e o app não as adivinha.
 *
 * Uso: node scripts/importar-medicamentos.mjs [arquivo.csv já baixado]
 */
import { readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ORIGEM = 'https://dados.anvisa.gov.br/dados/DADOS_ABERTOS_MEDICAMENTOS.csv';
const SAIDA = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'dados', 'medicamentos.json');
/** Os mesmos limites do cadastro (LIMITES em src/lib/botica/itens.ts). */
const COMPOSTOS_MAX = 6, NOME_MAX = 60, VARIANTES_MAX = 3;
const CATEGORIAS_FORA = /dinamizado|radiof/i;

export const norm = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Linhas de um CSV com ponto e vírgula e aspas; uma linha por registro. */
export function lerCsv(texto) {
  return texto.split(/\r?\n/).slice(1).filter(Boolean).map(linha => {
    const campos = [];
    let campo = '', aspas = false;
    for (let i = 0; i < linha.length; i++) {
      const c = linha[i];
      if (aspas) { if (c === '"' && linha[i + 1] === '"') { campo += '"'; i++; } else if (c === '"') aspas = false; else campo += c; }
      else if (c === '"') aspas = true;
      else if (c === ';') { campos.push(campo); campo = ''; } else campo += c;
    }
    return [...campos, campo];
  });
}

/** Erros de digitação da própria base. */
const CORRECOES = { 'ácido acetilsalicilsalicílico': 'ácido acetilsalicílico' };
const CATIONS = 'sodio|potassio|calcio|magnesio|zinco|aluminio|amonio|ferro|bismuto|litio|prata|cobre|manganes|selenio';
const QUALIDADE = /\s+(?:(?:mono|di|tri|tetra|penta|hexa|hepta|hemi|sesqui|semi)?\s?(?:h?idratad[oa])|anidr[oa]|micronizad[oa]|(?:di|mono|tri)?s?sodic[oa]|(?:di)?potassic[oa]|(?:hemi)?calcic[oa]|magnesic[oa]|estabilizad[oa])$/;
/** A substância por trás do sal e da água: "cloridrato de metformina" e "metformina" têm a mesma. Sais simples (cloreto de sódio) ficam inteiros. */
export function substancia(composto) {
  let base = norm(composto).replace(/^solucao d[eoa] /, '');
  for (let antes = ''; antes !== base;) { antes = base; base = base.replace(QUALIDADE, ''); }
  const sal = base.match(/^[a-z]+(?:ato|eto|ito)(?: (?:di|mono|tri)?s?sodico)? d[eoa] (.+)$/);
  return sal && !new RegExp(`^(?:${CATIONS})\\b`).test(sal[1]) ? sal[1] : base;
}

/** Junta os nomes da mesma substância numa composição. Com sais diferentes, fica o nome simples, que vale para todos. */
export function compor(texto) {
  const partes = [...new Set(texto.split(/,\s+(?!\d)/).map(parte => parte.trim().replace(/\s+/g, ' ')).map(parte => CORRECOES[parte] ?? parte).filter(Boolean))].filter((parte, _, todas) => !/^solu[cç][aã]o de /i.test(parte) || !todas.some(outra => outra !== parte && substancia(outra) === substancia(parte)));
  const acidos = new Set(partes.map(norm).filter(p => /^acido [a-z]+ico$/.test(p)).map(p => p.slice(6, -3)));
  const grupos = new Map();
  for (const parte of partes) {
    // "Clavulanato de potássio" ao lado de "ácido clavulânico" é o mesmo componente.
    const doAcido = norm(parte).match(/^(?:acido )?([a-z]+)(?:ico|ato)\b/);
    const chave = doAcido && acidos.has(doAcido[1]) ? `acido ${doAcido[1]}ico` : substancia(parte);
    grupos.set(chave, [...(grupos.get(chave) ?? []), parte]);
  }
  return [...grupos].map(([chave, nomes]) => {
    if (nomes.length === 1) return { chave, nome: nomes[0] };
    const acido = nomes.find(nome => norm(nome) === chave && chave.startsWith('acido '));
    if (acido) return { chave, nome: acido };
    const comSal = new Set(nomes.map(nome => norm(nome)).filter(nome => / d[eoa] /.test(nome)).map(nome => nome.split(' ')[0]));
    // O nome simples sai do próprio texto da ANVISA, com os acentos dela.
    const simples = nomes.find(nome => norm(nome) === chave) ?? nomes[0].replace(/^\S+(?:\s\S+)?\s+d[eoa]\s+/i, '');
    return { chave, nome: comSal.size > 1 ? simples : nomes.reduce((a, b) => b.length > a.length ? b : a) };
  });
}

const MINUSCULAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'com', 'para', 'em']);
/** "PURAN T4" vira "Puran T4"; siglas curtas (XR, SR, CD) e o que tem número ficam como estão. */
export const nomeProprio = nome => nome.trim().replace(/\s+/g, ' ').split(' ').map((palavra, i) => {
  const baixa = palavra.toLowerCase();
  if (i > 0 && MINUSCULAS.has(baixa)) return baixa;
  if (/\d/.test(palavra) || (i > 0 && palavra.length <= 3 && !/[aeiouáéíóú]/i.test(palavra))) return palavra.toUpperCase();
  return baixa.replace(/(^|[-+/(])(\p{L})/gu, (_, antes, letra) => antes + letra.toUpperCase());
}).join(' ');

export function montar(linhas) {
  const vistos = new Set(), nomes = new Map(), genericos = new Map();
  for (const linha of linhas) {
    if (linha.length !== 11) continue;
    const [, produto, , categoria, registro, , , , , situacao, principio] = linha.map(campo => campo.trim());
    if (situacao !== 'Ativo' || !produto || !principio || CATEGORIAS_FORA.test(categoria) || /[?_&]/.test(produto + principio)) continue;
    // O arquivo repete o mesmo registro várias vezes.
    const chaveDaLinha = `${registro}|${produto}|${principio}`;
    if (vistos.has(chaveDaLinha)) continue;
    vistos.add(chaveDaLinha);
    const composicao = compor(principio);
    if (!composicao.length || composicao.length > COMPOSTOS_MAX || composicao.some(c => c.nome.length > NOME_MAX)) continue;
    const conjunto = composicao.map(c => c.chave).sort().join('|');
    const palavras = new Set(norm(principio).split(' '));
    // Produto que se chama pela própria substância é genérico, seja qual for a categoria.
    const generico = categoria === 'Genérico' || norm(produto).split(' ').every(p => palavras.has(p) || MINUSCULAS.has(p));
    if (!generico && produto.length > NOME_MAX) continue;
    const grupo = generico ? genericos : nomes.get(norm(produto)) ?? nomes.set(norm(produto), new Map()).get(norm(produto));
    const variante = grupo.get(conjunto) ?? grupo.set(conjunto, { vezes: 0, textos: new Map() }).get(conjunto);
    variante.vezes++;
    const texto = JSON.stringify([generico ? '' : nomeProprio(produto), ...composicao.map(c => c.nome)]);
    variante.textos.set(texto, (variante.textos.get(texto) ?? 0) + 1);
  }
  const melhor = variante => JSON.parse([...variante.textos].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0]);
  const itens = [...genericos.values()].map(melhor);
  for (const variantes of nomes.values()) itens.push(...[...variantes.values()].sort((a, b) => b.vezes - a.vezes).slice(0, VARIANTES_MAX).map(melhor));
  const substancias = [...new Set(itens.flatMap(item => item.slice(1)))].sort((a, b) => a.localeCompare(b, 'pt-BR')), indice = new Map(substancias.map((nome, i) => [nome, i]));
  return { substancias, itens: itens.map(([nome, ...compostos]) => [nome, ...compostos.map(c => indice.get(c))]).sort((a, b) => a[0].localeCompare(b[0], 'pt-BR') || a[1] - b[1]) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arquivo = process.argv[2];
  let bruto, data;
  if (arquivo) { bruto = await readFile(arquivo); data = (await stat(arquivo)).mtime; }
  else {
    const resposta = await fetch(ORIGEM);
    if (!resposta.ok) throw new Error(`ANVISA respondeu ${resposta.status}.`);
    bruto = Buffer.from(await resposta.arrayBuffer()); data = new Date();
  }
  const { substancias, itens } = montar(lerCsv(new TextDecoder('windows-1252').decode(bruto)));
  if (itens.length < 3000) throw new Error(`Só ${itens.length} nomes: o formato da ANVISA deve ter mudado. Nada foi gravado.`);
  await writeFile(SAIDA, `${JSON.stringify({ fonte: ORIGEM, atualizado: data.toISOString().slice(0, 10), substancias, itens })}\n`);
  console.log(`${itens.length} nomes, ${substancias.length} substâncias, ${Math.round((await stat(SAIDA)).size / 1024)} KB.`);
}
