// Nuxt runtime plugin. Loaded via addPlugin() in module/index.ts.
// This file is a thin shim — the actual import is handled by Nuxt's plugin loader.
import { defineNuxtPlugin } from '#app';

export default defineNuxtPlugin(() => {
  return {
    provide: {
      tresVrm: {
        version: '0.1.0',
      },
    },
  };
});
