import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const transpile = file => ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
const lib = { exports: {} };
new Function('module', 'exports', transpile('src/lib/backup/account-password.ts'))(lib, lib.exports);
const { changeAccountPassword, MIN_PASSWORD_LENGTH } = lib.exports;

/** A Supabase-like client answering with the given error codes in order (null = success). */
function client(...answers) {
  const calls = [];
  return { calls, auth: {
    updateUser: async attributes => { calls.push(['update', attributes]); const code = answers.shift(); return code ? { data: { user: null }, error: { code } } : { data: { user: { id: 'u1' } }, error: null }; },
    reauthenticate: async () => { calls.push(['code']); return { error: null }; },
  } };
}

test('the password changes for the signed-in account', async () => {
  const c = client(null);
  assert.equal(await changeAccountPassword(c, 'u1', 'nova-senha-1'), 'changed');
  assert.deepEqual(c.calls, [['update', { password: 'nova-senha-1' }]]);
});

test('when a recent confirmation is required, a code is e-mailed and the second call carries it', async () => {
  const c = client('reauthentication_needed', null);
  assert.equal(await changeAccountPassword(c, 'u1', 'nova-senha-1'), 'code-sent');
  assert.equal(await changeAccountPassword(c, 'u1', 'nova-senha-1', ' 123456 '), 'changed');
  assert.deepEqual(c.calls, [['update', { password: 'nova-senha-1' }], ['code'], ['update', { password: 'nova-senha-1', nonce: '123456' }]]);
});

test('short, repeated, weak or unconfirmed passwords and a bad code say why, and nothing changes silently', async () => {
  await assert.rejects(changeAccountPassword(client(), 'u1', 'curta'), new RegExp(`${MIN_PASSWORD_LENGTH} caracteres`));
  await assert.rejects(changeAccountPassword(client('same_password'), 'u1', 'nova-senha-1'), /diferente da atual/);
  await assert.rejects(changeAccountPassword(client('weak_password'), 'u1', 'nova-senha-1'), /fraca/);
  await assert.rejects(changeAccountPassword(client('reauthentication_not_valid'), 'u1', 'nova-senha-1', '000'), /Código inválido/);
  await assert.rejects(changeAccountPassword(client('anything_else'), 'u1', 'nova-senha-1'), /não mudou/);
  const offline = { auth: { updateUser: async () => { throw new TypeError('offline'); }, reauthenticate: async () => ({ error: null }) } };
  await assert.rejects(changeAccountPassword(offline, 'u1', 'nova-senha-1'), /Sem conexão/);
  const other = { auth: { updateUser: async () => ({ data: { user: { id: 'u2' } }, error: null }), reauthenticate: async () => ({ error: null }) } };
  await assert.rejects(changeAccountPassword(other, 'u1', 'nova-senha-1'), /Não foi possível confirmar/);
});

function panel(sync) {
  const slots = []; let si = 0, tree;
  const react = { useState(initial) { const i = si++; if (!(i in slots)) slots[i] = initial; return [slots[i], next => { slots[i] = next; }]; } };
  const jsx = { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }), Fragment: 'fragment' };
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', transpile('src/components/backup/AccountPasswordSection.tsx'))(id => id === 'react' ? react : id === 'react/jsx-runtime' ? jsx : id === 'lucide-react' ? { KeyRound: () => null } : id.endsWith('.css') ? {} : id.endsWith('/account-password') ? { MIN_PASSWORD_LENGTH } : null, mod, mod.exports);
  const flat = n => !n || typeof n !== 'object' ? [] : Array.isArray(n) ? n.flatMap(flat) : [n, ...flat(n.props?.children)];
  const text = n => Array.isArray(n) ? n.map(text).join('') : typeof n === 'object' ? text(n?.props?.children) : String(n ?? '');
  const render = () => { si = 0; tree = mod.exports.AccountPasswordSection({ sync }); };
  render();
  const nodes = () => flat(tree);
  return {
    render, content: () => text(tree), nodes,
    button: label => nodes().find(n => n.type === 'button' && text(n.props.children).includes(label)),
    fill(id, value) { nodes().find(n => n.type === 'input' && n.props.id === id).props.onChange({ target: { value } }); render(); },
    async submit() { nodes().find(n => n.type === 'form').props.onSubmit({ preventDefault() {} }); await new Promise(r => setImmediate(r)); render(); },
  };
}

test('the panel asks twice, then for the e-mailed code when needed, and confirms the change', async () => {
  const calls = [];
  const ui = panel({ changePassword: async (password, code) => { calls.push([password, code]); return calls.length === 1 ? 'code-sent' : 'changed'; } });
  ui.button('Trocar senha').props.onClick(); ui.render();
  ui.fill('account-new-password', 'nova-senha-1'); ui.fill('account-new-password-confirmation', 'outra');
  assert.match(ui.content(), /ainda não coincidem/);
  assert.equal(ui.button('Salvar nova senha').props.disabled, true);
  ui.fill('account-new-password-confirmation', 'nova-senha-1');
  await ui.submit();
  assert.match(ui.content(), /Enviamos um código/);
  assert.equal(ui.button('Confirmar código').props.disabled, true);
  ui.fill('account-password-code', '123456');
  await ui.submit();
  assert.deepEqual(calls, [['nova-senha-1', undefined], ['nova-senha-1', '123456']]);
  assert.match(ui.content(), /Senha trocada/);
  assert.equal(ui.nodes().some(n => n.type === 'input'), false, 'the typed passwords are gone');
});

test('a refused change keeps the panel open with the reason', async () => {
  const ui = panel({ changePassword: async () => { throw new Error('A nova senha precisa ser diferente da atual.'); } });
  ui.button('Trocar senha').props.onClick(); ui.render();
  ui.fill('account-new-password', 'nova-senha-1'); ui.fill('account-new-password-confirmation', 'nova-senha-1');
  await ui.submit();
  assert.match(ui.content(), /diferente da atual/);
  assert.equal(ui.button('Salvar nova senha').props.disabled, false);
});
