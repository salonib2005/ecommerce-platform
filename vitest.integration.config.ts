import { defineConfig } from 'vitest/config';
import path from 'path';

/** Integration tests hit a real (test) Postgres + Redis via Docker, so they run node-side, not jsdom. */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/integration/**/*.test.ts'],
    setupFiles: ['./tests/integration-setup.ts'],
    hookTimeout: 30000,
    testTimeout: 30000,
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
});
