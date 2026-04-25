export interface LRUOptions {
  max: number;
  onEvict?: (key: string, value: unknown) => void;
}

export class LRUMap<V> {
  private readonly data = new Map<string, V>();
  readonly max: number;
  private readonly onEvict?: (key: string, value: V) => void;

  constructor(options: LRUOptions) {
    if (options.max < 1) throw new RangeError('LRUMap.max must be >= 1');
    this.max = options.max;
    this.onEvict = options.onEvict as ((key: string, value: V) => void) | undefined;
  }

  get size(): number {
    return this.data.size;
  }

  has(key: string): boolean {
    return this.data.has(key);
  }

  get(key: string): V | undefined {
    if (!this.data.has(key)) return undefined;
    const value = this.data.get(key) as V;
    this.data.delete(key);
    this.data.set(key, value);
    return value;
  }

  set(key: string, value: V): void {
    if (this.data.has(key)) {
      this.data.delete(key);
    }
    this.data.set(key, value);
    while (this.data.size > this.max) {
      const oldest = this.data.keys().next();
      if (oldest.done) break;
      const evictKey = oldest.value;
      const evictValue = this.data.get(evictKey) as V;
      this.data.delete(evictKey);
      this.onEvict?.(evictKey, evictValue);
    }
  }

  delete(key: string): boolean {
    const v = this.data.get(key);
    const ok = this.data.delete(key);
    if (ok && v !== undefined) this.onEvict?.(key, v);
    return ok;
  }

  clear(): void {
    if (this.onEvict) {
      for (const [k, v] of this.data) this.onEvict(k, v);
    }
    this.data.clear();
  }

  *entries(): IterableIterator<[string, V]> {
    yield* this.data.entries();
  }
}
