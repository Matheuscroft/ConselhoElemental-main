/**
 * As capas das páginas na aba Explorar (AJ.53): 480 × 360, tiradas do desenho que a página já tem. Cena vira recorte; selo, runa e figura
 * solta vão num fundo de noite. Rodar com `node scripts/desenhos/capas.mjs [ids]`, depois de trocar um desenho. Grava em `public/compendio/capas/`.
 */
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const L = 480, A = 360, DE = 'public/compendio/', PARA = `${DE}capas/`;
/** `[desenho, onde fica o meio do recorte na altura]`. */
const CENAS = {
  magia: ['magia/cenas/prisma', .5], opostos: ['opostos/cenas/estrela', .5], energia: ['energia/cenas/paisagem', .4], guarani: ['guarani/cenas/noite-ipe', .5], yanomami: ['yanomami/cenas/xapiri', .5], ceu: ['ceu/cenas/caminho-da-anta', .5], pocoes: ['pocoes/cenas/estante', .3], alquimia: ['alquimia/cenas/laboratorio', .5], cerimonial: ['cerimonial/cenas/templo', .5], geomancia: ['geomancia/cenas/bandeja', .5], gnosticismo: ['gnosticismo/cenas/mapa', .3], teosofia: ['teosofia/cenas/corpos', .42], natural: ['natural/cenas/horto', .45],
  bruxaria: ['bruxaria/cenas/casa', .5], wicca: ['wicca/cenas/altar', .5], elemental: ['elemental/cenas/ilha', .4], budismo: ['budismo/cenas/jardim', .45], hinduismo: ['hinduismo/cenas/rio', .4], yoga: ['yoga/cenas/montanha', .35],
  kundalini: ['kundalini/cenas/corpo', .5], goecia: ['goecia/cenas/vaso', .5], teurgia: ['teurgia/cenas/jardim', .4], angelica: ['angelica/cenas/viajante-asas', .4], taoismo: ['taoismo/cenas/montanha', .4], iching: ['iching/cenas/baixo-lago', .5], fengshui: ['fengshui/cenas/casa', .5], egito: ['egito/cenas/noite', .45], mesopotamia: ['mesopotamia/cenas/cidade', .28], cabala: ['cabala/cenas/pomar', .3], sonhos: ['sonhos/cenas/campo', .3], jung: ['jung/cenas/ilha', .24], protecao: ['protecao/cenas/castelo', .3], talismas: ['talismas/cenas/oficina', .56], videncia: ['videncia/cenas/sala', .42], grecia: ['grecia/cenas/mapa', .3], nordica: ['nordica/cenas/yggdrasil', .35],
  celta: ['celta/cenas/bosque', .45], popular: ['popular/cenas/vila', .4], cristianismo: ['cristianismo/cenas/mesa', .5], isla: ['isla/cenas/giro', .5], espiritismo: ['espiritismo/cenas/centro-chegada', .5], umbanda: ['umbanda/cenas/gira-canto', .5], candomble: ['candomble/cenas/paisagem', .34], quimbanda: ['quimbanda/cenas/encruza-3', .5], caos: ['caos/cenas/estrela', .5], som: ['som/cenas/vale', .45], guarda: ['guarda/cenas/roda', .5], hermetismo: ['alquimia/cenas/ouroboros', .5],
};
/** `[desenho, x, y, tamanho]`, em pontos da capa. */
const roda = (nomes, raio, lado) => nomes.map((nome, i) => { const ang = -Math.PI / 2 + i * 2 * Math.PI / nomes.length; return [nome, L / 2 + Math.cos(ang) * raio * 1.35, A / 2 + Math.sin(ang) * raio, lado]; });
const SOLTAS = {
  roda: roda(['yule', 'imbolc', 'ostara', 'beltane', 'litha', 'lughnasadh', 'mabon', 'samhain'].map(id => `sabas/${id}`), 122, 108),
  fases: roda(['madeira', 'fogo', 'terra', 'metal', 'agua'].map(id => `fases/${id}`), 106, 132),
  planetas: [['planetas/sol', 240, 180, 300]],
  espiritos: [['selos/bael', 240, 180, 290]],
  anjos: [['anjos/miguel', 240, 84, 340], ['anjos/gabriel', 240, 180, 340], ['anjos/rafael', 240, 276, 340]],
  runas: [['runas/fehu', 110, 180, 190], ['runas/raidho', 370, 180, 190], ['runas/algiz', 240, 180, 250]],
  pedras: [['pedras/quartzo-rosa', 122, 200, 180], ['pedras/cristal-de-rocha', 358, 200, 180], ['pedras/ametista', 240, 172, 240]],
  ervas: [['ervas/alecrim', 116, 184, 210], ['ervas/lavanda', 364, 184, 210], ['ervas/arruda', 240, 180, 270]],
};
const fundo = `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${A}"><defs><radialGradient id="f" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#2f3f78"/><stop offset=".6" stop-color="#141d40"/><stop offset="1" stop-color="#0a1024"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#f)"/>${Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 137.5) % L}" cy="${(i * 89.3) % A}" r="${i % 4 ? .9 : 1.7}" fill="#fff" opacity="${i % 3 ? .35 : .7}"/>`).join('')}`;
/** A Árvore da Vida não tem cena: dez esferas e 22 caminhos, no traço da página. */
const arvore = () => {
  const E = [[240, 34], [310, 80], [170, 80], [310, 146], [170, 146], [240, 184], [310, 232], [170, 232], [240, 272], [240, 328]], cores = ['#ffffff', '#b9bfd0', '#4a3f66', '#5b8ff0', '#e2574c', '#ffd35c', '#4fbf7d', '#f29a45', '#a77be8', '#b98d5a'];
  const caminhos = [[0, 1], [0, 2], [0, 5], [1, 2], [1, 5], [1, 3], [2, 5], [2, 4], [3, 4], [3, 5], [3, 6], [4, 5], [4, 7], [5, 6], [5, 8], [5, 7], [6, 7], [6, 8], [6, 9], [7, 8], [7, 9], [8, 9]];
  return `${fundo}<g stroke="#e6cf96" stroke-width="3" opacity=".75">${caminhos.map(([a, b]) => `<path d="M${E[a]}L${E[b]}"/>`).join('')}</g>${E.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="21" fill="${cores[i]}" stroke="#f3dfa9" stroke-width="3"/><circle cx="${x - 6}" cy="${y - 7}" r="6" fill="#fff" opacity=".45"/>`).join('')}</svg>`;
};
const recorte = async ([nome, meio]) => { const cena = sharp(`${DE}${nome}.webp`), { width, height } = await cena.metadata(), alto = Math.min(height, Math.round(width * A / L)); return cena.extract({ left: 0, top: Math.round(Math.max(0, Math.min(height - alto, height * meio - alto / 2))), width, height: alto }).resize(L, A, { fit: 'cover' }); };
const montar = async figuras => sharp(Buffer.from(`${fundo}</svg>`)).composite(await Promise.all(figuras.map(async ([nome, x, y, lado]) => ({ input: await sharp(`${DE}${nome}.webp`).resize(lado, lado, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer(), left: Math.round(x - lado / 2), top: Math.round(y - lado / 2) }))));

/** O corpo da Kundalini é só a silhueta: as sete flores vêm da página, e aqui viram sete luzes. */
const luzes = `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${A}"><path d="M240 24V336" stroke="#f3dfa9" stroke-width="3" opacity=".6"/>${['#c79bff', '#7f8cff', '#5cc8ff', '#5fd68a', '#ffd95c', '#ff9d4d', '#ff6b5e'].map((cor, i) => `<circle cx="240" cy="${30 + i * 50}" r="24" fill="${cor}" opacity=".28"/><circle cx="240" cy="${30 + i * 50}" r="12" fill="${cor}" stroke="#fff" stroke-width="2"/>`).join('')}</svg>`;

/** Na bandeja da geomancia os pontos são da página: aqui, três figuras (uma, duas marcas por linha) furadas na areia. */
const furos = [[1, 1, 2, 2], [2, 1, 1, 2], [2, 2, 1, 1]].flatMap((figura, f) => figura.flatMap((quantos, i) => (quantos === 1 ? [0] : [-22, 22]).map(dx => [110 + f * 130 + dx, 78 + i * 68])));
const pontos = `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${A}">${furos.map(([x, y]) => `<circle cx="${x}" cy="${y + 2}" r="15" fill="#fff3d0" opacity=".8"/><circle cx="${x}" cy="${y}" r="13" fill="#7a4d22"/><circle cx="${x}" cy="${y + 3}" r="9" fill="#96632f"/>`).join('')}</svg>`;

/** Os dois triângulos dos opostos são da página: aqui, já juntos. */
const estrela = `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${A}"><defs><radialGradient id="e"><stop offset="0" stop-color="#fff3cf" stop-opacity=".85"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient></defs><circle cx="240" cy="180" r="110" fill="url(#e)"/>${[[1, '#ffc08a', '#ff8a4a'], [-1, '#a8d4ff', '#4a94ff']].map(([s, fio, cor]) => `<polygon points="240,${180 - s * 140} ${240 + 121},${180 + s * 70} ${240 - 121},${180 + s * 70}" fill="${cor}" fill-opacity=".32" stroke="${fio}" stroke-width="7" stroke-linejoin="round"/>`).join('')}</svg>`;
const POR_CIMA = { kundalini: luzes, geomancia: pontos, opostos: estrela };

const pedidas = process.argv.slice(2), ids = [...Object.keys(CENAS), ...Object.keys(SOLTAS), 'arvore'].filter(id => !pedidas.length || pedidas.includes(id));
await mkdir(PARA, { recursive: true });
for (const id of ids) { const capa = POR_CIMA[id] ? sharp(await (await recorte(CENAS[id])).png().toBuffer()).composite([{ input: Buffer.from(POR_CIMA[id]) }]) : id === 'arvore' ? sharp(Buffer.from(arvore())) : CENAS[id] ? await recorte(CENAS[id]) : await montar(SOLTAS[id]), { size } = await capa.webp({ quality: 76, effort: 6 }).toFile(`${PARA}${id}.webp`); console.log(id, `${(size / 1024).toFixed(1)} KB`); }
