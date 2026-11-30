import { spawnSync } from 'node:child_process';

/*
 * Tests the published app on this computer, offline mode included:
 * builds with the same public flags as the Vercel build and serves it at
 * http://localhost:4173. The dev server (5173) has no offline copy.
 *
 * For the account, 4173 is another device: its local data is separate from
 * 5173 and from the Vercel link. To test offline, open it once, wait a few
 * seconds, stop this command (Ctrl+C) and reload the page.
 */
const env = { ...process.env, VITE_ENABLE_SUPABASE_AUTH: 'false', VITE_FORCE_BOOTSTRAP_CLOUD_SYNC: 'false' };
const shell = process.platform === 'win32';
const built = spawnSync('npx', ['vite', 'build'], { stdio: 'inherit', env, shell });
if (built.status !== 0) process.exit(built.status ?? 1);
console.log('\nApp compilado. Abra http://localhost:4173 (Ctrl+C para "desligar a internet" do app).\n');
spawnSync('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], { stdio: 'inherit', env, shell });
