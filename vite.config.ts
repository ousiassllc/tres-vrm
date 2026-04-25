import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const ENTRIES = {
  index: 'src/index.ts',
  'core/index': 'src/core.ts',
  'humanoid/index': 'src/humanoid.ts',
  'expression/index': 'src/expression.ts',
  'lookat/index': 'src/lookat.ts',
  'animation/index': 'src/animation.ts',
  'springbone/index': 'src/springbone.ts',
  'constraint/index': 'src/constraint.ts',
  'mtoon/index': 'src/mtoon.ts',
  'camera/index': 'src/camera.ts',
  'devtools/index': 'src/devtools.ts',
  'compat/index': 'src/compat/index.ts',
  module: 'src/module/index.ts',
  'module/runtime/devtools-handler': 'src/module/runtime/devtools-handler.ts',
  'module/runtime/plugin': 'src/module/runtime/plugin.ts',
  'module/runtime/use-vrm-asset': 'src/module/runtime/use-vrm-asset.ts',
  'module/runtime/TresVrmSsrPlaceholder': 'src/module/runtime/TresVrmSsrPlaceholder.vue',
};

export default defineConfig({
  plugins: [vue()],
  build: {
    target: 'es2022',
    sourcemap: true,
    minify: false,
    lib: {
      entry: Object.fromEntries(
        Object.entries(ENTRIES).map(([k, v]) => [k, resolve(__dirname, v)]),
      ),
      formats: ['es'],
      fileName: (_format, name) => `${name}.js`,
    },
    rollupOptions: {
      external: [
        'vue',
        '@vueuse/core',
        '@tresjs/core',
        'three',
        /^three\//,
        /^@pixiv\/three-vrm/,
        /^@nuxt\//,
        /^node:/,
        '#app',
        'h3',
      ],
      output: {
        preserveModules: false,
        chunkFileNames: 'chunks/[name]-[hash].js',
      },
    },
  },
});
