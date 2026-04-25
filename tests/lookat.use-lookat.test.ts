import { describe, expect, test } from 'bun:test';
import { effectScope } from 'vue';
import { Object3D, Vector3 } from 'three';
import type { VRM } from '@pixiv/three-vrm';
import { useLookAt, LOOKAT_TICK_KEY } from '../src/composables/lookat/use-lookat';
import type { LookAtTarget } from '../src/types';

function fakeVrm(): VRM {
  return {
    meta: {},
    lookAt: {
      target: null as Object3D | null,
      update: () => {},
    },
  } as unknown as VRM;
}

describe('useLookAt', () => {
  test('初期値: enabled true, rangeYaw=90, rangePitch=45', () => {
    const scope = effectScope();
    scope.run(() => {
      const vrm = fakeVrm();
      const out = useLookAt(() => vrm, () => null);
      expect(out.enabled.value).toBe(true);
      expect(out.rangeYawDeg.value).toBe(90);
      expect(out.rangePitchDeg.value).toBe(45);
    });
    scope.stop();
  });

  test('target に Object3D を渡すと vrm.lookAt.target に転写される', () => {
    const scope = effectScope();
    scope.run(() => {
      const vrm = fakeVrm();
      const obj = new Object3D();
      useLookAt(() => vrm, () => obj as LookAtTarget);
      const tick = (vrm as unknown as Record<symbol, ((dt: number) => void) | undefined>)[LOOKAT_TICK_KEY]!;
      expect(typeof tick).toBe('function');
      tick(0.016);
      const lookAt = (vrm as unknown as { lookAt: { target: Object3D | null } }).lookAt;
      expect(lookAt.target).toBe(obj);
    });
    scope.stop();
  });

  test('target に Vector3 を渡すと座標が反映される', () => {
    const scope = effectScope();
    scope.run(() => {
      const vrm = fakeVrm();
      const v = new Vector3(1, 2, 3);
      useLookAt(() => vrm, () => v);
      const tick = (vrm as unknown as Record<symbol, ((dt: number) => void) | undefined>)[LOOKAT_TICK_KEY]!;
      tick(0.016);
      const lookAt = (vrm as unknown as { lookAt: { target: Object3D | null } }).lookAt;
      expect(lookAt.target).not.toBeNull();
      expect(lookAt.target?.position.toArray()).toEqual([1, 2, 3]);
    });
    scope.stop();
  });
});
