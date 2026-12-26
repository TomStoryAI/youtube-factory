import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'episodes/**/*.test.ts', 'tools/**/*.test.mjs'],
    environment: 'node',
    // The collision tests walk through every moment of a film.
    testTimeout: 60_000,
  },
});
