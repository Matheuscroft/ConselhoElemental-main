import test from 'node:test';
import { build } from 'esbuild';
import { createRequire } from 'node:module';

// The TypeScript suites in this folder were written for Deno (`Deno.test`); none of the usual
// commands ran them. They run here, bundled, with `Deno.test` mapped to node:test.
const require = createRequire(import.meta.url);
for (const file of ['fitness-history', 'native-reward-projection', 'native-workout-reward']) {
  const out = await build({ entryPoints: [`tests/workout/${file}.test.ts`], bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent', alias: { '@': `${process.cwd()}/src` } });
  const Deno = { test: (name, fn) => test(`${file}: ${name}`, fn) };
  new Function('require', 'module', 'exports', 'Deno', out.outputFiles[0].text)(require, { exports: {} }, {}, Deno);
}
