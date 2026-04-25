import type { VRM } from '@pixiv/three-vrm';
import { LRUMap } from '../../utils/lru';

const DEFAULT_MAX = 4;

let store: LRUMap<Promise<VRM>> | null = null;

export function getVrmCache(max = DEFAULT_MAX): LRUMap<Promise<VRM>> {
  if (!store) store = new LRUMap<Promise<VRM>>({ max });
  return store;
}

export function setVrmCacheMax(max: number): void {
  const next = new LRUMap<Promise<VRM>>({ max });
  if (store) {
    for (const [k, v] of store.entries()) next.set(k, v);
  }
  store = next;
}

export function clearVrmCache(): void {
  store?.clear();
}

export function deleteVrmCacheEntry(key: string): void {
  store?.delete(key);
}
