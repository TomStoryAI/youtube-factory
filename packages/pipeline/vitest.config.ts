import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['**/*.test.ts', '{tools,animation}/**/*.test.mjs'],
    exclude: ['node_modules/**', '.cache/**', 'tools/**/node_modules/**'],
    environment: 'node',
  },
});
