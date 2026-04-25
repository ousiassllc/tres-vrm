<script setup lang="ts">
import { computed, ref } from 'vue';
import { AvatarStage } from '../../../../shared/components';
import { TresVrmInspector } from 'tres-vrm';
import { ASSETS } from '@tres-vrm/playground-shared';

const stageRef = ref<InstanceType<typeof AvatarStage> | null>(null);

// AvatarStage の defineExpose で `vrm` と `expression` は computed として公開されているが、
// template ref からアクセスする時点で Vue が unwrap して値を直接返す。
const vrm = computed(() => (stageRef.value as { vrm?: unknown } | null)?.vrm ?? null);
const expression = computed(
  () => (stageRef.value as { expression?: unknown } | null)?.expression ?? null,
);
</script>

<template>
  <AvatarStage
    ref="stageRef"
    :src="ASSETS.vrm.sampleA.url"
  />
  <TresVrmInspector
    :enabled="true"
    panel="floating"
    :vrm="vrm as never"
    :expression="expression as never"
  />
</template>
