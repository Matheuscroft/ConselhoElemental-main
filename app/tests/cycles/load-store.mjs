import { build } from 'esbuild';
import { installLegacyProfiles } from '../support/legacy-profiles.mjs';
import { createRequire } from 'node:module';
import { webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
// Real Zustand commands, bundled without browser/network. Every instance gets empty in-memory storage.
const bundled = await build({ entryPoints: ['src/stores/appStore.ts'], bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': fileURLToPath(new URL('../../src', import.meta.url)) }, logLevel: 'silent' });
export function fixture() {
  const memory = new Map();
  const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value), removeItem: key => memory.delete(key) };
  const module = { exports: {} };
  new Function('require', 'module', 'exports', 'window', 'crypto', bundled.outputFiles[0].text)(createRequire(import.meta.url), module, module.exports, { localStorage: storage }, webcrypto);
  installLegacyProfiles(module.exports.useAppStore);
  return { store: module.exports.useAppStore, memory };
}
