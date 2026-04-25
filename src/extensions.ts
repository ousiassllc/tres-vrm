import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import type { VrmInstance } from './types';

export interface Extension<TName extends string, TApi> {
  name: TName;
  factory: (vrm: VrmInstance) => TApi;
}

export function defineVrmExtension<TName extends string, TApi>(
  name: TName,
  factory: (vrm: VrmInstance) => TApi,
): Extension<TName, TApi> {
  return { name, factory };
}

const cache = new WeakMap<VrmInstance, Map<string, unknown>>();

export function useVrmExtension<TName extends string, TApi>(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
  ext: Extension<TName, TApi>,
): ComputedRef<TApi | null> {
  return computed(() => {
    const v = toValue(vrm);
    if (!v) return null;
    let map = cache.get(v);
    if (!map) {
      map = new Map();
      cache.set(v, map);
    }
    if (!map.has(ext.name)) map.set(ext.name, ext.factory(v));
    return map.get(ext.name) as TApi;
  });
}
