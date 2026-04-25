<script setup lang="ts">
import { ref } from 'vue';
import { AvatarStage } from '../../../../shared/components';
import { TresVrmAnimation } from 'tres-vrm';
import { ASSETS } from '@tres-vrm/playground-shared';

const url = ref(ASSETS.vrma.wave.url);

function onPick(e: Event): void {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) url.value = URL.createObjectURL(file);
}
</script>

<template>
  <AvatarStage :src="ASSETS.vrm.sampleA.url">
    <TresVrmAnimation
      v-if="url"
      :src="url"
      :loop="true"
    />
  </AvatarStage>
  <label class="picker">
    Drop a .vrma file:
    <input
      type="file"
      accept=".vrma"
      @change="onPick"
    >
  </label>
</template>

<style scoped>
.picker {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(0, 0, 0, 0.7);
  color: #fff;
  padding: 8px 12px;
  border-radius: 6px;
}
</style>
