import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { serviceWorkerSource } from './src/lib/offline/service-worker-source';

/**
 * Emits `/sw.js` with the exact files of this build, so the installed app opens
 * with no connection. The page shell (opening image, icons, manifest) is read
 * from `index.html`; every JS and CSS file of the build is listed. Images, 3D and
 * sounds are cached as they are used, not up front.
 */
export function serviceWorker(version: string): Plugin {
  return {
    name: 'conselho-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const built = Object.values(bundle).map(item => item.fileName).filter(name => /\.(js|css)$/.test(name) && name !== 'sw.js');
      const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
      const shell = [...html.matchAll(/(?:href|src)="(\/(?:splash|icons)\/[^"?#]+)"/g)].map(match => match[1]);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: serviceWorkerSource(version, [...shell, ...built]) });
    },
  };
}
