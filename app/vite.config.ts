import { version } from "./package.json"
import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv } from "vite"
import { bootPreload } from "./vite-boot-preload"
import { serviceWorker } from "./vite-service-worker"
import { assertAccountBuildConfig } from "./src/lib/backup/account-build-config"

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  assertAccountBuildConfig(env, process.env.VERCEL === "1");
  // Each deploy gets its own id, so an app left open is offered the update even when the version number stays.
  const build = (process.env.VERCEL_GIT_COMMIT_SHA || Date.now().toString(36)).replace(/[^\w.-]/g, "").slice(0, 40);
  return {
  base: '/',
  plugins: [react(), {
    name: 'conselho-release',
    generateBundle() { this.emitFile({ type: 'asset', fileName: 'app-version.json', source: JSON.stringify({ format: 'conselho-release', version, build }) }); },
  }, bootPreload(), serviceWorker(`${version}-${build.slice(0, 12)}`)],
  define: { __APP_BUILD__: JSON.stringify(build) },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  };
});
