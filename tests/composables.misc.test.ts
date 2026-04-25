import { describe, expect, test } from 'bun:test';
import { effectScope, nextTick } from 'vue';
import { Bone, Color, Group, Vector3 } from 'three';
import type { VRM } from '@pixiv/three-vrm';
import { useSpringBone } from '../src/composables/springbone/use-springbone';
import { useNodeConstraint } from '../src/composables/constraint/use-node-constraint';
import { useMToon } from '../src/composables/mtoon/use-mtoon';
import { useCameraRig } from '../src/composables/camera/use-camera-rig';
import { useVrmDevtools } from '../src/composables/devtools/use-vrm-devtools';

function vrmWithSpringbone() {
  const joint = { settings: { stiffness: 0, dragForce: 0, gravityPower: 0, gravityDir: new Vector3() } };
  let updates = 0;
  const vrm = {
    meta: {},
    springBoneManager: {
      joints: [joint],
      colliderGroups: [],
      update: () => {
        updates++;
      },
    },
  } as unknown as VRM;
  return { vrm, joint, get updates() { return updates; } };
}

describe('useSpringBone', () => {
  test('Ref の値変更が joint.settings に反映される', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const { vrm, joint } = vrmWithSpringbone();
      const sb = useSpringBone(() => vrm);
      sb.stiffness.value = 1.5;
      sb.gravityPower.value = 0.8;
      await nextTick();
      expect(joint.settings.stiffness).toBe(1.5);
      expect(joint.settings.gravityPower).toBe(0.8);
    });
    scope.stop();
  });

  test('tick は manager.update を呼ぶ', () => {
    const scope = effectScope();
    scope.run(() => {
      const ctx = vrmWithSpringbone();
      const sb = useSpringBone(() => ctx.vrm);
      sb.tick(0.016);
      expect(ctx.updates).toBe(1);
    });
    scope.stop();
  });

  test('enabled=false なら tick で update が呼ばれない', () => {
    const scope = effectScope();
    scope.run(() => {
      const ctx = vrmWithSpringbone();
      const sb = useSpringBone(() => ctx.vrm);
      sb.enabled.value = false;
      sb.tick(0.016);
      expect(ctx.updates).toBe(0);
    });
    scope.stop();
  });
});

describe('useNodeConstraint', () => {
  test('Ref の値変更が constraints[].enabled に反映される', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const constraints = [
        { type: 'aim', enabled: true },
        { type: 'roll', enabled: true },
        { type: 'rotation', enabled: true },
      ];
      const vrm = {
        meta: {},
        nodeConstraintManager: { constraints, update: () => {} },
      } as unknown as VRM;
      const c = useNodeConstraint(() => vrm);
      c.aimEnabled.value = false;
      c.rollEnabled.value = false;
      await nextTick();
      expect(constraints[0]!.enabled).toBe(false);
      expect(constraints[1]!.enabled).toBe(false);
      expect(constraints[2]!.enabled).toBe(true);
    });
    scope.stop();
  });
});

describe('useMToon', () => {
  test('outline width をマテリアルに反映する', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const mat = {
        isMToonMaterial: true,
        outlineWidthMode: 1,
        outlineWidthFactor: 0,
        outlineColorFactor: new Color(),
        shadingShiftFactor: 0,
        parametricRimColorFactor: new Color(),
        needsUpdate: false,
      };
      const scene = new Group();
      const mesh = new Group();
      (mesh as unknown as { material: unknown }).material = mat;
      scene.add(mesh);
      const vrm = { meta: {}, scene } as unknown as VRM;
      const mtoon = useMToon(() => vrm);
      mtoon.outlineWidth.value = 0.01;
      await nextTick();
      expect(mat.outlineWidthFactor).toBe(0.01);
      expect(mat.needsUpdate).toBe(true);
    });
    scope.stop();
  });
});

describe('useCameraRig', () => {
  test('preset を変更すると Ref が更新される', () => {
    const scope = effectScope();
    scope.run(() => {
      const head = new Bone();
      head.position.set(0, 1.6, 0);
      const hips = new Bone();
      hips.position.set(0, 0.9, 0);
      const vrm = {
        meta: {},
        humanoid: {
          getNormalizedBoneNode: (n: string) => (n === 'head' ? head : n === 'hips' ? hips : null),
        },
      } as unknown as VRM;
      const rig = useCameraRig(() => vrm, 'fullBody');
      expect(rig.preset.value).toBe('fullBody');
      rig.setPreset('face');
      expect(rig.preset.value).toBe('face');
    });
    scope.stop();
  });
});

describe('useVrmDevtools', () => {
  test('snapshot に bones tree が含まれる (hips ルート)', () => {
    const scope = effectScope();
    scope.run(() => {
      const head = new Bone();
      head.name = 'head';
      head.position.set(0, 1.6, 0);
      const hips = new Bone();
      hips.name = 'hips';
      hips.add(head);
      const vrm = {
        meta: { metaVersion: '1.0', name: 'A' },
        expressionManager: { expressions: [] },
        humanoid: {
          getNormalizedBoneNode: (n: string) => (n === 'hips' ? hips : null),
        },
      } as unknown as VRM;
      const dev = useVrmDevtools(() => vrm);
      const root = dev.snapshot.value.bones.root;
      expect(root).not.toBeNull();
      expect(root?.name).toBe('hips');
      expect(root?.children.map((c) => c.name)).toContain('head');
    });
    scope.stop();
  });

  test('snapshot にメタと expression weights が含まれる', () => {
    const scope = effectScope();
    scope.run(() => {
      const vrm = {
        meta: { metaVersion: '1.0', name: 'A', authors: ['x'], version: '1' },
        expressionManager: {
          expressions: [
            { expressionName: 'happy', weight: 0.3 },
            { expressionName: 'aa', weight: 0.7 },
          ],
        },
        humanoid: { getNormalizedBoneNode: () => null },
      } as unknown as VRM;
      const dev = useVrmDevtools(() => vrm);
      const s = dev.snapshot.value;
      expect(s.meta.title).toBe('A');
      expect(s.expressions.happy).toBe(0.3);
      expect(s.expressions.aa).toBe(0.7);
    });
    scope.stop();
  });
});
