/** Pinta as cenas da página da Bruxaria em `public/compendio/bruxaria/cenas` ou, com `--wicca`, `--alquimia`, `--teosofia`, `--budismo`, `--hinduismo`, `--nordica`, `--celta`, `--elemental`, `--popular`, `--natural`, `--som`, `--fengshui`, `--gnosticismo`, `--geomancia`, `--mesopotamia`, `--cabala`, `--sonhos`, `--jung`, `--taoismo`, `--egito`, `--grecia`, `--caos`, `--iching`, `--cerimonial`, `--guarda`, `--magia`, `--yoga`, `--kundalini`, `--goecia`, `--teurgia`, `--angelica`, `--umbanda`, `--candomble`, `--quimbanda`, `--companhia`, `--espiritismo` ou `--cristianismo`, as de cada uma dessas páginas, em `public/compendio/<nome>/cenas` (as da companhia ficam com as da guarda). Antes, as peças: `desenhar-pedras.mjs --bruxaria`, `--alquimia` e `--budismo`. Uso: node scripts/desenhos/desenhar-cenas.mjs [--wicca|--alquimia|--teosofia|--budismo|--hinduismo|--nordica|--celta|--elemental|--popular|--fengshui|--taoismo|--egito|--grecia|--caos|--iching|--cerimonial|--guarda] [ids…] [--prova pasta] */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import puppeteer from 'puppeteer';
import sharp from 'sharp';
import { CENAS as DA_BRUXARIA } from './cenas-da-bruxaria.mjs';
import { CENAS_DO_BUDISMO } from './cenas-do-budismo.mjs';
import { CENAS_DO_HINDUISMO } from './cenas-do-hinduismo.mjs';
import { CENAS_DA_NORDICA } from './cenas-da-nordica.mjs';
import { CENAS_DA_CELTA } from './cenas-da-celta.mjs';
import { CENAS_ELEMENTAIS } from './cenas-elementais.mjs';
import { CENAS_DO_FENGSHUI } from './cenas-do-fengshui.mjs';
import { CENAS_POPULARES } from './cenas-populares.mjs';
import { CENAS_DA_ALQUIMIA } from './cenas-da-alquimia.mjs';
import { CENAS_DA_TEOSOFIA } from './cenas-da-teosofia.mjs';
import { CENAS_DO_EGITO } from './cenas-do-egito.mjs';
import { CENAS_DO_TAOISMO } from './cenas-do-taoismo.mjs';
import { CENAS_DA_WICCA } from './cenas-da-wicca.mjs';

const args = process.argv.slice(2), prova = args.includes('--prova') ? args[args.indexOf('--prova') + 1] : null;
const ids = args.filter(arg => !arg.startsWith('--') && arg !== prova), wicca = args.includes('--wicca'), alquimia = args.includes('--alquimia'), teosofia = args.includes('--teosofia'), geomancia = args.includes('--geomancia'), jung = args.includes('--jung'), sonhos = jung || args.includes('--sonhos'), cabala = sonhos || args.includes('--cabala'), mesopotamia = cabala || args.includes('--mesopotamia'), opostos = args.includes('--opostos'), gnosticismo = geomancia || mesopotamia || opostos || args.includes('--gnosticismo'), fengshui = gnosticismo || args.includes('--fengshui'), popular = fengshui || args.includes('--popular'), corpo = args.includes('--corpo'), terreiro = ['umbanda', 'candomble', 'quimbanda', 'companhia', 'espiritismo', 'cristianismo'].find(nome => args.includes(`--${nome}`)), som = terreiro || args.includes('--som'), natural = som || args.includes('--natural'), elemental = popular || corpo || natural || args.includes('--elemental'), celta = elemental || args.includes('--celta'), nordica = celta || args.includes('--nordica'), hinduismo = nordica || args.includes('--hinduismo'), budismo = hinduismo || args.includes('--budismo'), taoismo = args.includes('--taoismo'), egito = args.includes('--egito'), caos = args.includes('--caos'), iching = args.includes('--iching'), grecia = args.includes('--grecia'), cerimonial = args.includes('--cerimonial'), goecia = args.includes('--goecia'), teurgia = args.includes('--teurgia'), angelica = args.includes('--angelica'), guarda = goecia || teurgia || angelica || args.includes('--guarda'), magia = args.includes('--magia'), kundalini = args.includes('--kundalini'), yoga = kundalini || args.includes('--yoga'), CENAS = caos || iching || grecia || cerimonial || guarda || magia || yoga || natural ? null : egito ? CENAS_DO_EGITO : taoismo ? CENAS_DO_TAOISMO : fengshui ? CENAS_DO_FENGSHUI : popular ? CENAS_POPULARES : elemental ? CENAS_ELEMENTAIS : celta ? CENAS_DA_CELTA : nordica ? CENAS_DA_NORDICA : hinduismo ? CENAS_DO_HINDUISMO : budismo ? CENAS_DO_BUDISMO : teosofia ? CENAS_DA_TEOSOFIA : alquimia ? CENAS_DA_ALQUIMIA : wicca ? CENAS_DA_WICCA : DA_BRUXARIA, pasta = prova ?? `public/compendio/${terreiro === 'companhia' ? 'guarda' : terreiro ? terreiro : angelica ? 'angelica' : teurgia ? 'teurgia' : goecia ? 'goecia' : som ? 'som' : kundalini ? 'kundalini' : geomancia ? 'geomancia' : jung ? 'jung' : sonhos ? 'sonhos' : cabala ? 'cabala' : mesopotamia ? 'mesopotamia' : opostos ? 'opostos' : gnosticismo ? 'gnosticismo' : yoga ? 'yoga' : magia ? 'magia' : guarda ? 'guarda' : cerimonial ? 'cerimonial' : grecia ? 'grecia' : iching ? 'iching' : caos ? 'caos' : egito ? 'egito' : taoismo ? 'taoismo' : natural ? 'natural' : fengshui ? 'fengshui' : popular ? 'popular' : elemental ? 'elemental' : celta ? 'celta' : nordica ? 'nordica' : hinduismo ? 'hinduismo' : budismo ? 'budismo' : teosofia ? 'teosofia' : alquimia ? 'alquimia' : wicca ? 'wicca' : 'bruxaria'}/cenas`;
await mkdir(pasta, { recursive: true });
// Sem a margem vazia, a sombra encosta no pé de cada peça.
const ler = nome => readFile(new URL(nome, import.meta.url), 'utf8'), fotos = {}, companhia = terreiro === 'companhia' || terreiro === 'espiritismo' || terreiro === 'cristianismo', pecas = terreiro && await ler({ companhia: './cenas-da-companhia.mjs', espiritismo: './cenas-do-espiritismo.mjs', cristianismo: './cenas-do-cristianismo.mjs' }[terreiro] ?? './cenas-dos-terreiros.mjs');
for (const origem of ['public/altar', 'public/compendio/ervas', 'public/compendio/pedras', 'public/compendio/bruxaria', ...(alquimia ? ['public/compendio/alquimia'] : []), ...(budismo ? ['public/compendio/budismo', 'public/compendio/alquimia'] : []), ...(hinduismo ? ['public/compendio/hinduismo'] : []), ...(nordica ? ['public/compendio/nordica'] : []), ...(celta ? ['public/compendio/celta'] : []), ...(elemental ? ['public/compendio/elemental'] : []), ...(popular || natural ? ['public/compendio/popular'] : []), ...(corpo || natural ? ['public/compendio/alquimia'] : []), ...(natural ? ['public/compendio/budismo', 'public/compendio/hinduismo', 'public/compendio/celta'] : [])]) for (const nome of await readdir(origem)) if (nome.endsWith('.webp') && (!pecas || pecas.includes(`'${nome.slice(0, -5)}'`))) fotos[nome.slice(0, -5)] = `data:image/png;base64,${(await sharp(join(origem, nome)).trim().png().toBuffer()).toString('base64')}`;
const navegador = await puppeteer.launch({ headless: true, args: ['--disable-gpu'] });
try {
  const pagina = await navegador.newPage(); pagina.on('pageerror', erro => console.log('ERRO', erro.message));
  await pagina.addScriptTag({ content: `{${(await ler('./ervas.mjs')).replace(/^export /gm, '')}\nwindow.criarPincel = criarPincel;}` });
  await pagina.addScriptTag({ content: `{${(await ler('./cenas-da-bruxaria.mjs')).replace(/^export /gm, '')}\nObject.assign(window, { criarCenario, CENAS, fogueira, lenha });}` });
  if (wicca) await pagina.addScriptTag({ content: `{${(await ler('./cenas-da-wicca.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DA_WICCA;}` });
  if (alquimia || budismo) await pagina.addScriptTag({ content: `{${(await ler('./cenas-da-alquimia.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DA_ALQUIMIA; Object.assign(window, { sol, raios, pedra, chao, solto, pena, ave, parede, pavao, fenix });}` });
  if (budismo) await pagina.addScriptTag({ content: `{${(await ler('./cenas-do-budismo.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DO_BUDISMO; Object.assign(window, { cerejeira, figueira, serras, folhaDagua, aneis, bambuzal, varanda, chuva, degraus, reflexo });}` });
  if (hinduismo) await pagina.addScriptTag({ content: `{${(await ler('./cenas-do-hinduismo.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DO_HINDUISMO; Object.assign(window, { neve });}` });
  if (nordica) await pagina.addScriptTag({ content: `{${(await ler('./cenas-da-nordica.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DA_NORDICA; Object.assign(window, { quadro, faixa, casa, acesa, tronco, freixo, salao, lareira, fiorde, linha, visco, raio, trigo, cachoeira, nevando });}` });
  if (celta) await pagina.addScriptTag({ content: `{${(await ler('./cenas-da-celta.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DA_CELTA; Object.assign(window, { arvore, riacho, salmao, penhasco, bolhas, prado, noite });}` });
  if (elemental) await pagina.addScriptTag({ content: `{${(await ler('./cenas-elementais.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_ELEMENTAIS; Object.assign(window, { fagulhas, janela, vento, papel, vaso, broto, mesa, onda, planice, aneis, nuvens });}` });
  // A roda das qualidades, os gestos, as três forças e as receitas de casa usam os ajudantes da ilha, no mesmo bloco dela.
  if (corpo) await pagina.addScriptTag({ content: `{${`${await ler('./cenas-elementais.mjs')}\n${await ler('./cenas-do-corpo.mjs')}`.replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DO_CORPO; Object.assign(window, { ONDE_FICA });}` });
  if (popular || natural) await pagina.addScriptTag({ content: `{${(await ler('./cenas-populares.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_POPULARES; Object.assign(window, { folhaDeBananeira, caiada, casinha, gente, copoDagua, flor, cesta, milharal, bandeirinhas, pendente, quintal, mar, areiaPraia, toalha });}` });
  if (fengshui) await pagina.addScriptTag({ content: `{${(await ler('./cenas-do-fengshui.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DO_FENGSHUI;}` });
  // O horto usa as pessoas e a cozinha do corpo, no mesmo bloco, e a gente e a cesta da vila.
  if (natural) await pagina.addScriptTag({ content: `{${`${await ler('./cenas-elementais.mjs')}\n${await ler('./cenas-do-corpo.mjs')}\n${await ler('./cenas-da-natural.mjs')}`.replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DA_NATURAL;}` });
  // O vale do som usa o que o horto usa, e o livro e os caminhos dele.
  if (som) await pagina.addScriptTag({ content: `{${`${await ler('./cenas-elementais.mjs')}\n${await ler('./cenas-do-corpo.mjs')}\n${await ler('./cenas-da-natural.mjs')}\n${await ler('./cenas-do-som.mjs')}`.replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DO_SOM;}` });
  // O gnosticismo usa os móveis do feng shui, no mesmo bloco, e as pessoas, o templo e o deserto da Grécia e do Egito.
  if (gnosticismo) {
    await pagina.addScriptTag({ content: `{${`${await ler('./cenas-do-egito.mjs')}\n${await ler('./cenas-da-grecia.mjs')}`.replace(/^export /gm, '')}\nObject.assign(window, { piramide, tocha, monte, curva, suave, fluxo, cobra, dunas, palmeira, papiro, coluna, templo, oliveira, togado, anfora, cachorro, cipreste, louro, barcoAVela, espiga, lira, escaravelho, asaDeOuro });}` });
    await pagina.addScriptTag({ content: `{${`${await ler('./cenas-do-fengshui.mjs')}\n${await ler('./cenas-do-gnosticismo.mjs')}${geomancia || mesopotamia ? `\n${await ler('./cenas-da-geomancia.mjs')}` : ''}${mesopotamia ? `\n${await ler('./cenas-da-mesopotamia.mjs')}` : ''}${cabala ? `\n${await ler('./cenas-da-cabala.mjs')}` : ''}${sonhos ? `\n${await ler('./cenas-dos-sonhos.mjs')}` : ''}${opostos ? `\n${await ler('./cenas-dos-opostos.mjs')}` : ''}${jung ? `\n${await ler('./cenas-de-jung.mjs')}` : ''}`.replace(/^export /gm, '')}\nwindow.CENAS = ${opostos ? 'CENAS_DOS_OPOSTOS' : jung ? 'CENAS_DE_JUNG' : sonhos ? 'CENAS_DOS_SONHOS' : geomancia ? 'CENAS_DA_GEOMANCIA' : cabala ? 'CENAS_DA_CABALA' : mesopotamia ? 'CENAS_DA_MESOPOTAMIA' : 'CENAS_DO_GNOSTICISMO'};}` });
  }
  // Os terreiros usam tudo o que o vale do som usa.
  if (terreiro) await pagina.addScriptTag({ content: `{${`${await ler('./cenas-elementais.mjs')}\n${await ler('./cenas-do-corpo.mjs')}\n${await ler('./cenas-da-natural.mjs')}\n${await ler('./cenas-do-som.mjs')}\n${await ler('./cenas-dos-terreiros.mjs')}${companhia ? `\n${await ler('./cenas-da-companhia.mjs')}` : ''}${companhia && terreiro !== 'companhia' ? `\n${await ler('./cenas-do-espiritismo.mjs')}` : ''}${terreiro === 'cristianismo' ? `\n${await ler('./cenas-do-cristianismo.mjs')}` : ''}`.replace(/^export /gm, '')}\nwindow.CENAS = ${{ umbanda: 'CENAS_DA_UMBANDA', candomble: 'CENAS_DO_CANDOMBLE', quimbanda: 'CENAS_DA_QUIMBANDA', companhia: 'CENAS_DA_COMPANHIA', espiritismo: 'CENAS_DO_ESPIRITISMO', cristianismo: 'CENAS_DO_CRISTIANISMO' }[terreiro]};}` });
  if (teosofia) await pagina.addScriptTag({ content: `{${(await ler('./cenas-da-teosofia.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DA_TEOSOFIA;}` });
  if (egito) await pagina.addScriptTag({ content: `{${(await ler('./cenas-do-egito.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DO_EGITO;}` });
  if (taoismo) await pagina.addScriptTag({ content: `{${(await ler('./cenas-do-taoismo.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DO_TAOISMO;}` });
  // A Grécia usa as curvas, o ouro, a espiga e a cobra do Egito.
  if (grecia) await pagina.addScriptTag({ content: `{${`${await ler('./cenas-do-egito.mjs')}\n${await ler('./cenas-da-grecia.mjs')}`.replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DA_GRECIA;}` });
  // O anjo da guarda e os seus parentes usam as pessoas, o templo e o monte da Grécia.
  if (guarda && !goecia && !teurgia && !angelica) await pagina.addScriptTag({ content: `{${`${await ler('./cenas-do-egito.mjs')}\n${await ler('./cenas-da-grecia.mjs')}\n${await ler('./cenas-da-guarda.mjs')}`.replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DA_GUARDA;}` });
  // A Goécia e a Teurgia, a dos quatro: usam também a asa de luz e o livro da página da guarda.
  if (goecia || teurgia || angelica) await pagina.addScriptTag({ content: `{${`${await ler('./cenas-do-egito.mjs')}\n${await ler('./cenas-da-grecia.mjs')}\n${await ler('./cenas-da-guarda.mjs')}\n${await ler(angelica ? './cenas-angelicas.mjs' : teurgia ? './cenas-da-teurgia.mjs' : './cenas-da-goecia.mjs')}`.replace(/^export /gm, '')}\nwindow.CENAS = ${angelica ? 'CENAS_ANGELICAS' : teurgia ? 'CENAS_DA_TEURGIA' : 'CENAS_DA_GOECIA'};}` });
  // O caos usa a figura e as luzes da Teosofia, e por isso os dois arquivos entram no mesmo bloco.
  if (caos) await pagina.addScriptTag({ content: `{${`${await ler('./cenas-da-teosofia.mjs')}\n${await ler('./cenas-do-caos.mjs')}`.replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DO_CAOS;}` });
  // O I Ching usa os picos, os pinheiros e as nuvens do Taoismo.
  if (iching) await pagina.addScriptTag({ content: `{${`${await ler('./cenas-do-taoismo.mjs')}\n${await ler('./cenas-do-iching.mjs')}`.replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DO_ICHING;}` });
  if (cerimonial) await pagina.addScriptTag({ content: `{${(await ler('./cenas-da-cerimonial.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DA_CERIMONIAL;}` });
  if (magia) await pagina.addScriptTag({ content: `{${(await ler('./cenas-da-magia.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DA_MAGIA;}` });
  // O Yoga usa a pessoa, a vela e a mesa de O que é magia.
  if (yoga && !kundalini) await pagina.addScriptTag({ content: `{${`${await ler('./cenas-da-magia.mjs')}\n${await ler('./cenas-do-yoga.mjs')}`.replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DO_YOGA;}` });
  // A Kundalini, a dos três: usa também quem está sentado, do Yoga.
  if (kundalini) await pagina.addScriptTag({ content: `{${`${await ler('./cenas-da-magia.mjs')}\n${await ler('./cenas-do-yoga.mjs')}\n${await ler('./cenas-da-kundalini.mjs')}`.replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DA_KUNDALINI;}` });
  await pagina.evaluate(async fotos => { window.FOTOS = {}; await Promise.all(Object.entries(fotos).map(async ([nome, url]) => { const foto = new Image(); foto.src = url; await foto.decode(); window.FOTOS[nome] = foto; })); }, fotos);
  for (const id of ids.length ? ids : await pagina.evaluate(() => Object.keys(window.CENAS))) {
    const inicio = Date.now(), dados = await pagina.evaluate(id => {
      const { w, h, pintar } = window.CENAS[id], tela = document.createElement('canvas'); tela.width = w; tela.height = h; const g = tela.getContext('2d'), pincel = window.criarPincel(g);
      pincel.semear([...id].reduce((soma, letra) => soma * 31 + letra.charCodeAt(0) | 0, 7) >>> 1 || 1); pintar(window.criarCenario(g, w, h, window.FOTOS, pincel)); return tela.toDataURL('image/png').split(',')[1];
    }, id);
    const pronta = await sharp(Buffer.from(dados, 'base64')).resize({ width: /^(forma|olhar|imortal|deus|guarda|costume)-/.test(id) ? 600 : id.startsWith('lado-') ? 800 : 960 }).webp({ quality: 78, effort: 6 }).toBuffer();
    await writeFile(join(corpo && !prova ? `public/compendio/${await pagina.evaluate(id => window.ONDE_FICA(id), id)}/cenas` : pasta, `${id}.webp`), pronta); console.log(id, `${Date.now() - inicio} ms`, `${(pronta.length / 1024).toFixed(1)} KB`);
  }
  // As miniaturas do quadro dos 64: em cima, os trigramas do alto; embaixo, os de baixo, na ordem de `TRIGRAMAS` em `lib/altar/guias/taoismo.ts`.
  if (iching && !prova) {
    const ordem = ['ceu', 'lago', 'fogo', 'trovao', 'vento', 'agua', 'montanha', 'terra'], metade = (lado, id) => sharp(join(pasta, `${lado}-${id}.webp`)).resize(120, 74, { fit: 'cover' }).toBuffer();
    const cima = await Promise.all(ordem.map(id => metade('cima', id))), baixo = await Promise.all(ordem.map(id => metade('baixo', id)));
    const casas = ordem.flatMap((_, x) => [{ input: cima[x], left: x * 120, top: 0 }, { input: baixo[x], left: x * 120, top: 74 }]);
    await sharp({ create: { width: 960, height: 148, channels: 3, background: '#0b1226' } }).composite(casas).webp({ quality: 80, effort: 6 }).toFile(join(pasta, 'quadro.webp'));
  }
} finally { await navegador.close(); }
