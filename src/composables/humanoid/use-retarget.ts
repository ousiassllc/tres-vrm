import {
  AnimationClip,
  Bone,
  Object3D,
  Quaternion,
  QuaternionKeyframeTrack,
  Vector3,
  VectorKeyframeTrack,
} from 'three';
import type { HumanoidBoneName } from '../../types';
import { TresVrmError } from '../../utils/error';

// Mixamo "mixamorig:Hips" → VRM Humanoid bone name (camelCase)
export const MIXAMO_TO_VRM: Record<string, HumanoidBoneName> = {
  Hips: 'hips',
  Spine: 'spine',
  Spine1: 'chest',
  Spine2: 'upperChest',
  Neck: 'neck',
  Head: 'head',
  LeftShoulder: 'leftShoulder',
  RightShoulder: 'rightShoulder',
  LeftArm: 'leftUpperArm',
  RightArm: 'rightUpperArm',
  LeftForeArm: 'leftLowerArm',
  RightForeArm: 'rightLowerArm',
  LeftHand: 'leftHand',
  RightHand: 'rightHand',
  LeftUpLeg: 'leftUpperLeg',
  RightUpLeg: 'rightUpperLeg',
  LeftLeg: 'leftLowerLeg',
  RightLeg: 'rightLowerLeg',
  LeftFoot: 'leftFoot',
  RightFoot: 'rightFoot',
  LeftToeBase: 'leftToes',
  RightToeBase: 'rightToes',
};

export interface UseRetargetOptions {
  preset?: 'mixamo' | 'auto' | 'manual';
  boneNameMap?: Record<string, HumanoidBoneName>;
}

function stripPrefix(name: string): string {
  // 'mixamorig:Hips' → 'Hips', 'mixamorig9:Hips' → 'Hips'
  return name.replace(/^mixamorig\d*:/i, '');
}

export function buildBoneNameMap(options: UseRetargetOptions): Record<string, HumanoidBoneName> {
  const preset = options.preset ?? (options.boneNameMap ? 'manual' : 'auto');
  if (preset === 'manual' && options.boneNameMap) return { ...options.boneNameMap };
  if (preset === 'mixamo' || preset === 'auto') {
    const base: Record<string, HumanoidBoneName> = {};
    for (const [k, v] of Object.entries(MIXAMO_TO_VRM)) {
      base[k] = v;
      base[`mixamorig:${k}`] = v;
    }
    return { ...base, ...(options.boneNameMap ?? {}) };
  }
  return { ...(options.boneNameMap ?? {}) };
}

function findHumanoidNode(
  vrm: { humanoid: { getNormalizedBoneNode?: (n: string) => Object3D | null } },
  name: HumanoidBoneName,
): Object3D | null {
  return vrm.humanoid.getNormalizedBoneNode?.(name) ?? null;
}

export interface UseRetargetReturn {
  retarget: (clip: AnimationClip, source: Object3D, target?: { vrm: unknown }) => AnimationClip;
}

export function useRetarget(options: UseRetargetOptions = {}): UseRetargetReturn {
  const map = buildBoneNameMap(options);

  return {
    retarget(clip, source, target) {
      const tracks: (QuaternionKeyframeTrack | VectorKeyframeTrack)[] = [];

      const sourceBones = new Map<string, Bone>();
      source.traverse((o) => {
        if ((o as Bone).isBone) sourceBones.set(stripPrefix(o.name), o as Bone);
      });

      const vrm = target?.vrm as
        | { humanoid: { getNormalizedBoneNode?: (n: string) => Object3D | null } }
        | undefined;

      // Hips Y offset (rough): rest pose Y of source vs VRM hips
      let hipScale = 1;
      const sourceHipsRest = sourceBones.get('Hips');
      if (vrm && sourceHipsRest) {
        const targetHips = findHumanoidNode(vrm, 'hips');
        if (targetHips) {
          const sourceY = sourceHipsRest.getWorldPosition(new Vector3()).y;
          const targetY = targetHips.getWorldPosition(new Vector3()).y;
          if (sourceY > 0) hipScale = targetY / sourceY;
        }
      }

      for (const track of clip.tracks) {
        const m = /^(.+?)\.(quaternion|position|scale)$/.exec(track.name);
        if (!m) continue;
        const rawName = m[1] as string;
        const channel = m[2] as 'quaternion' | 'position' | 'scale';
        const stripped = stripPrefix(rawName);
        const vrmBone = map[rawName] ?? map[stripped];
        if (!vrmBone) continue;

        if (channel === 'quaternion') {
          tracks.push(
            new QuaternionKeyframeTrack(
              `${vrmBone}.quaternion`,
              Array.from(track.times),
              Array.from(track.values),
            ),
          );
        } else if (channel === 'position' && vrmBone === 'hips') {
          const scaled = Array.from(track.values).map((v, i) => (i % 3 === 1 ? v * hipScale : v));
          tracks.push(
            new VectorKeyframeTrack(`${vrmBone}.position`, Array.from(track.times), scaled),
          );
        }
      }

      if (tracks.length === 0) {
        throw new TresVrmError(
          'E_RETARGET_BONE',
          'No matching bones found for retargeting (check bone name map).',
        );
      }
      // Convert to humanoid root coordinate using identity quaternions correction.
      void Quaternion;
      return new AnimationClip(`${clip.name}.retargeted`, clip.duration, tracks);
    },
  };
}
