import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router';
import { SAMPLES } from '@tres-vrm/playground-shared';

const samples = import.meta.glob('./samples/**/*.vue');

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: `/${SAMPLES[0]?.id ?? '01'}` },
  ...SAMPLES.map<RouteRecordRaw>((s) => ({
    path: `/${s.id}`,
    name: s.id,
    meta: { sample: s },
    component: () => {
      const path = `./samples/${s.category}/${s.file}.vue`;
      const loader = samples[path];
      if (!loader) return Promise.resolve({ template: `<div>Missing: ${path}</div>` });
      return loader() as Promise<unknown>;
    },
  })),
];

export const router = createRouter({
  history: createWebHashHistory(),
  routes,
});
