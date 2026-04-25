import { ref, watch, onScopeDispose, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { Quaternion, Vector3 } from 'three';
import type { VrmInstance } from '../../types';
import { prefersReducedMotion } from '../../utils/reduced-motion';

export type IdlePreset = 'breath' | 'sway' | 'natural';

export interface UseIdleReturn {
  enabled: Ref<boolean>;
  tick: (dt: number) => void;
}

export function useIdle(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
  preset: IdlePreset = 'natural',
): UseIdleReturn {
  const enabled = ref(!prefersReducedMotion());
  let elapsed = 0;

  const tmpQuat = new Quaternion();
  const tmpAxisX = new Vector3(1, 0, 0);
  const tmpAxisZ = new Vector3(0, 0, 1);

  function tick(dt: number): void {
    if (!enabled.value) return;
    const v = toValue(vrm);
    if (!v) return;
    elapsed += dt;
    const humanoid = v.humanoid as unknown as {
      getNormalizedBoneNode?: (n: string) => import('three').Object3D | null;
    };
    const chest = humanoid.getNormalizedBoneNode?.('chest') ?? humanoid.getNormalizedBoneNode?.('spine') ?? null;
    const hips = humanoid.getNormalizedBoneNode?.('hips');
    if (!chest && !hips) return;

    const breath = Math.sin(elapsed * 1.6) * 0.01;
    const sway = Math.sin(elapsed * 0.8) * 0.015;

    if (preset === 'breath' || preset === 'natural') {
      if (chest) {
        chest.position.y += breath - (chest.userData._idleY ?? 0);
        chest.userData._idleY = breath;
      }
    }
    if (preset === 'sway' || preset === 'natural') {
      if (hips) {
        const baseQ = (hips.userData._idleBase as Quaternion | undefined) ?? hips.quaternion.clone();
        if (!hips.userData._idleBase) hips.userData._idleBase = baseQ;
        tmpQuat.setFromAxisAngle(tmpAxisZ, sway).multiply(
          new Quaternion().setFromAxisAngle(tmpAxisX, breath * 0.5),
        );
        hips.quaternion.copy(baseQ).multiply(tmpQuat);
      }
    }
  }

  watch(
    () => toValue(vrm),
    () => {
      elapsed = 0;
    },
  );

  onScopeDispose(() => {
    enabled.value = false;
  });

  return { enabled, tick };
}

export const IDLE_TICK_KEY = Symbol.for('tres-vrm:idle:tick');
