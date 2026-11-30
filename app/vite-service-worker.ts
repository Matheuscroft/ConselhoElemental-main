import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { serviceWorkerSource } from './src/lib/offline/service-worker-source';

/**
 * Writes `/sw.js` with the exact files of this build, so the installed app opens
 * with no connection. The list is taken after every other plugin has finished
 * (`writeBundle`) and checked against the files on disk: Vite drops CSS-only
 * chunks late in the build, and a listed file that does not exist would make
 * the browser refuse to keep the app offline. The page shell (opening image,
 * icons) is read from `index.html`. Images, 3D and sounds are cached on use.
 */
export function serviceWorker(version: string): Plugin {
  return {
    name: 'conselho-service-worker',
    apply: 'build',
    writeBundle(options, bundle) {
      const dir = options.dir ?? 'dist';
      const built = Object.keys(bundle).filter(name => /\.(js|css)$/.test(name) && name !== 'sw.js');
      const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
      const shell = [...html.matchAll(/(?:href|src)="(\/(?:splash|icons)\/[^"?#]+)"/g)].map(match => match[1].slice(1));
      const files = [...shell, ...built].filter(name => existsSync(join(dir, name)));
      writeFileSync(join(dir, 'sw.js'), serviceWorkerSource(version, files));
    },
  };
}
