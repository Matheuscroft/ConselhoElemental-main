import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

// O altar das telas de entrada (boas-vindas, acesso e recuperação): os lugares da cena, a chegada, o passeio e a abertura da página.
const raiz = fileURLToPath(new URL('../../', import.meta.url));
const ler = (caminho) => readFileSync(raiz + caminho, 'utf8');
const pacote = async (opcoes) => import(`data:text/javascript;base64,${Buffer.from((await build({ bundle: true, format: 'esm', write: false, ...opcoes })).outputFiles[0].text).toString('base64')}`);
const m = await pacote({ entryPoints: [`${raiz}src/lib/sanctuary/altar.ts`], platform: 'neutral', alias: { '@': `${raiz}src` } });
const preparo = await pacote({ entryPoints: [`${raiz}vite-boot-preload.ts`], platform: 'node', external: ['vite'] });
const ELEMENTOS = ['terra', 'fogo', 'agua', 'ar'];
const folha = ler('src/components/entry/altar.css'), vivo = ler('src/components/entry/altar-vivo.ts');
/** Os números que uma expressão captura num texto. */
const numeros = (texto, regra) => { const achado = texto.match(regra); assert.ok(achado, `não achei ${regra}`); return achado.slice(1).map(Number); };
/** O lugar dos quatro cristais, em unidades da pintura, nas boas-vindas ou no acesso. */
const lugares = (tela) => Object.fromEntries(ELEMENTOS.map((id) => [id, numeros(folha, new RegExp(`${tela === 'acesso' ? '\\.abertura\\)' : '\\n\\.altar'} \\[data-e="${id}"\\] \\{ --x: (\\d+); --y: (\\d+);`))]));

test('a cena viva e a parada usam os mesmos números', () => {
  const [topo, esquerda, lado, giro, achata] = numeros(folha, /\.altar-disco \{[^}]*var\(--topo\) - (\d+) \* var\(--u\)\)[^}]*50% - (\d+) \* var\(--u\)\)[^}]*inline-size: calc\((\d+) \* var\(--u\)\)[^}]*rotate: (-?\d+)deg; scale: 1 (\.\d+)/);
  assert.deepEqual({ x: 512 - esquerda + lado / 2, y: lado / 2 - topo, raio: lado / 2, giro, achata }, { ...m.DISCO });
  assert.deepEqual(numeros(folha, /altar-gira (\d+)s linear/), [m.VOLTA_S]);
  assert.deepEqual(numeros(folha, /\(512 - var\(--x\)\) \* var\(--u\)\) calc\(-50% \+ \((\d+) - var\(--y\)\) \* var\(--u\)\); scale: ([\d.]+)/), [m.NO_COLO.y, m.NO_COLO.escala]);
  assert.equal(m.NO_COLO.x, 512);
  assert.deepEqual(numeros(ler('src/components/entry/boas-vindas.css'), /:focus-visible \{ inset-block-start: calc\((\d+) \* var\(--u\)\); inset-inline-start: calc\((\d+) \*/), [m.NO_COLO.y, m.NO_COLO.x], 'o contorno do teclado vai com o cristal');
  m.CRISTAIS.forEach((id, i) => {
    const [quadro, passo] = numeros(folha, new RegExp(`\\[data-e="${id}"\\] \\{[^}]*--q: ([\\d.]+)%;[^}]*--passo: ([\\d.]+)s`));
    assert.ok(Math.abs(quadro - (i * 100) / 3) < 0.001, `${id}: o quadro dele na tira`);
    assert.deepEqual(numeros(vivo, new RegExp(`const PASSO[^\\n]*\\b${id}: ([\\d.]+)`)), [passo], `${id}: o vaivém`);
    // Os relógios das telas dão a volta de hora em hora: nada pode ficar no meio do caminho nessa virada.
    assert.ok(Math.abs((3600 / (passo * 2)) % 1) < 1e-9, `${id}: o vaivém cabe inteiro em uma hora`);
  });
  assert.equal(3600 % m.VOLTA_S, 0);
});

test('cada elemento se toca com folga, sem cobrir o vizinho nem sair da tela', () => {
  const [menor, resto, vezes, maior] = numeros(folha, /--m: clamp\((\d+)cqi, \(100svh - (\d+)px\) \* ([\d.]+), (\d+)cqi\)/);
  const [minimo, largo, minimoAlto, alto] = numeros(ler('src/components/entry/boas-vindas.css'), /inline-size: max\((\d+)px, (\d+) \* var\(--u\)\); block-size: max\((\d+)px, (\d+) \* var\(--u\)\)/);
  assert.ok(minimo >= 44 && minimoAlto >= 44);
  const onde = lugares('boas-vindas');
  for (const [largura, altura] of [[320, 568], [360, 640], [375, 667], [375, 812], [390, 664], [393, 852], [430, 932], [480, 900], [600, 960]]) {
    const u = Math.min(Math.max((largura * menor) / 100, (altura - resto) * vezes), (largura * maior) / 100) / 1536, l = Math.max(minimo, largo * u), a = Math.max(minimoAlto, alto * u);
    const centro = Object.fromEntries(ELEMENTOS.map((id) => [id, [largura / 2 + (onde[id][0] - 512) * u, onde[id][1] * u]]));
    for (const id of ELEMENTOS) {
      const [x] = centro[id];
      assert.ok(Math.min(largura, x + l / 2) - Math.max(0, x - l / 2) >= 44, `${id} em ${largura}x${altura}: sobra pouco para o dedo`);
      // A pedra ocupa pouco mais de dois terços do quadro dela.
      assert.ok(x - 63 * u >= 2 && x + 63 * u <= largura - 2, `${id} em ${largura}x${altura}: cortado na beira`);
      for (const outro of ELEMENTOS) if (id < outro) assert.ok(Math.abs(x - centro[outro][0]) >= l || Math.abs(centro[id][1] - centro[outro][1]) >= a, `${id} e ${outro} se cobrem em ${largura}x${altura}`);
    }
  }
});

test('no acesso, o título mora no pé da pintura: o vão acima dele repete a medida da cena', () => {
  const [, medida] = folha.match(/data-enquadre="alto"\][^{]*\.altar-caixa \{ --m: (clamp\([^;]+\));/) ?? [];
  assert.ok(medida, 'a medida do enquadre alto');
  const acesso = ler('src/components/entry/cena-de-entrada.css');
  assert.ok(acesso.includes(`max-block-size: calc(.69 * ${medida} - 24px)`), 'mudou a pintura, muda o vão');
  assert.match(acesso, /\.entrada-pe \{[^}]*margin-block-start: auto/, 'a sobra de altura vai para o rodapé');
});

test('a chegada nasce no escuro, acende um por um e termina toda acesa, de olhos abertos', () => {
  const antes = m.luzDaChegada(0), depois = m.luzDaChegada(m.CHEGADA_S);
  assert.deepEqual([antes.lugar, antes.olhos, ...antes.cristais], [0, 0, 0, 0, 0, 0]);
  assert.deepEqual([depois.lugar, depois.olhos, ...depois.cristais], [1, 1, 1, 1, 1, 1]);
  const acendeu = (id) => { for (let t = 0; t < m.CHEGADA_S; t += 0.01) if (m.luzDaChegada(t).cristais[m.CRISTAIS.indexOf(id)] > 0) return t; return Infinity; };
  const horas = m.ORDEM_DO_ALTAR.map(acendeu);
  assert.ok(horas.every((hora, i) => i === 0 || hora > horas[i - 1]), horas.join(' '));
});

test('o passeio visita os quatro uma vez e devolve a cena inteira', () => {
  const vistos = []; let parada = null;
  while ((parada = m.proximaParada(parada))) vistos.push(parada);
  assert.deepEqual(vistos, [...m.ORDEM_DO_ALTAR]);
  assert.deepEqual([...vistos].sort(), [...ELEMENTOS].sort());
  assert.deepEqual([...m.CRISTAIS].sort(), [...ELEMENTOS].sort());
});

test('a página já abre com a cena das telas: a mesma folha, escrita na cabeça', () => {
  const pagina = ler('index.html'), escrita = preparo.folhaDoAltar(raiz.replace(/\/$/, ''));
  assert.equal(pagina.split(preparo.FOLHA).length, 2, 'a página tem um lugar só para a folha');
  assert.ok(pagina.indexOf(preparo.FOLHA) < pagina.indexOf('/splash/abertura.css'), 'a folha da abertura ajusta a da cena, por isso vem depois');
  assert.match(escrita, /^<style>\.altar\{[\s\S]*\}<\/style>$/);
  assert.doesNotMatch(escrita, /\/\*|min-width|<(?!\/?style>)/, 'sem comentário, e sem regra de largura mínima, que o app descarta');
  assert.match(escrita, /calc\(50% - 720 \* var\(--u\)\)/, 'as contas precisam dos espaços em volta do sinal');
  for (const [, nome, reserva] of folha.matchAll(/var\((--[\w-]+)(,)?/g)) assert.ok(reserva || folha.includes(`${nome}:`), `${nome} não existe antes de o app chegar`);
  for (const parte of ['altar-disco', 'altar-mago', 'altar-caixa', ...ELEMENTOS.map((id) => `altar-cristal" data-e="${id}`)]) assert.ok(pagina.includes(`class="${parte}"`), parte);
  assert.match(pagina, /var el=modelo\.cloneNode\(true\)[\s\S]{0,400}removeAttribute\('loading'\)[\s\S]{0,80}insertBefore\(el,root\)/, 'quando a abertura volta, as imagens já aparecem no primeiro quadro');
});

test('as imagens do altar existem, e nenhuma sobra na pasta', () => {
  const pasta = '/sanctuary/altar/', citadas = new Set();
  for (const arquivo of ['index.html', 'src/components/entry/altar.css', 'src/components/entry/altar-vivo.ts', 'src/components/entry/FundoSantuario.tsx']) {
    const texto = ler(arquivo);
    for (const [, nome] of texto.matchAll(/['"/]([a-z]+-v\d+\.(?:avif|webp))['"]/g)) citadas.add(nome);
    for (const [, nome] of texto.matchAll(/<Camada nome="([a-z]+-v\d+)"/g)) { citadas.add(`${nome}.avif`); citadas.add(`${nome}.webp`); }
  }
  assert.deepEqual([...citadas].sort(), readdirSync(`${raiz}public${pasta}`).sort());
});

const pagina = ler('index.html');
const roteiro = pagina.match(/<script>(\(function\(\)\{\s*var p=location\.pathname[\s\S]*?\}\)\(\);)<\/script>/)?.[1] ?? '';
const TELAS_DE_TESTE = { app: ['/assets/app.js'], resto: ['/assets/resto.js', '/assets/resto.css'], santuario: ['/assets/santuario.js'], 'boas-vindas': ['/assets/boas.js', '/assets/boas.css'], acesso: ['/assets/acesso.js'], recuperar: ['/assets/recuperar.js'] };
/** Roda o script da cabeça da página com um endereço e o que o aparelho guarda, com a lista de arquivos que a compilação escreve nele. */
function abrir(endereco, guardado = {}) {
  const url = new URL(endereco, 'https://app.exemplo'), marcas = {}, cabeca = [], janela = {};
  const loja = { getItem: (chave) => guardado[chave] ?? null };
  const documento = { documentElement: { setAttribute: (nome, valor) => { marcas[nome] = valor; } }, createElement: () => ({ setAttribute(nome, valor) { this[nome] = valor; } }), head: { appendChild: (no) => cabeca.push(no) } };
  new Function('window', 'location', 'localStorage', 'sessionStorage', 'document', 'URLSearchParams', roteiro.replace(preparo.LUGAR, JSON.stringify(TELAS_DE_TESTE)))(janela, url, loja, { getItem: () => null }, documento, URLSearchParams);
  const chegaram = cabeca.splice(0), imagens = chegaram.filter((no) => no.as === 'image'), agora = chegaram.filter((no) => no.as !== 'image');
  janela.__trazerApp?.();
  return { cena: marcas['data-cena'] ?? '', hora: marcas.style, imagens: imagens.map((no) => [no.href, no.type]), agora, depois: cabeca.map((no) => no.href) };
}
const ACESSO = ler('src/lib/backup/account-resume-entry.ts').match(/ACCOUNT_TAB_ACCESS_KEY = '([^']+)'/)[1];
const VISTO = ler('src/lib/sanctuary/first-run.ts').match(/SEEN_KEY = '([^']+)'/)[1];

test('a cena de abertura já é a da tela que vai abrir', () => {
  assert.ok(roteiro, 'o script está na cabeça da página');
  const visto = { [VISTO]: 'sim' }, dentro = { [ACESSO]: '{}' };
  assert.equal(abrir('/').cena, '', 'a primeira visita começa no santuário, que leva ao despertar');
  assert.equal(abrir('/', visto).cena, 'boas-vindas');
  for (const casa of ['/boas-vindas', '/?progresso=inicio']) assert.equal(abrir(casa, visto).cena, 'boas-vindas', casa);
  for (const rota of ['/auth', '/auth?modo=cadastro', '/entrar', '/cadastro', '/?progresso=recuperar', '/?progresso=conta', '/?code=abc', '/#access_token=x&type=recovery', '/auth?error=access_denied', '/caldeirao']) {
    assert.equal(abrir(rota).cena, 'acesso', rota); assert.equal(abrir(rota, visto).cena, 'acesso', rota);
  }
  for (const rota of ['/', '/santuario', '/caldeirao', '/?progresso=restaurar']) assert.equal(abrir(rota, { ...visto, ...dentro }).cena, '', `${rota} com acesso salvo`);
});

test('a abertura baixa só as imagens que vai mostrar', () => {
  const chegando = abrir('/auth'), dentro = abrir('/santuario', { [ACESSO]: '{}' });
  assert.deepEqual(chegando.imagens, ['galaxia', 'mago', 'cristais'].map((nome) => [`/sanctuary/altar/${nome}-v1.avif`, 'image/avif']));
  assert.deepEqual(dentro.imagens, [['/splash/santuario.webp', 'image/webp']]);
  assert.match(chegando.hora, /^--altar-hora:-\d+\.\d\ds$/, 'a galáxia continua do mesmo ponto na tela seguinte');
  assert.equal(dentro.hora, undefined);
  for (const [imagem] of pagina.matchAll(/<img [^>]*>/g)) assert.match(imagem, /loading="lazy"/, 'a cena escondida não baixa nada');
  assert.ok(pagina.indexOf("var p=location.pathname") < pagina.indexOf('/splash/abertura.css'), 'o script vem antes da folha: embaixo dela esperaria por ela');
  // Com `src` a reserva em WebP desceria junto com a AVIF.
  const fundo = ler('src/components/entry/FundoSantuario.tsx').match(/<picture[\s\S]*?<\/picture>/)[0];
  assert.doesNotMatch(fundo.replace(/\{\/\*[\s\S]*?\*\/\}/g, ''), /<img[^>]*\ssrc=/);
});

test('quem chega baixa primeiro só a própria tela; o app vem depois que ela aparece', () => {
  const visto = { [VISTO]: 'sim' }, dentro = { ...visto, [ACESSO]: '{}' }, T = TELAS_DE_TESTE;
  const app = [...T.app, ...T.resto], casa = [...app, ...T.santuario];
  const pedidos = (endereco, guardado) => { const { agora, depois } = abrir(endereco, guardado); return [agora.map((no) => no.href), depois]; };
  for (const rota of ['/', '/santuario', '/santuario/']) assert.deepEqual(pedidos(rota, dentro), [casa, []], `${rota} com acesso salvo: o app e o Santuário vêm já`);
  assert.deepEqual(pedidos('/caldeirao', dentro), [app, []], 'outra página não pede o Santuário');
  assert.deepEqual(pedidos('/?progresso=restaurar', dentro), [app, []]);
  assert.deepEqual(pedidos('/?progresso=reparar', dentro), [[], []], 'o conserto do aparelho não carrega o app');
  assert.deepEqual(pedidos('/auth', visto), [T.acesso, casa]);
  assert.deepEqual(pedidos('/boas-vindas', visto), [T['boas-vindas'], casa]);
  assert.deepEqual(pedidos('/?progresso=recuperar'), [T.recuperar, casa]);
  assert.deepEqual(pedidos('/?code=abc', visto), [[...T.acesso, ...casa], []], 'na volta do Google a conta abre logo em seguida');
  assert.deepEqual(pedidos('/'), [T['boas-vindas'], []], 'a primeira visita tem o despertar pela frente: o app ainda não');
  assert.deepEqual(abrir('/santuario', dentro).agora.map((no) => no.fetchpriority), [undefined, 'low', 'low', 'low'], 'só o núcleo disputa a rede com a abertura');
  const [codigo, folha] = abrir('/').agora;
  assert.deepEqual([codigo.rel, codigo.as, codigo.crossOrigin, folha.rel, folha.as, folha.crossOrigin], ['modulepreload', undefined, '', 'preload', 'style', '']);
  assert.match(pagina, /el\.parentNode\.removeChild\(el\);if\(window\.__trazerApp\)window\.__trazerApp\(\);/, 'a abertura avisa quando a tela apareceu');
});

test('a troca suave entre as telas está na própria página, e quem pediu menos movimento não a tem', () => {
  const cabeca = pagina.slice(0, pagina.indexOf('<body>')), regra = cabeca.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? '';
  assert.match(regra, /^@view-transition\{navigation:auto\}@media \(prefers-reduced-motion:reduce\)\{@view-transition\{navigation:none\}\}$/);
  assert.doesNotMatch(ler('public/splash/abertura.css'), /@view-transition/, 'numa folha a caminho a regra chega tarde e o navegador desiste da troca');
});

test('a compilação escreve na página os arquivos de cada abertura, sem repetir o que já está nela', () => {
  const pedaco = (name, imports = [], folhas = [], extra = {}) => ({ type: 'chunk', name, imports, viteMetadata: { importedCss: new Set(folhas) }, ...extra });
  const pacote = {
    'assets/index-1.js': pedaco('index', [], ['assets/index-1.css'], { isEntry: true }), 'assets/react-1.js': pedaco('react', ['assets/index-1.js']),
    'assets/boas-1.js': pedaco('mount-entry-welcome', ['assets/index-1.js', 'assets/react-1.js', 'assets/visual-1.js']), 'assets/visual-1.js': pedaco('visual', ['assets/react-1.js'], ['assets/visual-1.css']),
    'assets/conta-1.js': pedaco('mount-account-workspace', ['assets/visual-1.js']), 'assets/volta-1.js': pedaco('mount-account-recovery', ['assets/visual-1.js']),
    'assets/app-1.js': pedaco('bootstrap-app', ['assets/react-1.js']), 'assets/abre-1.js': pedaco('mount-account-resume'), 'assets/abre-2.js': pedaco('mount-account-app'),
    'assets/visual-1.css': { type: 'asset' }, 'assets/santuario-1.js': pedaco('ElementalPreview', ['assets/app-1.js', 'assets/orbes-1.js'], ['assets/santuario-1.css']), 'assets/orbes-1.js': pedaco('orbes', ['assets/react-1.js']),
  };
  const telas = preparo.arquivosPorTela(pacote);
  assert.deepEqual(telas.app, ['/assets/app-1.js', '/assets/abre-1.js', '/assets/abre-2.js']);
  assert.deepEqual(telas.resto, ['/assets/react-1.js'], 'o que o núcleo importa, sem o próprio núcleo');
  assert.deepEqual([...telas.santuario].sort(), ['/assets/orbes-1.js', '/assets/santuario-1.css', '/assets/santuario-1.js'], 'a página, sem o que já veio com o app');
  assert.deepEqual([...telas['boas-vindas']].sort(), ['/assets/boas-1.js', '/assets/react-1.js', '/assets/visual-1.css', '/assets/visual-1.js']);
  assert.ok(telas.acesso.includes('/assets/conta-1.js') && telas.recuperar.includes('/assets/volta-1.js'));
  for (const lista of Object.values(telas)) assert.ok(!lista.includes('/assets/index-1.js'));
  delete pacote['assets/app-1.js'];
  assert.throws(() => preparo.arquivosPorTela(pacote), /bootstrap-app/, 'um pedaço que mudou de nome aparece na hora, não em silêncio');
  assert.equal(pagina.split(preparo.LUGAR).length, 2, 'a página tem um lugar só para a lista');
});
