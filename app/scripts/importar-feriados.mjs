/*
 * Importa os feriados estaduais e municipais para o app (ADR-008, fase 2). Roda uma vez por ano (`npm run feriados:importar`),
 * escreve arquivos pequenos em `src/data/feriados/` (um por estado, mais a lista de municípios), que entram no app como pedaços carregados sob demanda, e a licença em `public/feriados/`.
 * O app nunca consulta serviço de terceiros com a cidade da pessoa.
 *
 * Fonte: https://github.com/joaopbini/feriados-brasil (MIT), que por sua vez compila fontes públicas. Os feriados municipais
 * dessa base são incompletos (cobre uns 70% dos municípios) e parte dos nomes é genérica: por isso a pessoa sempre pode corrigir
 * à mão. Datas fixas se repetem todo ano; os móveis (Carnaval, Sexta-feira Santa, Corpus Christi) o app já calcula.
 *
 * Uso: node scripts/importar-feriados.mjs [ano]   (padrão: o ano de hoje e o seguinte, quando existir)
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = 'https://raw.githubusercontent.com/joaopbini/feriados-brasil/master';
const SAIDA = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'feriados');
const LICENCA = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'feriados');
const UF_DO_CODIGO = { 11: 'RO', 12: 'AC', 13: 'AM', 14: 'RR', 15: 'PA', 16: 'AP', 17: 'TO', 21: 'MA', 22: 'PI', 23: 'CE', 24: 'RN', 25: 'PB', 26: 'PE', 27: 'AL', 28: 'SE', 29: 'BA',
  31: 'MG', 32: 'ES', 33: 'RJ', 35: 'SP', 41: 'PR', 42: 'SC', 43: 'RS', 50: 'MS', 51: 'MT', 52: 'GO', 53: 'DF' };
/** Datas fixas que o app já tem como feriado nacional: não se repetem como locais. */
const NACIONAIS_FIXOS = new Set(['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25']);
/** Datas móveis: o app calcula pela Páscoa e elas mudam todo ano, então não se copiam do ano da base. */
const MOVEIS = /carnaval|cinzas|paix[aã]o|sexta-feira santa|corpus|p[aá]scoa/i;

const baixar = async caminho => {
  const resposta = await fetch(`${RAIZ}/${caminho}`);
  if (!resposta.ok) return null;
  return resposta.text();
};

/** CSV com campos entre aspas (a descrição tem vírgulas). */
function linhasDoCsv(texto) {
  const linhas = [];
  let campo = '', linha = [], aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) { if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; } else if (c === '"') aspas = false; else campo += c; continue; }
    if (c === '"') aspas = true;
    else if (c === ',') { linha.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && texto[i + 1] === '\n') i++; linha.push(campo); campo = ''; if (linha.some(Boolean)) linhas.push(linha); linha = []; }
    else campo += c;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
  return linhas;
}

const ano = Number(process.argv[2]) || new Date().getFullYear();
const anos = [ano + 1, ano];
const licenca = await baixar('LICENSE');
if (!licenca || !/MIT License/i.test(licenca)) throw new Error('Não achei a licença MIT da base: confira a fonte antes de importar.');

const municipiosCsv = await baixar('dados/localizacao/municipios/municipios.csv');
if (!municipiosCsv) throw new Error('Não consegui baixar a lista de municípios.');
const municipios = linhasDoCsv(municipiosCsv).filter(l => /^\d{7}$/.test(l[0])).map(l => [l[0], l[1], UF_DO_CODIGO[l[5]] ?? UF_DO_CODIGO[l[0].slice(0, 2)]]);

const porUf = new Map(Object.values(UF_DO_CODIGO).map(uf => [uf, { estado: new Map(), cidades: new Map() }]));
const anosUsados = [], cidadesFeitas = new Set(), estadosFeitos = new Set();
const guardar = (mapa, md, nome) => { if (!MOVEIS.test(nome) && !NACIONAIS_FIXOS.has(md) && !mapa.has(md)) mapa.set(md, nome); };
for (const a of anos) {
  const municipal = await baixar(`dados/feriados/municipal/csv/${a}.csv`);
  const estadual = await baixar(`dados/feriados/estadual/csv/${a}.csv`);
  if (!municipal && !estadual) continue;
  anosUsados.push(a);
  // Cada município (e cada estado) fica com os dias do ano mais novo em que aparece: os anos vêm do mais novo ao mais velho.
  const cidadesDoAno = new Set(), estadosDoAno = new Set();
  for (const [data, nome, , , uf, ibge] of linhasDoCsv(municipal ?? '')) {
    const m = /^(\d{2})\/(\d{2})\/\d{4}$/.exec(data);
    if (!m || !/^\d{7}$/.test(ibge) || !porUf.has(uf) || cidadesFeitas.has(ibge)) continue;
    cidadesDoAno.add(ibge);
    const cidade = porUf.get(uf).cidades.get(ibge) ?? new Map();
    porUf.get(uf).cidades.set(ibge, cidade);
    guardar(cidade, `${m[2]}-${m[1]}`, nome === 'Feriado Municipal' ? 'Feriado municipal' : nome.trim());
  }
  for (const [data, nome, , , uf] of linhasDoCsv(estadual ?? '')) {
    const m = /^(\d{2})\/(\d{2})\/\d{4}$/.exec(data);
    if (!m || !porUf.has(uf) || estadosFeitos.has(uf)) continue;
    estadosDoAno.add(uf);
    guardar(porUf.get(uf).estado, `${m[2]}-${m[1]}`, nome.trim());
  }
  for (const ibge of cidadesDoAno) cidadesFeitas.add(ibge);
  for (const uf of estadosDoAno) estadosFeitos.add(uf);
}
if (!anosUsados.length) throw new Error(`A base não tem feriados de ${anos.join(' nem ')}.`);

await mkdir(SAIDA, { recursive: true });
await mkdir(LICENCA, { recursive: true });
const lista = mapa => [...mapa].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([md, nome]) => ({ md, nome }));
let comMunicipio = 0;
for (const [uf, dados] of porUf) {
  const cidades = {};
  for (const [ibge, mapa] of dados.cidades) if (mapa.size) { cidades[ibge] = lista(mapa); comMunicipio++; }
  await writeFile(join(SAIDA, `${uf}.json`), JSON.stringify({ uf, estado: lista(dados.estado), cidades }));
}
await writeFile(join(SAIDA, 'municipios.json'), JSON.stringify(municipios));
await writeFile(join(LICENCA, 'LICENCA.txt'), `Feriados estaduais e municipais: dados de https://github.com/joaopbini/feriados-brasil (compilados de fontes públicas), importados em ${new Date().toISOString().slice(0, 10)} a partir dos anos ${anosUsados.join(', ')}.\n\n${licenca.trim()}\n`);
console.log(`Importado: ${municipios.length} municípios, ${comMunicipio} com feriado próprio, anos ${anosUsados.join(' e ')}. Arquivos em ${SAIDA}.`);
