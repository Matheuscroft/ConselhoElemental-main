// Transforma o levantamento das tradições (docs/01-Domain-Core/05) nas fichas do Compêndio (ADR-031, fase 8).
// Uso: node scripts/gerar-compendio.mjs. O teste tests/altar/compendio.test.mjs acusa se as fichas ficarem para trás.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const ORIGEM = 'docs/01-Domain-Core/05-Tradicoes-e-Praticas-Magicas.md', DESTINO = 'src/data/compendio.json';
const DUVIDA = /⚠|\(por conferir\)|\ba conferir\b|\bpor conferir\b|\(conferir[^)]*\)/i;

/** Links do Markdown, inclusive os que têm parênteses no endereço. */
export const linksDe = texto => [...texto.matchAll(/\[([^\]]+)\]\((https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\)/g)].map(([, nome, url]) => ({ nome, url }));
export const limpar = texto => texto
  .replace(/\s*\((?:\[[^\]]+\]\((?:[^\s()]|\([^\s()]*\))+\)(?:,\s*)?)+[^()]*\)/g, '')
  .replace(/\[([^\]]+)\]\((?:[^\s()]|\([^\s()]*\))+\)/g, '$1')
  .replace(/\s*\([^()]*(?:\ba conferir|\bpor conferir|\bseç(?:ão|ões) )[^()]*\)/gi, '')
  .replace(/⚠/g, '').replace(/\*\*|\*/g, '').replace(/\s+/g, ' ').replace(/\s+([,.;])/g, '$1').trim();

const celulas = linha => linha.trim().replace(/^\||\|$/g, '').split('|').map(item => item.trim());
/** As tabelas de um trecho: cabeçalho e linhas. */
function tabelasDe(trecho) {
  const tabelas = []; let atual = null;
  for (const linha of trecho.split('\n')) {
    if (!linha.startsWith('|')) { atual = null; continue; }
    if (/^\|[\s|:-]+\|$/.test(linha.trim())) continue;
    if (atual) atual.linhas.push(celulas(linha)); else tabelas.push(atual = { cabecalho: celulas(linha), linhas: [] });
  }
  return tabelas;
}

const maiuscula = texto => texto ? texto[0].toUpperCase() + texto.slice(1) : texto;
const semFonte = texto => texto === '—' || !texto ? undefined : texto;
export function gerar(markdown) {
  const secoes = new Map(markdown.replace(/\r/g, '').split(/^## /m).slice(1).map(texto => [Number(texto.match(/^(\d+)\./)?.[1]), texto]));
  const fichas = [];
  for (let numero = 1; numero <= 9; numero++) for (const { cabecalho, linhas } of tabelasDe(secoes.get(numero))) {
    if (cabecalho[0] !== 'Tradição') continue;
    const em = nome => cabecalho.findIndex(item => item.startsWith(nome)), praticas = em('Práticas');
    for (const linha of linhas) fichas.push({
      nome: limpar(linha[0]), texto: maiuscula(limpar(linha[em('Origem')])), ...(praticas > 0 && semFonte(limpar(linha[praticas])) ? { praticas: limpar(linha[praticas]) } : {}),
      nivel: linha[em('Nível')], fontes: linksDe(linha[em('Fonte')]), ...(DUVIDA.test(linha.join('|')) ? { duvida: true } : {}),
    });
  }
  // Os temas: cada tabela das outras seções vira uma lista, com o nome na primeira coluna e o resto em frases.
  const listas = {};
  const guardar = (id, tabela, frase) => { listas[id] = tabela.linhas.map(linha => ({ nome: limpar(linha[0]), texto: maiuscula(frase(linha.map(limpar))), fontes: linksDe(linha.join(' ')), ...(DUVIDA.test(linha.join('|')) ? { duvida: true } : {}) })); };
  const parte = (numero, titulo) => tabelasDe(secoes.get(numero).split(/^### /m).find(texto => texto.startsWith(titulo)));
  const [planetas] = tabelasDe(secoes.get(10)), [obra, preparos] = tabelasDe(secoes.get(11)), [leis] = tabelasDe(secoes.get(12)), [corpos] = tabelasDe(secoes.get(13)), [elementos] = tabelasDe(secoes.get(18));
  listas.planetas = planetas.linhas.map(linha => linha.map(limpar)).map(([dia, planeta, metal, temas, agrippa, esfera]) => ({ nome: planeta, texto: `${dia}. Metal: ${metal.toLowerCase()}. Temas de hoje: ${temas}. Em Agrippa, no século XVI: ${agrippa}. Na cabala hermética: ${esfera}`, fontes: [] }));
  const segunda = linha => linha[1];
  guardar('obra', obra, segunda); guardar('preparos', preparos, segunda); guardar('leis', leis, segunda); guardar('corpos', corpos, segunda); guardar('elementos', elementos, segunda);
  guardar('geometria', parte(19, 'Geometria')[0], segunda); guardar('numeros', parte(19, 'Números')[0], segunda); guardar('sons', parte(19, 'Sons')[0], segunda);
  guardar('anjos', parte(19, 'Anjos')[0], segunda); guardar('simbolos', parte(19, 'Símbolos')[0], segunda);
  // Pedras e ervas: listas próprias, com o cuidado em separado. `cuidado` vazio não quer dizer segura.
  for (const [id, numero] of [['pedras', 21], ['ervas', 22]]) listas[id] = tabelasDe(secoes.get(numero))[0].linhas.map(linha => {
    const [nome, texto, cuidado] = linha.map(limpar);
    return { nome, texto: maiuscula(texto), ...(semFonte(cuidado) ? { cuidado: maiuscula(cuidado) } : {}), fontes: linksDe(linha.join(' ')), ...(DUVIDA.test(linha.join('|')) ? { duvida: true } : {}) };
  });
  return { fichas, listas };
}
export const emTexto = dados => `${JSON.stringify(dados, null, 1)}\n`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dados = gerar(readFileSync(ORIGEM, 'utf8'));
  writeFileSync(DESTINO, emTexto(dados));
  console.log(`${dados.fichas.length} fichas, ${Object.keys(dados.listas).length} listas.`);
}
