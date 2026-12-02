import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/*
 * The documentation was organized on 02/12/2026 (item 18 of docs/PENDENCIAS.md) after months of batch
 * reports piling up in docs/. This runs inside `verify:release`, which Vercel runs before every deploy,
 * so a document out of place stops the publication. Every message says where the file belongs.
 * To change the map itself, change docs/README.md and this test together, agreed with Matheus.
 */
const here = dirname(fileURLToPath(import.meta.url));
const app = resolve(here, '../..');
const docs = join(app, 'docs');
const posix = path => path.split(sep).join('/');
const MAP = 'Veja o mapa em docs/README.md.';

const ROOT_FILES = new Set(['README.md', 'PENDENCIAS.md', 'CHANGELOG.md']);
/** Folder → which files it accepts. Chapters hold Markdown only, with no subfolders. */
const FOLDERS = {
  '00-Overview': /\.md$/,
  '01-Domain-Core': /\.md$/,
  '02-Platform-Architecture': /\.md$/,
  '04-ADRs': /^ADR-\d{3}-[\w-]+\.md$/,
  operacao: /\.md$/,
  assets: /\.(png|jpe?g|svg|webp|gif)$/i,
  generated: /\.(txt|json|csv)$/,
};
const SKIP = new Set(['node_modules', 'dist', '.git', '.vercel', 'coverage']);

const entries = dir => readdirSync(dir, { withFileTypes: true });
const walk = (dir, skip = new Set()) => entries(dir).flatMap(entry => {
  const path = join(dir, entry.name);
  if (entry.isDirectory()) return skip.has(entry.name) ? [] : walk(path, skip);
  return [path];
});

test('docs/ holds only the files and folders of the map', () => {
  const problems = [];
  for (const entry of entries(docs)) {
    if (entry.isFile() && !ROOT_FILES.has(entry.name)) {
      problems.push(`docs/${entry.name}: arquivo solto na raiz de docs/. Na raiz só ficam README.md, PENDENCIAS.md e CHANGELOG.md; regra vai para o capítulo dela, decisão para 04-ADRs/, procedimento para operacao/, registro de entrega numa linha do CHANGELOG.md.`);
    } else if (entry.isDirectory() && !(entry.name in FOLDERS) && entry.name !== 'archive') {
      problems.push(`docs/${entry.name}/: pasta fora do mapa. Use uma das pastas existentes (${Object.keys(FOLDERS).join(', ')}).`);
    }
  }
  for (const [folder, accepts] of Object.entries(FOLDERS)) {
    for (const entry of entries(join(docs, folder))) {
      const where = `docs/${folder}/${entry.name}`;
      if (entry.isDirectory()) problems.push(`${where}/: subpasta não permitida em ${folder}/; deixe o arquivo direto em docs/${folder}/.`);
      else if (!accepts.test(entry.name)) {
        problems.push(folder === '04-ADRs'
          ? `${where}: ADR se chama ADR-NNN-titulo.md (próximo número livre).`
          : `${where}: ${folder}/ não aceita este tipo de arquivo.`);
      }
    }
  }
  assert.deepEqual(problems, [], `${problems.join('\n')}\n${MAP}`);
});

test('docs/archive is read-only: no file is added after 02/12/2026', () => {
  const manifest = new Set(readFileSync(join(here, 'archive-manifest.txt'), 'utf8')
    .split(/\r?\n/).filter(line => line && !line.startsWith('#')));
  const archive = join(docs, 'archive');
  const added = walk(archive).map(path => posix(relative(archive, path))).filter(path => !manifest.has(path));
  assert.deepEqual(added, [], `${added.map(path => `docs/archive/${path}: o arquivo é só leitura (histórico até 02/12/2026). Documento novo vai para a pasta do mapa; não acrescente linhas ao archive-manifest.txt.`).join('\n')}\n${MAP}`);
});

test('no .diff or .patch files are kept in the app', () => {
  const found = walk(app, SKIP).filter(path => /\.(diff|patch)$/i.test(path)).map(path => posix(relative(app, path)));
  assert.deepEqual(found, [], `${found.join('\n')}\nDiffs não são versionados: o histórico fica no Git.`);
});

test('the process docs of the AI agents stay in .agents/processo, Markdown only', () => {
  const processo = join(app, '.agents', 'processo');
  const wrong = entries(processo).filter(entry => !entry.isFile() || !entry.name.endsWith('.md')).map(entry => entry.name);
  assert.deepEqual(wrong, [], `.agents/processo/ aceita só arquivos .md: ${wrong.join(', ')}`);
});
