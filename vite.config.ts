import { execSync } from 'node:child_process';
import { defineConfig, type Plugin } from 'vite';

/**
 * A unique id for every build. The game compares its own id with
 * /version.json on the server to know when a newer version is live.
 */
function buildId(): string {
  let sha = process.env.WORKERS_CI_COMMIT_SHA ?? '';
  if (!sha) {
    try {
      sha = execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    } catch {
      sha = 'local';
    }
  }
  return `${sha.slice(0, 7)}-${Date.now().toString(36)}`;
}

const BUILD_ID = buildId();

/** Writes dist/version.json, which the game polls for updates. */
function versionFile(): Plugin {
  return {
    name: 'chef-version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ build: BUILD_ID, builtAt: new Date().toISOString() }),
      });
    },
  };
}

export default defineConfig({
  base: '/',
  define: {
    __BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  plugins: [versionFile()],
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
