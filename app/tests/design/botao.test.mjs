import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

// O botão do app é um só (Fábio, 24/12/2026): a Janela do céu, e a Fita do Conselho nas horas especiais. Dois lugares ficam
// como eram (Fábio, 25/12/2026): a Maré, com o seu metal, e a fita vermelha que fecha a criação de personagem.
const src = fileURLToPath(new URL('../../src/', import.meta.url));
const ler = (arquivo) => readFileSync(join(src, arquivo), 'utf8');
const semComentarios = (texto) => texto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\("data:[^"]*"\)/g, 'url()');
const arquivos = (fim, pasta = src) => readdirSync(pasta).flatMap((nome) => {
  const caminho = join(pasta, nome);
  return statSync(caminho).isDirectory() ? arquivos(fim, caminho) : nome.endsWith(fim) ? [caminho] : [];
});
const RECEITA = ['styles/botao-ceu.css', 'styles/botao-fita.css', 'styles/botao-mare.css'];
const [ceu, fita, mare] = RECEITA.map((arquivo) => semComentarios(ler(arquivo)));

test('a janela cobre os quatro tipos, os tamanhos e todos os estados', () => {
  for (const tipo of ['primario', 'secundario', 'perigo', 'fantasma']) assert.ok(ceu.includes(`[data-tipo="${tipo}"]`), tipo);
  for (const parte of ['[data-curto]', '[data-alto]', '[data-longo]', '[data-icone]', '[data-forma="roda"]', '[data-ocupado]', '[aria-pressed="true"]', '[aria-checked="true"]',
    ':disabled', '[aria-disabled="true"]', ':active', ':focus-visible', '[hidden]', 'forced-colors: active']) assert.ok(ceu.includes(parte), parte);
  assert.match(ceu, /--botao-altura: 44px/, 'o menor alvo tem 44px');
  assert.doesNotMatch(ceu, /--botao-(altura|lado)[:,]\s*(\d|[123]\d|4[0-3])px/, 'nenhum alvo abaixo de 44px');
});

test('a receita não usa vidro, letra nem duração à mão, e para no movimento reduzido', () => {
  for (const css of [ceu, fita, mare]) {
    assert.doesNotMatch(css, /backdrop-filter/);
    assert.doesNotMatch(css, /font-size:\s*[\d.]/);
    assert.doesNotMatch(css.replace(/var\(--ds-duration-[a-z]+\)/g, ''), /\b[\d.]+m?s\b/);
    assert.match(css, /prefers-reduced-motion: reduce/);
  }
  assert.match(ceu.slice(ceu.indexOf('prefers-reduced-motion')), /\[data-ocupado\]::after \{ animation: none; \}/);
});

test('a janela chega com a primeira tela e a fita só com o app', () => {
  assert.match(ler('main.tsx'), /styles\/botao-ceu\.css/);
  assert.doesNotMatch(ler('main.tsx'), /styles\/botao-fita\.css/);
  assert.match(ler('bootstrap-app.tsx'), /styles\/botao-fita\.css/);
});

test('a Maré e a criação de personagem guardam os botões que Fábio escolheu manter', () => {
  assert.deepEqual([...arquivos('.ts'), ...arquivos('.tsx')].filter((arquivo) => readFileSync(arquivo, 'utf8').includes('styles/botao-mare.css')).map((arquivo) => relative(src, arquivo)), ['pages/Mare.tsx']);
  postcss.parse(mare).walkRules((regra) => { for (const seletor of regra.selectors) assert.ok(seletor.startsWith(':is(.mare, #ceu) :is(.ds-botao, #ceu)'), seletor); });
  // a criação tem duas versões, a em 3D e a por imagem; a fita vermelha é a mesma nas duas
  for (const tela of ['CriacaoEm3D', 'CriacaoPorImagem']) {
    const criacao = semComentarios(ler(`components/criacao-personagem/${tela}.tsx`));
    assert.equal(criacao.match(/className="cp-fita"/g)?.length, 2, tela);
    assert.doesNotMatch(criacao, /ds-botao/, tela);
  }
});

test('nenhuma tela redesenha o botão: ela só o coloca no lugar', () => {
  const PINTA = /^(background|border|box-shadow|color|font|filter|clip-path|text-shadow|padding|min-height|min-block-size|display|justify-content|gap)(-|$)/;
  const erros = [];
  for (const arquivo of arquivos('.css')) {
    const nome = relative(src, arquivo);
    if (RECEITA.includes(nome)) continue;
    postcss.parse(readFileSync(arquivo, 'utf8')).walkRules((regra) => {
      const noBotao = regra.selectors.some((seletor) => /\.ds-botao/.test(seletor.replace(/:(?:not|has)\((?:[^()]|\([^()]*\))*\)/g, '').split(/[\s>+~]+(?![^(]*\))/).pop()));
      if (!noBotao) return;
      regra.each((item) => { if (item.type === 'decl' && PINTA.test(item.prop)) erros.push(`${nome}:${item.source.start.line} ${item.prop}`); });
    });
  }
  assert.deepEqual(erros, []);
});

test('toda fita é um primário', () => {
  const fitas = arquivos('.tsx').flatMap((arquivo) => [...semComentarios(readFileSync(arquivo, 'utf8')).matchAll(/<[a-zA-Z.]+\b(?:(?!<|=>)[\s\S])*?data-forma="fita"/g)].map(([trecho]) => trecho));
  assert.ok(fitas.length >= 5, `achei ${fitas.length}`);
  for (const trecho of fitas) assert.match(trecho, /data-tipo="primario"/);
});

test('nenhum brilho faz conta com porcentagem no tamanho: o Chrome recusa e apaga o fundo inteiro', () => {
  const erros = [];
  for (const arquivo of arquivos('.css')) {
    const css = semComentarios(readFileSync(arquivo, 'utf8'));
    for (const [, tamanho] of css.matchAll(/radial-gradient\(((?:[^(),]|\((?:[^()]|\([^()]*\))*\))*?)\sat\s/g)) {
      if (/\b(min|max|clamp|calc)\([^)]*%/.test(tamanho)) erros.push(`${relative(src, arquivo)}: ${tamanho}`);
    }
  }
  assert.deepEqual(erros, []);
});

test('nenhuma tela pinta o botão de enviar por fora da receita', () => {
  const PINTA = /^(background|border|box-shadow|color|filter|text-shadow)(-|$)/;
  const erros = [];
  for (const arquivo of arquivos('.css')) {
    postcss.parse(readFileSync(arquivo, 'utf8')).walkRules(/\[type=["']?submit["']?\]\s*(,|$)/, (regra) => {
      regra.each((item) => { if (item.type === 'decl' && PINTA.test(item.prop)) erros.push(`${relative(src, arquivo)}:${item.source.start.line} ${item.prop}`); });
    });
  }
  assert.deepEqual(erros, []);
});

test('cancelar, deixar para depois e enviar são botões: o elo dourado fica para navegar', () => {
  const erros = [];
  for (const arquivo of arquivos('.tsx')) {
    for (const [botao] of semComentarios(readFileSync(arquivo, 'utf8')).matchAll(/<button\b(?:(?!<button\b)[\s\S])*?<\/button>/g)) {
      const texto = botao.slice(0, -'</button>'.length).split('>').pop().trim();
      const elo = /className=(?:"|\{`)[^"`]*\bds-elo\b/.test(botao);
      if (elo && relative(src, arquivo) !== 'pages/Mare.tsx' && (/type="submit"/.test(botao) || /^(Cancelar|Agora não)$/.test(texto))) erros.push(`${relative(src, arquivo)}: ${texto || 'enviar'}`);
    }
  }
  assert.deepEqual(erros, []);
});

test('as perguntas são do app, e toda janela por cima tem o mesmo fio de ouro', () => {
  const doNavegador = [...arquivos('.ts'), ...arquivos('.tsx')].filter((arquivo) => /\b(window|globalThis)\.(confirm|alert|prompt)\(/.test(semComentarios(readFileSync(arquivo, 'utf8'))));
  assert.deepEqual(doNavegador.map((arquivo) => relative(src, arquivo)), []);
  for (const peca of ['alert-dialog', 'sheet']) assert.ok(ler(`components/ui/${peca}.tsx`).includes('border-[rgb(var(--el-gold)/.5)]'), peca);
  // O fio de fora é sombra para fora: o que rola na folha nunca passa por cima da moldura.
  assert.match(semComentarios(ler('styles/elemental-blocos.css')), /\.ds-folha, \[data-slot="alert-dialog-content"\] \{ border-color: [^}]*box-shadow: 0 0 0 3px [^}]*, 0 0 0 4px /);
});

test('numa folha comprida o botão principal fica à vista, com chão próprio e o erro logo acima', () => {
  const blocos = semComentarios(ler('styles/elemental-blocos.css'));
  const regra = (seletor) => { const achada = []; postcss.parse(blocos).walkRules((r) => { if (r.selectors.includes(seletor)) achada.push(r.toString()); }); assert.ok(achada.length, seletor); return achada.join('\n'); };
  assert.match(regra('.ds-folha form > .ds-botao[data-tipo="primario"]:not([data-forma])'), /position: sticky;[\s\S]*--botao-fundo:[\s\S]*--botao-veu:/);
  assert.match(blocos, /\.ds-folha form > \[role="alert"\]:has\([\s\S]*?\{ position: sticky;/);
  assert.match(blocos, /scroll-padding-block-end:/, 'o campo com foco não some atrás do botão');
  assert.match(ceu, /var\(--botao-veu\)/); assert.match(ceu, /var\(--botao-fundo\)/);
});

test('o caminho de volta tem uma palavra só: "Ir para hoje"', () => {
  const erros = arquivos('.tsx').flatMap((arquivo) => [...semComentarios(readFileSync(arquivo, 'utf8')).matchAll(/>\s*(Voltar (?:para|a|ao) (?:hoje|ano atual|mês atual|semana atual)|Ver hoje|Hoje de novo)\s*</g)].map(([, texto]) => `${relative(src, arquivo)}: ${texto}`));
  assert.deepEqual(erros, []);
});
