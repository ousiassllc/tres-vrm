import { describe, expect, test } from 'bun:test';
import { effectScope } from 'vue';
import { Group } from 'three';
import type { VRM } from '@pixiv/three-vrm';
import { useAnimationMixer } from '../src/composables/animation/use-animation-mixer';

function fakeVrm(): VRM {
  return { meta: {}, scene: new Group() } as unknown as VRM;
}

describe('useAnimationMixer', () => {
  test('vrm が与えられると mixer が生成される', () => {
    const scope = effectScope();
    scope.run(() => {
      const vrm = fakeVrm();
      const m = useAnimationMixer(() => vrm);
      expect(m.mixer.value).not.toBeNull();
      expect(m.actions.size).toBe(0);
    });
    scope.stop();
  });

  test('update(dt) は mixer.update を呼んでも例外を投げない', () => {
    const scope = effectScope();
    scope.run(() => {
      const vrm = fakeVrm();
      const m = useAnimationMixer(() => vrm);
      expect(() => m.update(0.016)).not.toThrow();
    });
    scope.stop();
  });

  test('dispose() で actions と mixer がクリアされる', () => {
    const scope = effectScope();
    scope.run(() => {
      const vrm = fakeVrm();
      const m = useAnimationMixer(() => vrm);
      m.dispose();
      expect(m.mixer.value).toBeNull();
      expect(m.actions.size).toBe(0);
    });
    scope.stop();
  });
});
