<script setup lang="ts">
import { computed, ref } from 'vue';
import { TresCanvas } from '@tresjs/core';
import { TresVrm, TresVrmGround } from 'tres-vrm';
import type { PropType, Ref } from 'vue';
import type { VrmInstance, VrmSource, ExpressionName } from 'tres-vrm';

interface ExposedTresVrm {
  vrm: Ref<VrmInstance | null>;
  expression: {
    set: (n: ExpressionName, v: number) => void;
    setMany: (m: Partial<Record<ExpressionName, number>>) => void;
    reset: () => void;
    values: Map<ExpressionName, Ref<number>>;
  };
}

defineProps({
  src: { type: [String, Object] as PropType<VrmSource | string>, required: true },
});

const tresVrmRef = ref<ExposedTresVrm | null>(null);

// Vue の defineExpose 経由で取得した ref は template ref アクセスで自動 unwrap される。
// そのため `.value` を再度付ける必要はない。
const vrm = computed<VrmInstance | null>(
  () => (tresVrmRef.value as unknown as { vrm: VrmInstance | null } | null)?.vrm ?? null,
);
const expression = computed(
  () => (tresVrmRef.value as unknown as { expression: ExposedTresVrm['expression'] } | null)?.expression ?? null,
);

defineExpose({ vrm, expression });
</script>

<template>
  <TresCanvas
    clear-color="#202024"
    shadows
  >
    <TresPerspectiveCamera
      :position="[0, 1.4, 2.4]"
      :fov="35"
    />
    <TresAmbientLight :intensity="0.6" />
    <TresDirectionalLight
      :position="[3, 5, 2]"
      :intensity="1.4"
      cast-shadow
    />
    <TresVrmGround :size="6" />
    <TresVrm
      ref="tresVrmRef"
      :src="src"
    >
      <slot />
    </TresVrm>
  </TresCanvas>
</template>
