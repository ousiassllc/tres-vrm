import { ref, watch, toValue, onScopeDispose, type MaybeRefOrGetter, type Ref } from 'vue';
import type { Camera } from 'three';
import type { VrmInstance } from '../../types';

export interface UseFirstPersonReturn {
  active: Ref<boolean>;
  camera: Ref<Camera | null>;
  enter: () => void;
  exit: () => void;
  bindCamera: (camera: Camera | null) => void;
}

const FIRST_PERSON_LAYER = 9;
const THIRD_PERSON_LAYER = 10;

interface FirstPersonLike {
  setup?: (opts?: { firstPersonOnlyLayer?: number; thirdPersonOnlyLayer?: number }) => void;
}

function applyCameraLayers(camera: Camera | null, mode: 'first' | 'third'): void {
  if (!camera) return;
  // VRM 仕様では layer 0 = 両モード共通メッシュ。利用側が意図的に
  // 0 を切っている場合は触らないため、ここでは enable しない。
  if (mode === 'first') {
    camera.layers.enable(FIRST_PERSON_LAYER);
    camera.layers.disable(THIRD_PERSON_LAYER);
  } else {
    camera.layers.disable(FIRST_PERSON_LAYER);
    camera.layers.enable(THIRD_PERSON_LAYER);
  }
}

export function useFirstPerson(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
): UseFirstPersonReturn {
  const active = ref(false);
  const camera = ref<Camera | null>(null);
  let setupDone = false;

  function ensureSetup(): void {
    if (setupDone) return;
    const v = toValue(vrm);
    if (!v) return;
    const fp = v.firstPerson as unknown as FirstPersonLike | undefined;
    fp?.setup?.({
      firstPersonOnlyLayer: FIRST_PERSON_LAYER,
      thirdPersonOnlyLayer: THIRD_PERSON_LAYER,
    });
    setupDone = true;
  }

  function enter(): void {
    ensureSetup();
    active.value = true;
    applyCameraLayers(camera.value, 'first');
  }

  function exit(): void {
    active.value = false;
    applyCameraLayers(camera.value, 'third');
  }

  function bindCamera(cam: Camera | null): void {
    camera.value = cam;
    if (cam) applyCameraLayers(cam, active.value ? 'first' : 'third');
  }

  watch(
    () => toValue(vrm),
    () => {
      setupDone = false;
      if (active.value) ensureSetup();
    },
  );

  onScopeDispose(() => {
    if (active.value && camera.value) applyCameraLayers(camera.value, 'third');
    active.value = false;
  });

  return { active, camera, enter, exit, bindCamera };
}

export const FIRST_PERSON_LAYER_INDEX = FIRST_PERSON_LAYER;
export const THIRD_PERSON_LAYER_INDEX = THIRD_PERSON_LAYER;
