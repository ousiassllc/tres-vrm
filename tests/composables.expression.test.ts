import { describe, expect, test } from 'bun:test';
import { effectScope } from 'vue';
import type { VRM } from '@pixiv/three-vrm';
import { useExpression } from '../src/composables/expression/use-expression';

function fakeVrm(): VRM {
  const set: Record<string, number> = {};
  return {
    meta: {},
    expressionManager: {
      setValue: (n: string, v: number) => {
        set[n] = v;
      },
      _values: set,
    },
  } as unknown as VRM;
}

describe('useExpression', () => {
  test('initializes preset refs at 0', () => {
    const scope = effectScope();
    scope.run(() => {
      const vrm = fakeVrm();
      const expr = useExpression(() => vrm);
      expect(expr.values.get('happy')?.value).toBe(0);
      expect(expr.values.get('aa')?.value).toBe(0);
    });
    scope.stop();
  });

  test('set() updates ref and writes to expressionManager', () => {
    const scope = effectScope();
    scope.run(() => {
      const vrm = fakeVrm();
      const expr = useExpression(() => vrm);
      expr.set('happy', 0.5);
      expect(expr.values.get('happy')?.value).toBe(0.5);
      const internal = (vrm.expressionManager as unknown as { _values: Record<string, number> })._values;
      expect(internal.happy).toBe(0.5);
    });
    scope.stop();
  });

  test('reset() zeros all values', () => {
    const scope = effectScope();
    scope.run(() => {
      const vrm = fakeVrm();
      const expr = useExpression(() => vrm);
      expr.setMany({ happy: 1, aa: 0.7 });
      expr.reset();
      expect(expr.values.get('happy')?.value).toBe(0);
      expect(expr.values.get('aa')?.value).toBe(0);
    });
    scope.stop();
  });
});
