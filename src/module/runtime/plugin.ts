// @ts-nocheck
// Nuxt 専用 runtime plugin。`#app` は Nuxt が dev/build 時に解決する仮想モジュール。
// addPlugin() 経由でロードされ、テストや type-check には含めない。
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
