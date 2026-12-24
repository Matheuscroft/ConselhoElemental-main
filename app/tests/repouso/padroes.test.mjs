import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from '../elemental/load-component.mjs';

// Repouso, fase 3 (ADR-010): regularidade, o que anda junto, a Lua da noite e o exportar.
const padroes = loadComponent('src/lib/repouso/padroes.ts'), { paraCsv, paraJson } = loadComponent('src/lib/repouso/exportar.ts');

const chave = data => `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
/** Os dias de dezembro de 2026 em que a pessoa acorda; 20/12/2026 é domingo. */
const dia = n => chave(new Date(2026, 11, n, 12));
const HOJE = dia(24);
const noite = (n, { dormiu = '23:00', acordou = '07:00', ...extra } = {}) => {
  const [h, m] = dormiu.split(':').map(Number), [ha, ma] = acordou.split(':').map(Number);
  const inicio = new Date(2026, 11, h > 12 ? n - 1 : n, h, m), fim = new Date(2026, 11, n, ha, ma);
  return { id: `n${n}`, tipo: 'noite', dia: dia(n), inicio: inicio.toISOString(), fim: fim.toISOString(), minutos: (fim - inicio) / 60000, metaMinutos: 450, origem: 'manual', idExterno: null,
    qualidade: null, latenciaMinutos: null, despertares: null, fases: null, ...extra };
};
const curta = n => noite(n, { dormiu: '02:00' });
const sonho = (n, dados = {}) => ({ ...noite(n), id: `s${n}`, tipo: 'sonho', minutos: 0, metaMinutos: null, sonho: { lembrou: true, texto: 'voei', etiquetas: ['céu'], tom: null, lucido: false, recorrente: false, ...dados } });
const mare = (n, valor, energia = null) => ({ id: `m${n}`, dia: dia(n), registradoEm: `${dia(n)}T12:00:00.000Z`, valor, energia, emocoes: [], motivos: [] });
const nada = { registros: [], mares: [], trabalho: [], treinos: new Set(), agua: new Set() };

test('a regularidade mede o quanto os horários se afastam do costume, inclusive em volta da meia-noite', () => {
  assert.equal(padroes.regularidade([14, 15, 16, 17].map(n => noite(n))), null, 'com quatro noites ainda não diz nada');
  const igual = padroes.regularidade([14, 15, 16, 17, 18].map(n => noite(n)));
  assert.deepEqual([igual.dormir, igual.acordar, igual.ritmo], [0, 0, 'firme']);
  const emVolta = padroes.regularidade([14, 15, 16, 17].flatMap((n, i) => [noite(n, { dormiu: i % 2 ? '23:40' : '00:20' })]).concat(noite(18, { dormiu: '00:00' })));
  assert.equal(emVolta.dormir, 16, '23:40 e 00:20 estão a 20 minutos da meia-noite, não a um dia');
  assert.equal(padroes.regularidade([noite(14), noite(15), noite(16), curta(17), curta(18)]).ritmo, 'muito-solto');
  assert.equal(padroes.distanciaNoRelogio(1430, 10), 20);
  assert.equal(padroes.distanciaNoRelogio(10, 1430), -20);
});

test('o fim de semana só é comparado com três noites de cada lado', () => {
  const semana = [14, 15, 16, 17].map(n => noite(n)), folga = [12, 13, 19].map(n => noite(n, { dormiu: '00:30', acordou: '09:00' }));
  assert.deepEqual(padroes.regularidade([...semana, ...folga]).fimDeSemana, { dormir: 90, acordar: 120 });
  assert.equal(padroes.regularidade([...semana, ...folga.slice(0, 2)]).fimDeSemana, null);
});

test('humor e energia comparam noite na meta com noite curta, e dia sem noite não conta', () => {
  const registros = [10, 11, 12].map(n => noite(n)).concat([13, 14, 15].map(curta));
  const mares = [10, 11, 12].map(n => mare(n, 2, 1)).concat([13, 14, 15].map(n => mare(n, -1, -2)), [16, 17].map(n => mare(n, 3, 3)));
  const { humor, energia } = padroes.oQueAndaComOSono({ ...nada, registros, mares }, HOJE);
  assert.deepEqual([humor.diferenca, humor.diasCom, humor.diasSem], [3, 3, 3]);
  assert.equal(energia.diferenca, 3);
  assert.equal(padroes.oQueAndaComOSono({ ...nada, registros: registros.slice(0, 5), mares }, HOJE).humor, null, 'duas noites curtas ainda são acaso');
});

test('o trabalho do dia entra com foco e desgaste, e dois trabalhos no mesmo dia contam uma vez', () => {
  const noites = [7, 8, 9].map(n => noite(n)).concat([10, 11, 14].map(curta));
  const trabalho = [7, 8, 9].map(n => ({ dia: dia(n), oficio: { minutos: 480, foco: 4, desgaste: 2 } })).concat([10, 11, 14].map(n => ({ dia: dia(n), oficio: { minutos: 480, foco: 2, desgaste: 4 } })),
    [{ dia: dia(7), oficio: { minutos: 60, foco: 4 } }, { dia: dia(15), oficio: { minutos: 480, foco: 1 } }]);
  const { foco, desgaste } = padroes.trabalhoDepoisDoSono(noites, trabalho);
  assert.deepEqual([foco.diferenca, foco.diasCom, foco.diasSem, desgaste.diferenca], [2, 3, 3, -2]);
});

test('a noite seguinte olha o dia anterior e só conta depois do primeiro uso do módulo', () => {
  // Treinou em 9, 11 e 13: as noites longas são as de 10, 12 e 14. A de 5 é de antes do primeiro treino.
  const registros = [noite(5), noite(10), noite(12), noite(14), curta(11), curta(13), curta(15)];
  const treinos = new Set([9, 11, 13].map(dia)), trabalho = [9, 11, 13].map(n => ({ dia: dia(n), oficio: { minutos: 540 } })).concat([10, 12, 14].map(n => ({ dia: dia(n), oficio: { minutos: 300 } })));
  const { noiteSeguinte } = padroes.oQueAndaComOSono({ ...nada, registros, treinos, trabalho }, HOJE);
  assert.deepEqual(noiteSeguinte.map(item => [item.id, item.diasCom, item.diasSem, item.diferenca]), [['treino', 3, 3, 180], ['jornada-longa', 3, 3, 180]]);
});

test('os pesadelos comparam dias com sonho anotado, não todos os dias', () => {
  const registros = [10, 11, 12].map(n => noite(n)).concat([13, 14, 15, 16].map(curta), [10, 11, 12].map(n => sonho(n)), [13, 14].map(n => sonho(n, { tom: 'pesadelo' })), [sonho(15), sonho(16, { lembrou: false, texto: '' })]);
  const { pesadelos } = padroes.oQueAndaComOSono({ ...nada, registros }, HOJE);
  assert.deepEqual([pesadelos.mediaCom, Math.round(pesadelos.mediaSem), pesadelos.diasSem], [0, 67, 3]);
});

test('a Lua é a da hora em que dormiu; no sonho, a da meia-noite daquele dia', () => {
  const quando = [];
  const faseDe = data => { quando.push(`${chave(data)} ${data.getHours()}`); return data.getHours() === 23 ? 'Lua Cheia' : 'Lua Nova'; };
  assert.equal(padroes.luaDaNoite(noite(10), faseDe), 'Lua Cheia');
  assert.equal(padroes.luaDaNoite(sonho(10), faseDe), 'Lua Nova');
  assert.deepEqual(quando, [`${dia(9)} 23`, `${dia(10)} 0`]);
  assert.deepEqual(padroes.sonoPorFaseDaLua([10, 11, 12].map(n => noite(n)).concat(curta(13)), faseDe), [{ fase: 'Lua Cheia', noites: 3, minutos: 480 }]);
});

test('o arquivo só leva notas e sonhos se a pessoa marcar, e a planilha não executa fórmula', () => {
  const registros = [noite(10, { nota: '=SOMA(1)', qualidade: 4 }), sonho(10, { texto: 'mar, e "casa"' })];
  const seco = paraCsv(registros, { incluirNotas: false, incluirSonhos: false });
  assert.equal(seco.trim().split('\r\n').length, 2);
  assert.doesNotMatch(seco, /SOMA|mar|sonho/);
  assert.match(seco, /2026-12-10,noite,2026-12-09 23:00,2026-12-10 07:00,480,450,sim,4,Boa/);
  const cheio = paraCsv(registros, { incluirNotas: true, incluirSonhos: true });
  assert.match(cheio, /'=SOMA\(1\)/);
  assert.match(cheio, /"mar, e ""casa"""/);
  const colunas = cheio.split('\r\n')[0].split(',').length;
  assert.equal(cheio.split('\r\n')[1].split(',').length, colunas, 'a linha da noite tem todas as colunas');
  const json = JSON.parse(paraJson(registros, { incluirNotas: false, incluirSonhos: false }));
  assert.deepEqual(json.registros.map(item => [item.tipo, 'nota' in item]), [['noite', false]]);
  assert.equal(JSON.parse(paraJson(registros, { incluirNotas: false, incluirSonhos: true })).registros[1].sonho.texto, 'mar, e "casa"');
});
