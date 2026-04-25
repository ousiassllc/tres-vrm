import { resolve } from 'node:path';

export default defineNuxtConfig({
  modules: ['@tresjs/nuxt', 'tres-vrm/nuxt'],
  tresVrm: {
    devtools: true,
    cacheRoutes: ['/avatars/**.vrm'],
  },
  alias: {
    'tres-vrm': resolve(__dirname, '../../src/index.ts'),
    'tres-vrm/nuxt': resolve(__dirname, '../../src/module/index.ts'),
    '@tres-vrm/playground-shared': resolve(__dirname, '../shared/index.ts'),
  },
  vite: { ssr: { noExternal: ['tres-vrm'] } },
});
