import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['.claude/hooks/*.test.mjs'],
    environment: 'node',
  },
});
