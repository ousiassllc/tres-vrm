import { describe, expect, test } from 'bun:test';
import { effectScope } from 'vue';
import { Bone } from 'three';
import type { VRM } from '@pixiv/three-vrm';
import { useIdle } from '../src/composables/animation/use-idle';

function fakeVrm(bones: { hips?: Bone; chest?: Bone }): VRM {
  return {
    meta: {},
    humanoid: {
      getNormalizedBoneNode: (n: string) => (bones as Record<string, Bone | undefined>)[n] ?? null,
    },
  } as unknown as VRM;
}

describe('useIdle extra', () => {
  test('breath: 経時で chest.position.y が振動する (sin の正負両方を取る)', () => {
    const scope = effectScope();
    scope.run(() => {
      const chest = new Bone();
      chest.position.set(0, 0, 0);
      const vrm = fakeVrm({ chest });
      const idle = useIdle(() => vrm, 'breath');
      const samples: number[] = [];
      // 4 秒分を 30fps でサンプリング
      const dt = 1 / 30;
      for (let i = 0; i < 120; i++) {
        idle.tick(dt);
        samples.push(chest.position.y);
      }
      const max = Math.max(...samples);
      const min = Math.min(...samples);
      expect(max).toBeGreaterThan(0);
      expect(min).toBeLessThan(0);
    });
    scope.stop();
  });

  test('sway: hips の quaternion が rest pose と異なる時刻が現れる', () => {
    const scope = effectScope();
    scope.run(() => {
      const hips = new Bone();
      hips.quaternion.identity();
      const vrm = fakeVrm({ hips });
      const idle = useIdle(() => vrm, 'sway');
      let differed = false;
      for (let i = 0; i < 120; i++) {
        idle.tick(1 / 30);
        // sway の振幅は ~0.015 rad なので x/z 成分が ~0.0075 まで動く
        if (Math.abs(hips.quaternion.x) > 1e-4 || Math.abs(hips.quaternion.z) > 1e-4) {
          differed = true;
        }
      }
      expect(differed).toBe(true);
    });
    scope.stop();
  });

  test('natural: chest と hips の両方が変動する', () => {
    const scope = effectScope();
    scope.run(() => {
      const chest = new Bone();
      const hips = new Bone();
      const vrm = fakeVrm({ chest, hips });
      const idle = useIdle(() => vrm, 'natural');
      const baseChestY = chest.position.y;
      let chestMoved = false;
      let hipsMoved = false;
      for (let i = 0; i < 120; i++) {
        idle.tick(1 / 30);
        if (chest.position.y !== baseChestY) chestMoved = true;
        if (Math.abs(hips.quaternion.x) > 1e-4 || Math.abs(hips.quaternion.z) > 1e-4) hipsMoved = true;
      }
      expect(chestMoved).toBe(true);
      expect(hipsMoved).toBe(true);
    });
    scope.stop();
  });
});
