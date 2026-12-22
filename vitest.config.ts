import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // The site's tests live next to its code in src/lib, the product shots' in renders/test;
    // run once (no watch).
    include: ['src/lib/**/*.test.ts', 'renders/test/**/*.test.ts'],
  },
});
