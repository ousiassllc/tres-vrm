import { ref, watch, onScopeDispose, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { Vector3 } from 'three';
import type { VrmInstance } from '../../types';

export interface UseSpringBoneReturn {
  enabled: Ref<boolean>;
  stiffness: Ref<number>;
  drag: Ref<number>;
  gravityDir: Ref<Vector3>;
  gravityPower: Ref<number>;
  collidersEnabled: Ref<boolean>;
  tick: (dt: number) => void;
}

interface JointLike {
  settings: {
    stiffness?: number;
    dragForce?: number;
    gravityDir?: Vector3;
    gravityPower?: number;
  };
}

interface ManagerLike {
  joints?: Iterable<JointLike>;
  colliderGroups?: Array<{ enabled?: boolean }>;
  update: (dt: number) => void;
  reset?: () => void;
}

export function useSpringBone(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
): UseSpringBoneReturn {
  const enabled = ref(true);
  const stiffness = ref(1);
  const drag = ref(0.4);
  const gravityDir = ref(new Vector3(0, -1, 0));
  const gravityPower = ref(0);
  const collidersEnabled = ref(true);

  function manager(): ManagerLike | null {
    const v = toValue(vrm);
    return (v as unknown as { springBoneManager?: ManagerLike } | null)?.springBoneManager ?? null;
  }

  function applyAll(): void {
    const m = manager();
    if (!m?.joints) return;
    for (const joint of m.joints) {
      const s = joint.settings;
      s.stiffness = stiffness.value;
      s.dragForce = drag.value;
      s.gravityPower = gravityPower.value;
      s.gravityDir = gravityDir.value.clone();
    }
  }

  function tick(dt: number): void {
    if (!enabled.value) return;
    manager()?.update(dt);
  }

  watch([stiffness, drag, gravityPower, gravityDir], () => applyAll(), { deep: true });
  watch(
    () => toValue(vrm),
    () => applyAll(),
    { immediate: true },
  );

  onScopeDispose(() => {
    enabled.value = false;
  });

  return { enabled, stiffness, drag, gravityDir, gravityPower, collidersEnabled, tick };
}

export const SPRINGBONE_TICK_KEY = Symbol.for('tres-vrm:springbone:tick');
