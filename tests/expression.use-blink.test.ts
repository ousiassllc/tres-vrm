import { describe, expect, test } from 'bun:test';
import { effectScope } from 'vue';
import type { VRM } from '@pixiv/three-vrm';
import { useBlink } from '../src/composables/expression/use-blink';

function fakeVrm(): { vrm: VRM; values: Record<string, number> } {
  const values: Record<string, number> = {};
  const vrm = {
    meta: {},
    expressionManager: {
      setValue: (n: string, v: number) => {
        values[n] = v;
      },
    },
  } as unknown as VRM;
  return { vrm, values };
}

describe('useBlink', () => {
  test('respectReducedMotion=false なら enabled は true', () => {
    const scope = effectScope();
    scope.run(() => {
      const { vrm } = fakeVrm();
      const blink = useBlink(() => vrm, { respectReducedMotion: false });
      expect(blink.enabled.value).toBe(true);
    });
    scope.stop();
  });

  test('blinkOnce は blink Expression を 1 → 0 に動かす', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const { vrm, values } = fakeVrm();
      const blink = useBlink(() => vrm, { durationMs: 5, respectReducedMotion: false });
      blink.blinkOnce();
      expect(values.blink).toBe(1);
      await new Promise((r) => setTimeout(r, 20));
      expect(values.blink).toBe(0);
    });
    scope.stop();
  });

  test('enabled=false に変えるとタイマーが解除されてもエラーにならない', () => {
    const scope = effectScope();
    scope.run(() => {
      const { vrm } = fakeVrm();
      const blink = useBlink(() => vrm, { respectReducedMotion: false });
      blink.enabled.value = false;
      expect(blink.enabled.value).toBe(false);
    });
    scope.stop();
  });
});
