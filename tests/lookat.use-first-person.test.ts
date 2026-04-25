import { describe, expect, test } from 'bun:test';
import { effectScope } from 'vue';
import { Group } from 'three';
import type { VRM } from '@pixiv/three-vrm';
import { useFirstPerson } from '../src/composables/lookat/use-first-person';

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
  test('enter() で active=true, exit() で active=false', () => {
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
});
