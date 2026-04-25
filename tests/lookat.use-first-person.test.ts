import { describe, expect, test } from 'bun:test';
import { effectScope } from 'vue';
import { Group, PerspectiveCamera } from 'three';
import type { VRM } from '@pixiv/three-vrm';
import {
  useFirstPerson,
  FIRST_PERSON_LAYER_INDEX,
  THIRD_PERSON_LAYER_INDEX,
} from '../src/composables/lookat/use-first-person';

function fakeVrm(): { vrm: VRM; setupCalls: number } {
  let setupCalls = 0;
  const vrm = {
    meta: {},
    scene: new Group(),
    firstPerson: {
      setup: () => {
        setupCalls++;
      },
    },
  } as unknown as VRM;
  return { vrm, get setupCalls() { return setupCalls; } };
}

describe('useFirstPerson', () => {
  test('enter で active=true, exit で active=false', () => {
    const scope = effectScope();
    scope.run(() => {
      const { vrm } = fakeVrm();
      const fp = useFirstPerson(() => vrm);
      expect(fp.active.value).toBe(false);
      fp.enter();
      expect(fp.active.value).toBe(true);
      fp.exit();
      expect(fp.active.value).toBe(false);
    });
    scope.stop();
  });

  test('enter で firstPerson.setup が一度だけ呼ばれる', () => {
    const scope = effectScope();
    scope.run(() => {
      const ctx = fakeVrm();
      const fp = useFirstPerson(() => ctx.vrm);
      fp.enter();
      fp.enter();
      expect(ctx.setupCalls).toBe(1);
    });
    scope.stop();
  });

  test('bindCamera 後、enter で FP layer enable / TP layer disable', () => {
    const scope = effectScope();
    scope.run(() => {
      const { vrm } = fakeVrm();
      const fp = useFirstPerson(() => vrm);
      const camera = new PerspectiveCamera();
      camera.layers.enable(THIRD_PERSON_LAYER_INDEX);
      fp.bindCamera(camera);
      fp.enter();
      expect(camera.layers.isEnabled(FIRST_PERSON_LAYER_INDEX)).toBe(true);
      expect(camera.layers.isEnabled(THIRD_PERSON_LAYER_INDEX)).toBe(false);
    });
    scope.stop();
  });

  test('exit で TP layer enable / FP layer disable', () => {
    const scope = effectScope();
    scope.run(() => {
      const { vrm } = fakeVrm();
      const fp = useFirstPerson(() => vrm);
      const camera = new PerspectiveCamera();
      fp.bindCamera(camera);
      fp.enter();
      fp.exit();
      expect(camera.layers.isEnabled(FIRST_PERSON_LAYER_INDEX)).toBe(false);
      expect(camera.layers.isEnabled(THIRD_PERSON_LAYER_INDEX)).toBe(true);
    });
    scope.stop();
  });

  test('vrm が shallowRef で切替わると同じ useFirstPerson が新 vrm の setup を呼び直す', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const { shallowRef, nextTick } = await import('vue');
      const ctxA = fakeVrm();
      const ctxB = fakeVrm();
      const vrmRef = shallowRef<VRM | null>(ctxA.vrm);
      const fp = useFirstPerson(vrmRef);
      fp.enter();
      expect(ctxA.setupCalls).toBe(1);
      vrmRef.value = ctxB.vrm;
      await nextTick();
      fp.enter();
      expect(ctxB.setupCalls).toBe(1);
    });
    scope.stop();
  });
});
