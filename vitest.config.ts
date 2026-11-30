import { fileURLToPath } from 'node:url';
import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Resolve from this config file, not process.cwd(), so the same config works
// in the main checkout and in nested Orca worktrees.
const setupFile = fileURLToPath(new URL('./src/test/setup.ts', import.meta.url));

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: [setupFile],
    globals: true,
    // Nested Orca worktrees live inside the checkout; keep their tests out of
    // the main worktree's test run.
    exclude: [...configDefaults.exclude, '**/docink-*/**'],
  },
});