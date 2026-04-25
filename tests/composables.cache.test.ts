import { describe, expect, test } from 'bun:test';
import { getVrmCache, setVrmCacheMax, clearVrmCache } from '../src/composables/core/cache';

describe('VrmCache', () => {
  test('shared instance respects max', () => {
    setVrmCacheMax(2);
    const cache = getVrmCache();
    cache.set('a', Promise.resolve({} as never));
    cache.set('b', Promise.resolve({} as never));
    cache.set('c', Promise.resolve({} as never));
    expect(cache.has('a')).toBe(false);
    expect(cache.has('b')).toBe(true);
    expect(cache.has('c')).toBe(true);
    clearVrmCache();
  });
});
