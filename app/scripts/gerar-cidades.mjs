/*
 * Gera `src/data/astrologia/cidades.json`, a lista de cidades de nascimento do Astrolábio (ADR-013): os lugares do Brasil e as
 * maiores cidades do mundo, com latitude, longitude e fuso IANA. Entra no app como pedaço carregado sob demanda; o app nunca
 * consulta serviço de terceiros com a cidade da pessoa.
 *
 * Fonte: GeoNames (https://download.geonames.org/export/dump/), licença CC BY 4.0. O crédito aparece na tela do cadastro e em
 * `public/astrologia/LICENSE-GeoNames.txt`.
 *
 * Uso: baixar e abrir `cities500.zip` numa pasta temporária, e então
 *   node scripts/gerar-cidades.mjs <caminho de cities500.txt>
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = join(dirname(fileURLToPath(import.meta.url)), '..');
const origem = process.argv[2];
if (!origem) throw new Error('Informe o caminho de cities500.txt.');

const UF_DO_ADMIN1 = {
  '01': 'AC', '02': 'AL', '03': 'AP', '04': 'AM', '05': 'BA', '06': 'CE', '07': 'DF', '08': 'ES', 11: 'MS', 13: 'MA', 14: 'MT', 15: 'MG', 16: 'PA', 17: 'PB',
  18: 'PR', 20: 'PI', 21: 'RJ', 22: 'RN', 23: 'RS', 24: 'RO', 25: 'RR', 26: 'SC', 27: 'SP', 28: 'SE', 29: 'GO', 30: 'PE', 31: 'TO',
};
/** Bairros, ruínas e lugares abandonados não são cidade de nascimento. */
const FORA = new Set(['PPLX', 'PPLQ', 'PPLH', 'PPLW', 'PPLCH', 'PPLL']);
/** Nomes em português, usados só quando o próprio GeoNames os lista como nome daquela cidade. */
const EM_PORTUGUES = [
  'Lisboa', 'Londres', 'Nova Iorque', 'Roma', 'Tóquio', 'Pequim', 'Moscou', 'Milão', 'Munique', 'Genebra', 'Viena', 'Praga', 'Varsóvia', 'Copenhague', 'Estocolmo',
  'Atenas', 'Cidade do México', 'Florença', 'Veneza', 'Nápoles', 'Turim', 'Colônia', 'Hamburgo', 'Berlim', 'Bruxelas', 'Antuérpia', 'Amsterdã', 'Haia', 'Zurique',
  'Berna', 'Edimburgo', 'Nova Délhi', 'Bombaim', 'Xangai', 'Seul', 'Bangcoc', 'Teerã', 'Bagdá', 'Damasco', 'Beirute', 'Argel', 'Túnis', 'Quioto', 'Marselha',
  'Sevilha', 'Cracóvia', 'Budapeste', 'Bucareste', 'Belgrado', 'Sófia', 'Helsinque', 'Oslo', 'Cidade do Cabo', 'Joanesburgo', 'Nairóbi', 'Assunção', 'Montevidéu',
  'Santiago do Chile', 'Cidade da Guatemala', 'Filadélfia', 'Nova Orleans',
];

const semAcento = (texto) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’']/g, ' ').replace(/[-\s]+/g, ' ').trim();
const nomeDoPais = new Intl.DisplayNames(['pt-BR'], { type: 'region' });
const linhas = (await readFile(origem, 'utf8')).split('\n').filter(Boolean).map((linha) => {
  const c = linha.split('\t');
  return { nome: c[1], outros: c[3].split(','), latitude: Number(c[4]), longitude: Number(c[5]), tipo: c[7], pais: c[8], admin1: c[10], populacao: Number(c[14]), fuso: c[17] };
});

// A lista de municípios que o app já tem (feriados) serve de conferência e dá o nome oficial.
const municipios = JSON.parse(await readFile(join(APP, 'src', 'data', 'feriados', 'municipios.json'), 'utf8'));
const junto = (texto) => semAcento(texto).replace(/ /g, '');
const distancia = (a, b) => {
  let anterior = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const linha = [i];
    for (let j = 1; j <= b.length; j += 1) linha[j] = Math.min(anterior[j] + 1, linha[j - 1] + 1, anterior[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    anterior = linha;
  }
  return anterior[b.length];
};
const brasileiras = linhas.filter((c) => c.pais === 'BR' && UF_DO_ADMIN1[c.admin1]);
const oficiais = new Set(municipios.map(([, nome, uf]) => `${junto(nome)}|${uf}`));
const achadas = new Set(brasileiras.filter((c) => !FORA.has(c.tipo)).map((c) => `${junto(c.nome)}|${UF_DO_ADMIN1[c.admin1]}`));
/** Municípios que o GeoNames chama de outro jeito. */
const OUTRO_NOME = { 'Augusto Severo (Campo Grande)|RN': 'Campo Grande', 'Januário Cicco (Boa Saúde)|RN': 'Boa Saúde', 'Fernando de Noronha|PE': 'Fernando de Noronha (Distrito Estadual)' };
const faltando = [];
for (const [, nome, uf] of municipios) {
  const alvo = junto(nome);
  if (achadas.has(`${alvo}|${uf}`)) continue;
  const daqui = brasileiras.filter((c) => UF_DO_ADMIN1[c.admin1] === uf && !oficiais.has(`${junto(c.nome)}|${uf}`));
  // Nesta ordem: o nome conhecido; outro nome que o GeoNames já registra; grafia com até duas letras de diferença; o mesmo nome
  // marcado como bairro; o mesmo nome marcado num estado que não tem município assim (erro de divisa na fonte).
  const apelido = OUTRO_NOME[`${nome}|${uf}`];
  const noOutroEstado = brasileiras.filter((c) => !FORA.has(c.tipo) && junto(c.nome) === alvo && !oficiais.has(`${alvo}|${UF_DO_ADMIN1[c.admin1]}`));
  const cidade = (apelido ? daqui.find((c) => c.nome === apelido) : undefined) ?? daqui.find((c) => !FORA.has(c.tipo) && c.outros.some((o) => junto(o) === alvo))
    ?? daqui.filter((c) => !FORA.has(c.tipo) && alvo.length > 6 && distancia(junto(c.nome), alvo) <= 2).sort((a, b) => distancia(junto(a.nome), alvo) - distancia(junto(b.nome), alvo))[0]
    ?? brasileiras.find((c) => UF_DO_ADMIN1[c.admin1] === uf && FORA.has(c.tipo) && junto(c.nome) === alvo)
    ?? (noOutroEstado.length === 1 ? noOutroEstado[0] : undefined);
  if (!cidade) { faltando.push(`${nome} (${uf})`); continue; }
  cidade.nome = nome;
  cidade.admin1 = Object.keys(UF_DO_ADMIN1).find((codigo) => UF_DO_ADMIN1[codigo] === uf);
  cidade.tipo = 'PPL';
  achadas.add(`${alvo}|${uf}`);
}

const escolhidas = linhas.filter((c) => !FORA.has(c.tipo) && c.fuso && (
  c.pais === 'BR' ? !!UF_DO_ADMIN1[c.admin1]
    : c.pais === 'PT' ? c.populacao >= 20000
      : c.populacao >= 100000 || c.tipo === 'PPLC'
)).sort((a, b) => b.populacao - a.populacao || a.nome.localeCompare(b.nome, 'pt-BR'));

const usados = new Set();
for (const apelido of EM_PORTUGUES) {
  const cidade = escolhidas.find((c) => c.pais !== 'BR' && c.nome !== apelido && c.outros.includes(apelido) && !usados.has(c));
  if (cidade) { cidade.nome = apelido; usados.add(cidade); }
}

/** Municípios que o GeoNames não traz com o nome do município. Centro do município, pela API de malhas do IBGE (servicodados.ibge.gov.br). */
const DO_IBGE = [
  ["Nova Brasil\u00e2ndia D'Oeste", 'RO', -11.6431, -62.2802],
  ['Gra\u00e7a Aranha', 'MA', -5.4148, -44.3181],
  ['Tururu', 'CE', -3.5511, -39.4057],
  ['Pil\u00f5es', 'RN', -6.2866, -38.0292],
  ['Juazeirinho', 'PB', -7.0549, -36.5585],
  ['Joca Claudino', 'PB', -6.4771, -38.4809],
  ['Palmeira dos \u00cdndios', 'AL', -9.4182, -36.6057],
  ['Mesquita', 'RJ', -22.7993, -43.4523],
  ['Mundo Novo', 'MS', -23.9427, -54.2742],
];
const fusoDaUf = (uf) => { const f = {}; for (const c of escolhidas) if (c.pais === 'BR' && UF_DO_ADMIN1[c.admin1] === uf) f[c.fuso] = (f[c.fuso] ?? 0) + 1; return Object.entries(f).sort((x, y) => y[1] - x[1])[0][0]; };
for (const [nome, uf, latitude, longitude] of DO_IBGE) {
  if (!escolhidas.some((c) => c.pais === 'BR' && UF_DO_ADMIN1[c.admin1] === uf && semAcento(c.nome) === semAcento(nome))) escolhidas.push({ nome, admin1: Object.keys(UF_DO_ADMIN1).find((k) => UF_DO_ADMIN1[k] === uf), pais: 'BR', latitude, longitude, fuso: fusoDaUf(uf), populacao: 0, tipo: 'PPL', outros: [] });
}

const fusos = [];
const regioes = [];
const indice = (lista, valor) => { const i = lista.indexOf(valor); return i < 0 ? lista.push(valor) - 1 : i; };
const vistos = new Set();
const cidades = [];
for (const c of escolhidas) {
  const regiao = c.pais === 'BR' ? UF_DO_ADMIN1[c.admin1] : nomeDoPais.of(c.pais);
  // Dois lugares com o mesmo nome na mesma região: fica o mais populoso.
  const chave = `${semAcento(c.nome)}|${regiao}|${c.pais === 'BR' ? '' : c.admin1}`;
  if (vistos.has(chave)) continue;
  vistos.add(chave);
  cidades.push([c.nome, indice(regioes, regiao), Math.round(c.latitude * 1e4) / 1e4, Math.round(c.longitude * 1e4) / 1e4, indice(fusos, c.fuso)]);
}

await mkdir(join(APP, 'src', 'data', 'astrologia'), { recursive: true });
await writeFile(join(APP, 'src', 'data', 'astrologia', 'cidades.json'), `${JSON.stringify({ fonte: 'GeoNames, CC BY 4.0', fusos, regioes, cidades })}\n`);
await mkdir(join(APP, 'public', 'astrologia'), { recursive: true });
await writeFile(join(APP, 'public', 'astrologia', 'LICENSE-GeoNames.txt'), [
  'A lista de cidades do Astrolábio é um recorte de dados do GeoNames (https://www.geonames.org/),',
  'licenciados sob Creative Commons Attribution 4.0 (https://creativecommons.org/licenses/by/4.0/).',
  'Alterações: filtramos os lugares, arredondamos as coordenadas e ajustamos alguns nomes para o português.',
  'Os dados são fornecidos "como estão", sem garantia de exatidão ou de completude.',
  '',
].join('\n'));

console.log(`${cidades.length} cidades, ${fusos.length} fusos. Municípios sem nome igual na lista: ${faltando.length} de ${municipios.length} (os do IBGE entram à parte).`);
console.log(faltando.join('; '));
