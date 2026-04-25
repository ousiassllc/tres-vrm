import { describe, expect, test } from 'bun:test';
import { LRUMap } from '../src/utils/lru';

describe('LRUMap', () => {
  test('evicts oldest entries when full', () => {
    const evicted: string[] = [];
    const lru = new LRUMap<number>({ max: 2, onEvict: (k) => evicted.push(k) });
    lru.set('a', 1);
    lru.set('b', 2);
    lru.set('c', 3);
    expect(lru.has('a')).toBe(false);
    expect(evicted).toEqual(['a']);
    expect(lru.size).toBe(2);
  });

  test('refreshes recency on get', () => {
    const lru = new LRUMap<number>({ max: 2 });
    lru.set('a', 1);
    lru.set('b', 2);
    lru.get('a');
    lru.set('c', 3);
    expect(lru.has('a')).toBe(true);
    expect(lru.has('b')).toBe(false);
  });

  test('rejects max < 1', () => {
    expect(() => new LRUMap({ max: 0 })).toThrow();
  });
});
