import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      'tres-vrm': resolve(__dirname, '../../src/index.ts'),
      '@tres-vrm/playground-shared': resolve(__dirname, '../shared/index.ts'),
    },
  },
});
