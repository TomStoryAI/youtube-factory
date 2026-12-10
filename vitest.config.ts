import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'episodes/**/*.test.ts'],
    environment: 'node',
  },
});
