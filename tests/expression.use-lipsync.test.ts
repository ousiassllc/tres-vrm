import { describe, expect, test } from 'bun:test';
import { effectScope } from 'vue';
import type { VRM } from '@pixiv/three-vrm';
import { useLipSync } from '../src/composables/expression/use-lipsync';

function fakeVrm(opts: { expressions?: string[] }): { vrm: VRM; values: Record<string, number> } {
  const values: Record<string, number> = {};
  const vrm = {
    meta: { metaVersion: '1.0' },
    expressionManager: {
      expressions: (opts.expressions ?? []).map((expressionName) => ({ expressionName })),
      setValue: (n: string, v: number) => {
        values[n] = v;
      },
    },
    humanoid: { getNormalizedBoneNode: () => null },
  } as unknown as VRM;
  return { vrm, values };
}

describe('useLipSync', () => {
  test('source が null のときは何もしない', () => {
    const scope = effectScope();
    scope.run(() => {
      const { vrm } = fakeVrm({ expressions: ['aa'] });
      const lip = useLipSync(() => vrm, () => null);
      expect(lip.enabled.value).toBe(true);
      expect(lip.level.value).toBe(0);
    });
    scope.stop();
  });

  test('stop() で level がリセットされる', () => {
    const scope = effectScope();
    scope.run(() => {
      const { vrm } = fakeVrm({ expressions: ['aa'] });
      const lip = useLipSync(() => vrm, () => null);
      lip.level.value = 0.5;
      lip.stop();
      expect(lip.level.value).toBe(0);
    });
    scope.stop();
  });
});
