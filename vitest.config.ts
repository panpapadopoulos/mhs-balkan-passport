import { defineConfig } from 'vitest/config';

// Logic tests only: no React or Tailwind plugins needed.
export default defineConfig({
  test: { environment: 'jsdom', include: ['tests/**/*.test.ts'] },
});
