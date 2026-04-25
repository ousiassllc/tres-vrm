import { describe, expect, test } from 'bun:test';
import { effectScope } from 'vue';
import { Bone } from 'three';
import type { VRM } from '@pixiv/three-vrm';
import { useHumanoid } from '../src/composables/humanoid/use-humanoid';

function fakeVrm(bones: Record<string, Bone>): VRM {
  return {
    meta: {},
    humanoid: {
      getNormalizedBoneNode: (n: string) => bones[n] ?? null,
      resetNormalizedPose: () => {
        for (const b of Object.values(bones)) {
          b.position.set(0, 0, 0);
          b.quaternion.set(0, 0, 0, 1);
        }
      },
    },
  } as unknown as VRM;
}

describe('useHumanoid', () => {
  test('setPose は指定したボーンに transform を適用する', () => {
    const scope = effectScope();
    scope.run(() => {
      const head = new Bone();
      const vrm = fakeVrm({ head });
      const h = useHumanoid(() => vrm);
      h.setPose({ head: { position: [1, 2, 3], rotation: [0, 0, 0, 1] } });
      expect(head.position.x).toBe(1);
      expect(head.position.y).toBe(2);
      expect(head.position.z).toBe(3);
    });
    scope.stop();
  });

  test('getPose は登録ボーンの状態を返す', () => {
    const scope = effectScope();
    scope.run(() => {
      const head = new Bone();
      head.position.set(0, 1.6, 0);
      const vrm = fakeVrm({ head });
      const h = useHumanoid(() => vrm);
      const pose = h.getPose();
      expect(pose.head?.position).toEqual([0, 1.6, 0]);
    });
    scope.stop();
  });

  test('resetPose は元の姿勢を取り戻す', () => {
    const scope = effectScope();
    scope.run(() => {
      const head = new Bone();
      head.position.set(1, 2, 3);
      const vrm = fakeVrm({ head });
      const h = useHumanoid(() => vrm);
      h.resetPose();
      expect(head.position.toArray()).toEqual([0, 0, 0]);
    });
    scope.stop();
  });
});
