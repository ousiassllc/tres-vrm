import { ref, watch, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { Color, type Material } from 'three';
import type { VrmInstance } from '../../types';

export interface UseMToonReturn {
  outline: Ref<boolean>;
  outlineColor: Ref<Color>;
  outlineWidth: Ref<number>;
  shadingShift: Ref<number>;
  rimColor: Ref<Color>;
}

type MToonMaterial = Material & {
  outlineWidthMode?: number;
  outlineColorFactor?: Color;
  outlineWidthFactor?: number;
  shadingShiftFactor?: number;
  parametricRimColorFactor?: Color;
  isMToonMaterial?: boolean;
};

function* iterMToon(vrm: VrmInstance | null): Generator<MToonMaterial> {
  if (!vrm) return;
  const seen = new Set<MToonMaterial>();
  vrm.scene.traverse((obj) => {
    const mesh = obj as { material?: Material | Material[] };
    if (!mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      const mt = m as MToonMaterial;
      if (mt?.isMToonMaterial && !seen.has(mt)) {
        seen.add(mt);
      }
    }
  });
  for (const mt of seen) yield mt;
}

export function useMToon(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
): UseMToonReturn {
  const outline = ref(true);
  const outlineColor = ref(new Color(0x000000));
  const outlineWidth = ref(0.003);
  const shadingShift = ref(0);
  const rimColor = ref(new Color(0xffffff));

  function apply(): void {
    const v = toValue(vrm);
    for (const mt of iterMToon(v)) {
      if (typeof mt.outlineWidthMode !== 'undefined') {
        mt.outlineWidthMode = outline.value ? 1 : 0;
      }
      if (mt.outlineWidthFactor !== undefined) mt.outlineWidthFactor = outlineWidth.value;
      if (mt.outlineColorFactor) mt.outlineColorFactor.copy(outlineColor.value);
      if (mt.shadingShiftFactor !== undefined) mt.shadingShiftFactor = shadingShift.value;
      if (mt.parametricRimColorFactor) mt.parametricRimColorFactor.copy(rimColor.value);
      mt.needsUpdate = true;
    }
  }

  watch([outline, outlineColor, outlineWidth, shadingShift, rimColor], apply, { deep: true });
  watch(() => toValue(vrm), apply, { immediate: true });

  return { outline, outlineColor, outlineWidth, shadingShift, rimColor };
}
