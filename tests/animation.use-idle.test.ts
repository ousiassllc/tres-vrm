import { describe, expect, test } from 'bun:test';
import { effectScope } from 'vue';
import { Bone } from 'three';
import type { VRM } from '@pixiv/three-vrm';
import { useIdle } from '../src/composables/animation/use-idle';

function fakeVrm(bones: { hips?: Bone; chest?: Bone; spine?: Bone }): VRM {
  return {
    meta: {},
    humanoid: {
      getNormalizedBoneNode: (n: string) => (bones as Record<string, Bone | undefined>)[n] ?? null,
    },
  } as unknown as VRM;
}

describe('useIdle', () => {
  test('hips/chest が無い場合 tick は何もしない', () => {
    const scope = effectScope();
    scope.run(() => {
      const vrm = fakeVrm({});
      const idle = useIdle(() => vrm, 'natural');
      expect(() => idle.tick(0.016)).not.toThrow();
    });
    scope.stop();
  });

  test('breath プリセットは chest.position.y を変動させる', () => {
    const scope = effectScope();
    scope.run(() => {
      const chest = new Bone();
      chest.position.set(0, 0, 0);
      const vrm = fakeVrm({ chest });
      const idle = useIdle(() => vrm, 'breath');
      const before = chest.position.y;
      for (let i = 0; i < 60; i++) idle.tick(0.05);
      expect(chest.position.y).not.toBe(before);
    });
    scope.stop();
  });

  test('enabled=false なら tick は無効', () => {
    const scope = effectScope();
    scope.run(() => {
      const chest = new Bone();
      const vrm = fakeVrm({ chest });
      const idle = useIdle(() => vrm, 'breath');
      idle.enabled.value = false;
      const before = chest.position.y;
      idle.tick(0.5);
      expect(chest.position.y).toBe(before);
    });
    scope.stop();
  });
});
