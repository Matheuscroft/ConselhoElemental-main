import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fixture } from '../backup/load-progress.mjs';
import { loadComponent } from '../elemental/load-component.mjs';

// Passo 2 do guia de exemplos (Matheus, 10/12/2026): o "Classificar ideia" da Forja propõe o tipo, o prazo ou o ritmo
// e a área pelo exemplo que a ideia lembra, e mostra o que ela vai virar antes de criar.
const ler = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const { EXEMPLOS_DE_CRIACAO, sugerirExemplo, preenchimentoDoExemplo, propostaDoExemplo, oQueVaiVirar, descreverPrazo } = loadComponent('src/components/criacao/exemplos-de-criacao.ts');
const { AREAS } = loadComponent('src/constants/index.ts');
const HOJE = new Date(2026, 11, 10, 12); // quinta
const plain = (value) => JSON.parse(JSON.stringify(value));

test('a ideia lembra um exemplo pelas palavras, sem acento nem maiúscula; sem palavra conhecida, nenhum', () => {
  const casos = {
    'Consulta no Dentista': 'dentista',
    'Relatório mensal pro chefe': 'relatorio',
    'Prova de cálculo': 'disciplina',
    'Comprar shampoo': 'shampoo',
    'Comprar creatina': 'creatina',
    'Tirar o RG novo': 'passaporte',
    'Organizar as fotos da viagem': 'fotos',
    'Pagar o boleto do condomínio': 'internet',
    'Renovar o seguro do carro': 'psn',
    'Estudar para o concurso': 'estudar',
    'Pagar a net móvel': 'net-movel',
    'Aula de inglês': 'aula',
    'Ler 20 páginas': 'ler',
    'Tomar whey': 'suplemento',
  };
  for (const [texto, id] of Object.entries(casos)) assert.equal(sugerirExemplo(texto)?.id, id, texto);
  assert.equal(sugerirExemplo('Planejar as férias'), null);
  assert.equal(sugerirExemplo('Leroy Merlin'), null, '"ler" só como palavra inteira');
  assert.equal(sugerirExemplo(''), null);
  for (const e of EXEMPLOS_DE_CRIACAO) assert.ok(e.palavras.length, `${e.id}: tem palavras`);
});

test('o prazo é dito como a pessoa diz: o dia com a semana, esta ou a próxima semana, sem prazo', () => {
  assert.equal(descreverPrazo({ scope: 'day', date: '2026-12-17' }, HOJE), 'Dia 17/12, quinta');
  assert.equal(descreverPrazo({ scope: 'week', date: '2026-12-10' }, HOJE), 'Esta semana (07/12 a 13/12)');
  assert.equal(descreverPrazo({ scope: 'week', date: '2026-12-14' }, HOJE), 'Próxima semana (14/12 a 20/12)');
  assert.equal(descreverPrazo({ scope: 'month', date: '2026-12-10' }, HOJE), 'Este mês (dezembro de 2026)');
  assert.equal(descreverPrazo({ scope: 'year', date: '2027-01-01' }, HOJE), 'Próximo ano (2027)');
  assert.equal(descreverPrazo({ scope: 'day', date: '' }, HOJE), 'Sem prazo');
});

test('"O que vai virar": com o exemplo do mesmo tipo, os campos dele; sem exemplo, os padrões de sempre', () => {
  const dentista = preenchimentoDoExemplo('dentista', HOJE);
  assert.deepEqual(oQueVaiVirar('ACTION', 'Dentista', dentista, HOJE), [
    { rotulo: 'Tipo', valor: 'Encargo' }, { rotulo: 'Nome', valor: 'Dentista' },
    { rotulo: 'Prazo', valor: 'Dia 17/12, quinta' }, { rotulo: 'Área', valor: 'Saúde Física · Saúde bucal (dentes)' },
  ]);
  const psn = preenchimentoDoExemplo('psn', HOJE);
  const [ritmo, area] = oQueVaiVirar('HABIT', 'PSN', psn, HOJE).slice(2);
  assert.equal(ritmo.rotulo, 'Ritmo');
  assert.match(ritmo.valor, /1× por ano/);
  assert.match(ritmo.valor, /novembro a dezembro/);
  assert.deepEqual(area, { rotulo: 'Área', valor: 'Finanças · Controle de gastos' });
  // trocou de tipo: o exemplo deixa de valer
  assert.deepEqual(oQueVaiVirar('ACTION', 'PSN', psn, HOJE).slice(2), [{ rotulo: 'Prazo', valor: 'Sem prazo' }, { rotulo: 'Área', valor: 'Sem área (dá para escolher depois)' }]);
  assert.deepEqual(oQueVaiVirar('HABIT', 'X', null, HOJE).slice(2), [{ rotulo: 'Ritmo', valor: 'Todos os dias' }, { rotulo: 'Área', valor: 'Sem área (dá para escolher depois)' }]);
  assert.equal(oQueVaiVirar('QUEST', 'X', null, HOJE)[2].valor, AREAS[0].name, 'jornada e grande obra seguem na primeira área, como antes');
});

test('converter com o exemplo cria o que o "O que vai virar" mostrou, e a Clareza do Ar segue igual (1, uma vez)', () => {
  for (const exemplo of EXEMPLOS_DE_CRIACAO) {
    const f = fixture(), s = () => f.core.getState();
    const draft = s().addDraft(exemplo.titulo, 'nota');
    const p = preenchimentoDoExemplo(exemplo.id, new Date());
    const id = s().convertDraft(draft.id, p.tipo, propostaDoExemplo(p));
    assert.ok(id, exemplo.id);
    assert.equal(s().drafts.length, 0, `${exemplo.id}: o rascunho sai da Forja`);
    // Clareza do Ar de classificar: 1, como sempre. Um encargo com prazo futuro também ganha, pela regra que já existe
    // (ADR-009, Clareza do Planejamento), o +1 de encargo planejado com antecedência, igual ao criado pelo Invocar.
    const planejado = p.tipo === 'ACTION' ? s().tasks.find((t) => t.id === id).planningBonus?.amount ?? 0 : 0;
    assert.equal(s().user.xp_air, 1 + planejado, `${exemplo.id}: nenhuma regra de pontos nova`);
    if (p.tipo === 'ACTION' && !p.prazo.date) assert.equal(planejado, 0, `${exemplo.id}: sem prazo, sem Ar de planejamento`);
    const area = AREAS.find((a) => a.id === p.areaId);
    if (p.tipo === 'ACTION') {
      const task = s().tasks.find((t) => t.id === id);
      assert.equal(task.areaId, p.areaId, exemplo.id);
      assert.equal(task.subareaId ?? null, p.subareaId, exemplo.id);
      assert.equal(task.elementId, area?.elementId ?? 'terra', exemplo.id);
      assert.equal(task.description, 'nota');
      if (!p.prazo.date) assert.equal(task.dueDate ?? null, null, exemplo.id);
      else if (p.prazo.scope === 'day') { assert.equal(task.dueDate, p.prazo.date); assert.equal(task.dueScope ?? null, null); }
      else assert.equal(task.dueScope, p.prazo.scope, `${exemplo.id}: prazo de período`);
    } else {
      const habit = s().habits.find((h) => h.id === id);
      assert.equal(habit.areaId, p.areaId, exemplo.id);
      assert.equal(habit.subareaId ?? null, p.subareaId, exemplo.id);
      assert.equal(habit.elementId, area.elementId, `${exemplo.id}: o elemento é o da área`);
      assert.equal(habit.recurrenceType, p.ritmo.type, exemplo.id);
      assert.deepEqual(plain(habit.recurrenceConfig), plain(p.ritmo.config), exemplo.id);
    }
  }
});

test('sem exemplo, converter faz exatamente o de antes: encargo sem área nem prazo, ciclo diário sem categoria', () => {
  const f = fixture(), s = () => f.core.getState();
  const converter = (titulo, tipo, proposta) => { const id = s().convertDraft(s().addDraft(titulo).id, tipo, proposta); return (tipo === 'HABIT' ? s().habits : s().tasks).find((item) => item.id === id); };
  const task = converter('Ideia', 'ACTION');
  assert.equal(task.areaId, null);
  assert.equal(task.dueDate ?? null, null);
  assert.equal(task.elementId, 'terra');
  const habit = converter('Outra', 'HABIT');
  assert.equal(habit.areaId, 'sem-categoria');
  assert.equal(habit.recurrenceType, 'DAILY');
  // uma área que não existe é ignorada, sem criar categoria nova
  const estranho = converter('Mais uma', 'ACTION', { areaId: 'area-que-nao-existe', subareaId: 'x' });
  assert.equal(estranho.areaId, null);
  assert.equal(estranho.subareaId ?? null, null);
});

test('a Forja usa a sugestão, oferece os outros exemplos e mostra o que vai virar antes de criar', () => {
  const fonte = ler('src/pages/Forja.tsx');
  assert.match(fonte, /sugerirExemplo\(`\$\{selectedDraft\.title\} \$\{selectedDraft\.notes \?\? ''\}`\)/);
  assert.match(fonte, />Usar esta sugestão</);
  assert.match(fonte, /<BotaoDeExemplos [^>]*rotuloDoItem="Usar este"/);
  assert.match(fonte, />O que vai virar</);
  assert.match(fonte, /oQueVaiVirar\(classification, selectedDraft\.title, proposta\)/);
  assert.match(fonte, /convertDraft\(selectedDraft\.id, classification, propostaAtiva \? propostaDoExemplo\(propostaAtiva\) : undefined\)/);
  assert.match(fonte, /const propostaAtiva = proposta && proposta\.tipo === classification \? proposta : null;/, 'trocar o tipo à mão deixa o exemplo de lado');
});
