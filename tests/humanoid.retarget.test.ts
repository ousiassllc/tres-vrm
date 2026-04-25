import { describe, expect, test } from 'bun:test';
import {
  AnimationClip,
  Bone,
  Group,
  QuaternionKeyframeTrack,
  VectorKeyframeTrack,
} from 'three';
import { buildBoneNameMap, useRetarget } from '../src/composables/humanoid/use-retarget';

describe('buildBoneNameMap', () => {
  test('returns mixamo defaults', () => {
    const map = buildBoneNameMap({ preset: 'mixamo' });
    expect(map.Hips).toBe('hips');
    expect(map['mixamorig:Hips']).toBe('hips');
    expect(map.LeftArm).toBe('leftUpperArm');
  });

  test('honors manual overrides', () => {
    const map = buildBoneNameMap({
      preset: 'mixamo',
      boneNameMap: { CustomHip: 'hips' as const },
    });
    expect(map.CustomHip).toBe('hips');
    expect(map.Hips).toBe('hips');
  });
});

describe('useRetarget.retarget', () => {
  function buildSourceClip(): { clip: AnimationClip; root: Group } {
    const root = new Group();
    root.name = 'Root';
    const hips = new Bone();
    hips.name = 'mixamorig:Hips';
    hips.position.y = 1;
    root.add(hips);
    const arm = new Bone();
    arm.name = 'mixamorig:LeftArm';
    hips.add(arm);

    const tracks = [
      new QuaternionKeyframeTrack(
        'mixamorig:LeftArm.quaternion',
        [0, 1],
        [0, 0, 0, 1, 0, 0, 0, 1],
      ),
      new VectorKeyframeTrack(
        'mixamorig:Hips.position',
        [0, 1],
        [0, 1, 0, 0, 1.2, 0],
      ),
    ];
    const clip = new AnimationClip('source', 1, tracks);
    return { clip, root };
  }

  test('retargets mixamo tracks to vrm bone names', () => {
    const { clip, root } = buildSourceClip();
    const { retarget } = useRetarget({ preset: 'mixamo' });
    const out = retarget(clip, root);
    const names = out.tracks.map((t) => t.name);
    expect(names).toContain('leftUpperArm.quaternion');
    expect(names).toContain('hips.position');
  });

  test('throws when no bones match', () => {
    const root = new Group();
    const tracks = [new QuaternionKeyframeTrack('Mystery.quaternion', [0], [0, 0, 0, 1])];
    const clip = new AnimationClip('mystery', 0.1, tracks);
    const { retarget } = useRetarget({ preset: 'manual', boneNameMap: {} });
    expect(() => retarget(clip, root)).toThrow();
  });
});
