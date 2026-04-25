import { ref, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import type { VrmInstance } from '../../types';

export interface UseFirstPersonReturn {
  active: Ref<boolean>;
  enter: () => void;
  exit: () => void;
}

export function useFirstPerson(vrm: MaybeRefOrGetter<VrmInstance | null>): UseFirstPersonReturn {
  const active = ref(false);

  function applyLayer(targetActive: boolean): void {
    const v = toValue(vrm);
    if (!v) return;
    const fp = v.firstPerson as unknown as {
      setup?: (opts?: { firstPersonOnlyLayer?: number; thirdPersonOnlyLayer?: number }) => void;
    } | undefined;
    fp?.setup?.();
    if (v.scene) {
      v.scene.traverse((obj) => {
        const o = obj as import('three').Object3D & { layers: { enable: (n: number) => void; disableAll: () => void } };
        if (!o.layers) return;
        if (targetActive) {
          // Hide head meshes for the active camera; default layer 0 only.
          // Actual head mesh swap is done by `firstPerson.setup()`.
        }
      });
    }
    active.value = targetActive;
  }

  return {
    active,
    enter: () => applyLayer(true),
    exit: () => applyLayer(false),
  };
}
