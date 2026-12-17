import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Liceu (ADR-018), fase 4: formação, ligações e exportação. Nada disso dá ponto.
const out = await build({ stdin: { contents: `export * from './src/lib/liceu/formacao'; export * from './src/lib/liceu/tipos';
  export { encodeCore, decodeCore } from './src/lib/domain/format2'; export * from './src/lib/liceu/foto';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

function mestrado() {
  const f = fixture(), s = () => f.core.getState();
  const c = s().addCurso({ nome: 'Mestrado', tipo: 'mestrado', modalidade: 'presencial', situacao: 'cursando', esforco: 1 });
  s().addDisciplinas(c.id, null, ['Métodos']);
  const curso = () => s().liceuItens.find(item => item.id === c.id);
  const disciplina = () => lib.disciplinasDe(s().liceuItens, c.id)[0];
  return { s, curso, disciplina };
}

test('marcos, horas e documentos: somam, não pontuam e sobrevivem à edição e à sincronização', () => {
  const { s, curso } = mestrado();
  const antes = s().user.totalScore;
  s().addMarco(curso().id, 'Qualificação', '2027-05-10');
  s().marcarMarco(curso().id, curso().marcos[0].id, true);
  s().addHoraComplementar(curso().id, { nome: 'Congresso', horas: 8.5, dia: '2026-03-04' });
  s().addHoraComplementar(curso().id, { nome: 'Oficina', horas: 4, dia: '2026-03-05' });
  s().addDocumento(curso().id, 'Certificado do congresso');
  s().ligarCurso(curso().id, { orientador: ' Ana ', horasExigidas: 100, mensalidadeId: 'conta', estagioId: 'trabalho' });
  assert.throws(() => s().addHoraComplementar(curso().id, { nome: 'x', horas: NaN, dia: '2026-03-04' }), /horas/);
  assert.equal(s().user.totalScore, antes);
  assert.equal(lib.horasFeitas(curso()), 12.5);
  assert.ok(!lib.marcosSugeridos('mestrado', curso().marcos).includes('Qualificação'));
  s().updateCurso(curso().id, { nome: 'Mestrado', tipo: 'mestrado', modalidade: 'presencial', situacao: 'cursando', esforco: 1 });
  const volta = lib.decodeCore(plain(lib.encodeCore(plain(s())))).liceuItens.find(item => item.id === curso().id);
  assert.deepEqual([volta.orientador, volta.marcos[0].feito, volta.horas.length, volta.documentos.length, volta.estagioId], ['Ana', true, 2, 1, 'trabalho']);
  s().removerDaFormacao(curso().id, 'horas', curso().horas[0].id);
  s().ligarCurso(curso().id, { mensalidadeId: undefined });
  assert.deepEqual([lib.horasFeitas(curso()), curso().mensalidadeId, curso().orientador], [4, undefined, 'Ana']);
});

test('bibliografia e exportação: nomes em vez de ids, e o CSV protegido contra fórmula', () => {
  const { s, curso, disciplina } = mestrado();
  s().ligarLivroADisciplina(disciplina().id, 'l1', true);
  s().ligarLivroADisciplina(disciplina().id, 'l1', true);
  assert.deepEqual(plain(disciplina().livros), ['l1']);
  s().updateDisciplina(disciplina().id, { nome: '=Métodos' });
  const dados = lib.exportarCurso(s().liceuItens, [], curso(), () => [{ tipo: 'prova', nota: 8.5, titulo: 'P1' }], [{ id: 'l1', titulo: 'Manual' }], '2026-03-04');
  assert.deepEqual(plain([dados.disciplinas[0].livros, dados.disciplinas[0].media, dados.disciplinas[0].notas[0].titulo]), [['Manual'], 8.5, 'P1']);
  assert.match(lib.historicoEmCsv(dados), /;'=Métodos;cursando;"8,5";0/);
});

test('a foto do certificado vai para a pasta da conta, no espaço do Liceu, e sai junto com a conta', async () => {
  const guardados = new Set();
  const cliente = { storage: { from: balde => {
    assert.equal(balde, 'liceu');
    return {
      upload: async caminho => { guardados.add(caminho); return { error: null }; },
      createSignedUrl: async caminho => ({ data: { signedUrl: `https://servidor/${caminho}` } }),
      remove: async caminhos => { caminhos.forEach(item => guardados.delete(item)); return { data: caminhos, error: null }; },
      list: async pasta => ({ data: [...guardados].filter(item => item.startsWith(`${pasta}/`)).map(item => ({ name: item.slice(pasta.length + 1) })), error: null }),
    };
  } } };
  const foto = await lib.enviarDocumento(cliente, 'u1', new Blob(['x']));
  assert.match(foto, /^foto:u1\/[0-9a-f-]+\.jpg$/);
  assert.match(await lib.urlDoDocumento(cliente, foto), /^https:\/\/servidor\/u1\//);
  const { s, curso } = mestrado();
  s().addDocumento(curso().id, 'Diploma');
  s().fotoDoDocumento(curso().id, curso().documentos[0].id, foto);
  assert.equal(curso().documentos[0].foto, foto);
  s().fotoDoDocumento(curso().id, curso().documentos[0].id, undefined);
  assert.equal('foto' in curso().documentos[0], false);
  await lib.apagarDocumentos(cliente, [foto]);
  assert.equal(guardados.size, 0);
  await lib.enviarDocumento(cliente, 'u1', new Blob(['y']));
  await lib.apagarDocumentosDaConta(cliente, 'u1');
  assert.equal(guardados.size, 0);
});
