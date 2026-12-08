/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import type * as HttpModule from './server/http.js';
import type * as NodeModule from './server/node.js';

const ROUTES = ['extract', 'brief'] as const;

/** Serves /api/* during `npm run dev` with the same handler the Vercel functions use in production. */
function localApi(): Plugin {
  return {
    name: 'carbonpassport-local-api',
    configureServer(server) {
      Object.assign(process.env, loadEnv(server.config.mode, process.cwd(), ''));
      for (const route of ROUTES) {
        server.middlewares.use(`/api/${route}`, (req, res) => {
          const respond = async () => {
            const { handleWebRequest } = (await server.ssrLoadModule('/server/http.ts')) as typeof HttpModule;
            const { toWebRequest, sendWebResponse } = (await server.ssrLoadModule(
              '/server/node.ts',
            )) as typeof NodeModule;
            req.url = `/api/${route}`;
            await sendWebResponse(await handleWebRequest(await toWebRequest(req), route), res);
          };
          respond().catch((error: unknown) => {
            server.config.logger.error(`/api/${route} failed: ${String(error)}`);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Something went wrong. Please try again.' }));
          });
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), localApi()],
  build: {
    target: 'es2022',
    sourcemap: false,
    rolldownOptions: {
      output: {
        // Vendor code changes rarely: separate chunks stay cached across app deploys.
        // `.` matches either path separator.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules.(react|react-dom|scheduler)./ },
            { name: 'zod', test: /node_modules.zod./ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    // UI tests load lazy screen chunks through jsdom, which is slow on a cold run.
    testTimeout: 20_000,
    coverage: {
      provider: 'v8',
      include: ['shared/**', 'server/**', 'src/**'],
      exclude: ['src/main.tsx', 'server/node.ts', '**/*.d.ts'],
      reporter: ['text', 'json-summary'],
      thresholds: { statements: 85, branches: 75, functions: 85, lines: 85 },
    },
  },
});
