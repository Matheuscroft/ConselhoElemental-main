import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { loadComponent } from '../elemental/load-component.mjs';
import { fileURLToPath } from 'node:url';

const { CartaDeRitual } = loadComponent('src/components/rituals/CartaDeRitual.tsx');
const selar = loadComponent('src/components/rituals/selar.ts');
const { AlternadorRituais } = loadComponent('src/components/rituals/AlternadorRituais.tsx');
const root = fileURLToPath(new URL('../../', import.meta.url));
const ler = (arquivo) => readFileSync(resolve(root, arquivo), 'utf8');
const semComentarios = (texto) => texto.replace(/\/\*[\s\S]*?\*\//g, '');

const tarefa = (extra = {}) => ({
  id: 't1', title: 'Regar as plantas', description: 'Todas, inclusive a da varanda.', elementId: 'terra', baseValue: 3, effortLevel: 2,
  isCompleted: false, isInProgress: false, elapsedSeconds: 0, isExpanded: false, plannedTimeMinutes: 30, dueDate: '2026-12-12',
  childItems: [], areaPrimaryId: null, areaSecondaryId1: null, areaSecondaryId2: null,
  subareaPrimaryId: null, subareaSecondaryId1: null, subareaSecondaryId2: null, ...extra,
});
const carta = (props = {}) => renderToStaticMarkup(React.createElement(CartaDeRitual, { task: tarefa(), customAreas: [], customSubareas: {}, onStart() {}, onComplete() {}, onUncomplete() {}, ...props }));

test('a fechada e uma fita: selo do elemento, titulo, meta numa linha e o selo de concluir; nada de acoes dentro', () => {
  const html = carta();
  assert.match(html, /class="rc-fita"/);
  assert.match(html, /aria-expanded="false"/);
  assert.ok(html.includes('Regar as plantas'));
  assert.match(html, /Terra · 30 ?min · \+\d+ pts · Prazo 12\/12/);
  assert.ok(html.includes('aria-label="Segure para concluir Regar as plantas"'));
  assert.equal(html.includes('rc-corpo'), false, 'a fita nao desenha o corpo da carta');
  assert.equal(html.includes('rc-acoes'), false);
});

test('a aberta mostra janela em arco, descricao, acoes e o selo de concluir na barra, sem dourado', () => {
  const html = carta({ aberta: true });
  assert.match(html, /data-aberta/);
  for (const classe of ['rc-janela', 'rc-corpo', 'rc-acoes', 'rc-selo-concluir']) assert.ok(html.includes(classe), classe);
  assert.ok(html.includes('Todas, inclusive a da varanda.'));
  assert.ok(html.includes('Iniciar'));
  assert.equal((html.match(/rc-selo-concluir/g) ?? []).length, 1, 'o selo existe uma vez so: na fita ou na barra');
  assert.equal(html.includes('data-tipo="primario"'), false, 'o unico dourado da tela e "Novo ritual"');
  assert.equal((html.match(/class="rc-quadrante"/g) ?? []).length, 4, 'quatro quadrantes');
});

test('em andamento diz o tempo e continua; concluido desfaz com o mesmo aria', () => {
  const andando = carta({ aberta: true, task: tarefa({ isInProgress: true }), tempoDecorrido: 750 });
  assert.ok(andando.includes('Em andamento · 12 min'));
  assert.ok(andando.includes('Continuar'));
  assert.match(andando, /rc-anel-tempo/);
  const feito = carta({ completed: true, task: tarefa({ isCompleted: true, completionXp: { amount: 7 } }) });
  assert.match(feito, /aria-pressed="true"/);
  assert.ok(feito.includes('aria-label="Desfazer conclusão de Regar as plantas"'));
  assert.ok(feito.includes('+7 XP'));
  assert.match(feito, /data-estado="selado"/);
});

test('etapa de trilha ganha a faixa de latao', () => {
  assert.match(carta({ faixaTrilha: 'Jornada · Domar o Fogo' }), /class="rc-faixa-trilha">Jornada · Domar o Fogo</);
});

test('o alternador marca um so ativo e mostra as duas contagens', () => {
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(AlternadorRituais, { ativa: 'trilhas', pendentes: 5, trilhas: 2 })));
  assert.equal((html.match(/aria-current="page"/g) ?? []).length, 1);
  assert.match(html, /data-ativa="trilhas"/);
  assert.match(html, /ds-glass-float/);
  assert.equal((html.match(/rit-medalhao/g) ?? []).length, 2);
  assert.ok(html.includes('>5<') && html.includes('>2<'));
});

test('a tela tem um unico primario, e nem a carta nem o alternador pedem vidro, tamanho ou duracao a mao', () => {
  assert.equal((semComentarios(ler('src/pages/Rituais.tsx')).match(/data-tipo="primario"/g) ?? []).length, 2, 'Novo ritual e o Salvar da folha de edicao');
  for (const fonte of ['src/components/rituals/CartaDeRitual.tsx', 'src/components/rituals/AlternadorRituais.tsx']) assert.equal(/data-tipo="primario"/.test(ler(fonte)), false, fonte);
  const css = semComentarios(ler('src/components/rituals/carta-de-ritual.css'));
  assert.equal(/backdrop-filter/.test(css), false, 'a carta nao usa vidro');
  assert.equal(/font-size:\s*(?!\s|var\(--ds-)/.test(css), false, 'so degraus --ds-text-*');
  assert.equal(/\d(ms|s)\b/.test(css.replace(/@keyframes[^{]+\{[\s\S]*?\}\s*\}/g, '')), false, 'duracao so por token');
  assert.equal(/infinite/.test(css), false, 'nada de loop');
  assert.equal(/(?<![-\w])(width|height|top|left):[^;]*;[^}]*transition/.test(css), false);
});

test('so uma carta aberta por vez: o estado e um id unico na tela, e as demais recebem aberta=false', () => {
  const fonte = ler('src/pages/Rituais.tsx');
  assert.match(fonte, /cartaAbertaId/);
  assert.equal((fonte.match(/aberta=\{cartaAbertaId === task\.id\}/g) ?? []).length, 3, 'pendentes, selados e feitos usam o mesmo id');
  const html = ['a', 'b', 'c'].map((id, n) => carta({ task: tarefa({ id, title: `Ritual ${id}` }), aberta: n === 1 })).join('');
  assert.equal((html.match(/data-aberta/g) ?? []).length, 1);
});

test('o selo se segura: rotulo, dica, quatro quadrantes, e o tempo vive numa constante unica', () => {
  const html = carta({ aberta: true });
  assert.match(html, /aria-label="Segure para concluir Regar as plantas"/);
  assert.match(html, /aria-describedby="[^"]+"/);
  assert.match(html, /Mantenha pressionado por 1,5 segundos/);
  assert.ok(html.includes('Concluir agora'), 'o menu guarda a alternativa instantanea') ;
  assert.equal(selar.TEMPO_DE_SELAR_MS, 1500);
  const fonte = ler('src/components/rituals/CartaDeRitual.tsx');
  assert.match(fonte, /onContextMenu/);
  assert.match(fonte, /onPointerCancel/);
  assert.match(fonte, /onKeyUp/);
  assert.match(ler('src/components/rituals/selar.ts'), /reduzido/);
  assert.match(ler('src/components/rituals/carta-de-ritual.css'), /prefers-reduced-motion[\s\S]*data-segurando\] \{ transform: none/);
});

test('progressoDeSelar: um quadrante por fatia, completo no fim, entradas ruins valem zero', () => {
  const { progressoDeSelar } = selar;
  assert.deepEqual({ ...progressoDeSelar(0) }, { fracao: 0, acesos: 0, completo: false });
  assert.equal(progressoDeSelar(374).acesos, 0);
  assert.equal(progressoDeSelar(375).acesos, 1);
  assert.equal(progressoDeSelar(940).acesos, 2);
  assert.equal(progressoDeSelar(1499).acesos, 3);
  assert.equal(progressoDeSelar(1499).completo, false);
  assert.deepEqual({ ...progressoDeSelar(1500) }, { fracao: 1, acesos: 4, completo: true });
  assert.equal(progressoDeSelar(9000).fracao, 1);
  assert.equal(progressoDeSelar(-5).acesos, 0);
  assert.equal(progressoDeSelar(NaN).fracao, 0);
  assert.equal(progressoDeSelar(1000, 4000).acesos, 1, 'o total pode mudar');
});

test('o hold e funcao exata do tempo: blocos continuos, ultimo bloco cheio so no fim, escala 1 a 1.16', () => {
  const { progressoDeSelar, blocosDoSelo, escalaDoSelo } = selar;
  for (const [ms, esperado] of [[0, 0], [375, 0.25], [750, 0.5], [1125, 0.75], [1350, 0.9], [1500, 1]]) {
    assert.equal(progressoDeSelar(ms).fracao, esperado, `progresso linear em ${ms} ms`);
  }
  assert.deepEqual(blocosDoSelo(0), [0, 0, 0, 0]);
  assert.deepEqual(blocosDoSelo(0.125), [0.5, 0, 0, 0], 'o primeiro bloco enche de forma continua');
  assert.deepEqual(blocosDoSelo(0.75), [1, 1, 1, 0], 'o ultimo bloco ainda esta vazio aos 75%');
  assert.ok(Math.abs(blocosDoSelo(0.9)[3] - 0.6) < 1e-9, 'o ultimo bloco enche entre 75% e 100%');
  assert.deepEqual(blocosDoSelo(1), [1, 1, 1, 1], 'o ultimo bloco fecha junto com o hold');
  assert.equal(escalaDoSelo(0), 1);
  assert.ok(Math.abs(escalaDoSelo(1) - 1.16) < 1e-9);
  assert.ok(escalaDoSelo(0.25) < escalaDoSelo(0.5) && escalaDoSelo(0.5) < escalaDoSelo(0.75), 'cresce sem recuar');
});

test('tremida: so no ultimo segundo, pequena, crescente, e zero ao concluir', () => {
  const { tremidaDoSelo, TEMPO_DE_SELAR_MS, TREMIDA_MAX_PX, TREMIDA_MAX_GRAUS } = selar;
  assert.deepEqual({ ...tremidaDoSelo(0) }, { intensidade: 0, x: 0, giro: 0 });
  assert.equal(tremidaDoSelo(TEMPO_DE_SELAR_MS - 1000).intensidade, 0, 'comeca exatamente 1 s antes do fim');
  assert.equal(tremidaDoSelo(TEMPO_DE_SELAR_MS).intensidade, 0, 'cessa ao concluir');
  assert.ok(tremidaDoSelo(1000).intensidade > 0.49 && tremidaDoSelo(1000).intensidade < 0.51);
  assert.ok(tremidaDoSelo(1490).intensidade > tremidaDoSelo(1000).intensidade);
  let maxX = 0; let maxG = 0;
  for (let t = 500; t < TEMPO_DE_SELAR_MS; t += 3) { const r = tremidaDoSelo(t); maxX = Math.max(maxX, Math.abs(r.x)); maxG = Math.max(maxG, Math.abs(r.giro)); }
  assert.ok(maxX <= TREMIDA_MAX_PX && maxX > 0.5 * TREMIDA_MAX_PX, 'amplitude de 2 a 4 px');
  assert.ok(maxG <= TREMIDA_MAX_GRAUS);
});

test('recuo ao soltar: parte do valor atual (sem salto), proporcional e chega a zero', () => {
  const { fracaoNoRecuo, duracaoDoRecuo, RECUO_MAX_MS } = selar;
  assert.equal(fracaoNoRecuo(0.6, 0), 0.6);
  assert.equal(duracaoDoRecuo(1), RECUO_MAX_MS);
  assert.ok(duracaoDoRecuo(0.25) < duracaoDoRecuo(0.5));
  assert.equal(fracaoNoRecuo(0.6, duracaoDoRecuo(0.6)), 0);
  assert.equal(fracaoNoRecuo(0, 10), 0);
  const a = fracaoNoRecuo(0.8, 40); const b = fracaoNoRecuo(0.8, 120);
  assert.ok(a < 0.8 && b < a, 'desce monotonicamente');
});

test('Bonfire: rotulos trocam em 35% e 72% do hold, e o contorno da chama e estavel e irregular', () => {
  const { rotuloDoSelo, contornoDeChama, ROTULOS_DO_SELO } = selar;
  assert.equal(rotuloDoSelo(0), 'Segure…');
  assert.equal(rotuloDoSelo(0.34), 'Segure…');
  assert.equal(rotuloDoSelo(0.35), 'Esquentando…');
  assert.equal(rotuloDoSelo(0.71), 'Esquentando…');
  assert.equal(rotuloDoSelo(0.72), 'Sem volta…');
  assert.equal(rotuloDoSelo(1), 'Sem volta…');
  assert.equal(rotuloDoSelo(NaN), 'Segure…');
  assert.equal(ROTULOS_DO_SELO.length, 3);
  const a = contornoDeChama(1);
  assert.equal(a, contornoDeChama(1), 'mesma semente, mesmo contorno');
  assert.notEqual(a, contornoDeChama(4.7));
  assert.equal(a.split(',').length, 28);
  const raios = a.split(',').map((p) => { const [x, y] = p.trim().split(' ').map((v) => parseFloat(v) - 50); return Math.hypot(x, y); });
  assert.ok(Math.max(...raios) <= 50 && Math.max(...raios) - Math.min(...raios) > 3, 'dentro da caixa e irregular');
});

test('dica de segurar: chave nomeada, some depois do primeiro selar e falha com graca', () => {
  const { CHAVE_DICA_SELAR, dicaDeSelarJaVista, marcarDicaDeSelarVista } = selar;
  assert.equal(CHAVE_DICA_SELAR, 'ce:dica-selar-vista');
  const dados = new Map();
  const armazem = { getItem: (k) => dados.get(k) ?? null, setItem: (k, v) => { dados.set(k, v); } };
  assert.equal(dicaDeSelarJaVista(armazem), false);
  marcarDicaDeSelarVista(armazem);
  assert.equal(dados.get(CHAVE_DICA_SELAR), '1');
  assert.equal(dicaDeSelarJaVista(armazem), true);
  const quebrado = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  assert.equal(dicaDeSelarJaVista(quebrado), false);
  assert.doesNotThrow(() => marcarDicaDeSelarVista(quebrado));
  assert.equal(dicaDeSelarJaVista(null), false);
  assert.doesNotThrow(() => marcarDicaDeSelarVista(null));
  assert.match(carta(), /rc-selo-dica[^>]*>Segure para selar/);
  assert.match(ler('src/components/rituals/carta-de-ritual.css'), /\.rc-selo-dica \{[^}]*pointer-events: none/);
});
