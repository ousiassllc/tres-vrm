import { ref, watch, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import type { VrmInstance } from '../../types';

export interface UseNodeConstraintReturn {
  aimEnabled: Ref<boolean>;
  rollEnabled: Ref<boolean>;
  rotationEnabled: Ref<boolean>;
  tick: (dt: number) => void;
}

interface ConstraintLike {
  enabled?: boolean;
  type?: 'aim' | 'roll' | 'rotation' | string;
}

interface ManagerLike {
  constraints?: Iterable<ConstraintLike>;
  update: (dt: number) => void;
}

export function useNodeConstraint(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
): UseNodeConstraintReturn {
  const aimEnabled = ref(true);
  const rollEnabled = ref(true);
  const rotationEnabled = ref(true);

  function manager(): ManagerLike | null {
    const v = toValue(vrm) as unknown as { nodeConstraintManager?: ManagerLike } | null;
    return v?.nodeConstraintManager ?? null;
  }

  function apply(): void {
    const m = manager();
    if (!m?.constraints) return;
    for (const c of m.constraints) {
      if (c.type === 'aim') c.enabled = aimEnabled.value;
      else if (c.type === 'roll') c.enabled = rollEnabled.value;
      else if (c.type === 'rotation') c.enabled = rotationEnabled.value;
    }
  }

  watch([aimEnabled, rollEnabled, rotationEnabled], apply);
  watch(() => toValue(vrm), apply, { immediate: true });

  function tick(dt: number): void {
    manager()?.update(dt);
  }

  return { aimEnabled, rollEnabled, rotationEnabled, tick };
}

export const CONSTRAINT_TICK_KEY = Symbol.for('tres-vrm:constraint:tick');
