import { toValue, type MaybeRefOrGetter } from 'vue';
import { Quaternion } from 'three';
import type { BoneTransform, HumanoidBoneName, VrmInstance } from '../../types';

export interface UseHumanoidReturn {
  setPose: (pose: Partial<Record<HumanoidBoneName, BoneTransform>>) => void;
  getPose: () => Partial<Record<HumanoidBoneName, BoneTransform>>;
  resetPose: () => void;
}

function applyBoneTransform(node: import('three').Object3D, t: BoneTransform): void {
  if (t.position) node.position.set(t.position[0], t.position[1], t.position[2]);
  if (t.rotation) {
    const q = new Quaternion(t.rotation[0], t.rotation[1], t.rotation[2], t.rotation[3]);
    node.quaternion.copy(q);
  }
  if (t.scale) node.scale.set(t.scale[0], t.scale[1], t.scale[2]);
}

export function useHumanoid(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
): UseHumanoidReturn {
  function getNode(name: HumanoidBoneName): import('three').Object3D | null {
    const v = toValue(vrm);
    if (!v) return null;
    const humanoid = v.humanoid as unknown as {
      getNormalizedBoneNode?: (n: string) => import('three').Object3D | null;
      getBoneNode?: (n: string) => import('three').Object3D | null;
    };
    return (
      humanoid.getNormalizedBoneNode?.(name) ??
      humanoid.getBoneNode?.(name) ??
      null
    );
  }

  return {
    setPose(pose) {
      for (const [name, t] of Object.entries(pose) as [HumanoidBoneName, BoneTransform][]) {
        if (!t) continue;
        const node = getNode(name);
        if (node) applyBoneTransform(node, t);
      }
    },
    getPose() {
      const v = toValue(vrm);
      if (!v) return {};
      const result: Partial<Record<HumanoidBoneName, BoneTransform>> = {};
      const candidates: HumanoidBoneName[] = [
        'hips', 'spine', 'chest', 'upperChest', 'neck', 'head',
        'leftShoulder', 'rightShoulder',
        'leftUpperArm', 'rightUpperArm',
        'leftLowerArm', 'rightLowerArm',
        'leftHand', 'rightHand',
        'leftUpperLeg', 'rightUpperLeg',
        'leftLowerLeg', 'rightLowerLeg',
        'leftFoot', 'rightFoot',
        'leftToes', 'rightToes',
        'leftEye', 'rightEye', 'jaw',
      ];
      for (const name of candidates) {
        const node = getNode(name);
        if (!node) continue;
        result[name] = {
          position: [node.position.x, node.position.y, node.position.z],
          rotation: [node.quaternion.x, node.quaternion.y, node.quaternion.z, node.quaternion.w],
          scale: [node.scale.x, node.scale.y, node.scale.z],
        };
      }
      return result;
    },
    resetPose() {
      const v = toValue(vrm);
      if (!v) return;
      const humanoid = v.humanoid as unknown as { resetNormalizedPose?: () => void; resetPose?: () => void };
      humanoid.resetNormalizedPose?.();
      humanoid.resetPose?.();
    },
  };
}
