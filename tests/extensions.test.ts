import { describe, expect, test } from 'bun:test';
import { effectScope, shallowRef } from 'vue';
import type { VRM } from '@pixiv/three-vrm';
import { defineVrmExtension, useVrmExtension } from '../src/extensions';

describe('VRM extensions', () => {
  test('defineVrmExtension stores name + factory', () => {
    const ext = defineVrmExtension('foo', () => ({ ping: () => 1 }));
    expect(ext.name).toBe('foo');
    expect(typeof ext.factory).toBe('function');
  });

  test('useVrmExtension returns null for empty vrm and caches per VRM', () => {
    const ext = defineVrmExtension('counter', () => {
      let n = 0;
      return { inc: () => ++n };
    });

    const scope = effectScope();
    scope.run(() => {
      const v = shallowRef<VRM | null>(null);
      const out = useVrmExtension(v, ext);
      expect(out.value).toBeNull();
      v.value = {} as VRM;
      const api = out.value!;
      expect(api.inc()).toBe(1);
      expect(api.inc()).toBe(2);
      // Same VRM → same instance
      expect(out.value).toBe(api);
    });
    scope.stop();
  });
});
