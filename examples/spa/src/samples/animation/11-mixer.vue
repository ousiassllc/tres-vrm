<script setup lang="ts">
import { ref } from 'vue';
import { AvatarStage } from '../../../../shared/components';
import { TresVrmAnimation } from 'tres-vrm';
import { ASSETS } from '@tres-vrm/playground-shared';

const mode = ref<'vrma' | 'idle'>('idle');
const vrmaUrl = ref(ASSETS.vrma.wave.url);

function onPickVrma(e: Event): void {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) vrmaUrl.value = URL.createObjectURL(file);
}
</script>

<template>
  <AvatarStage :src="ASSETS.vrm.sampleA.url">
    <TresVrmAnimation
      v-if="mode === 'vrma' && vrmaUrl"
      :src="vrmaUrl"
      :fade-in-ms="300"
    />
  </AvatarStage>
  <div class="panel">
    <button
      :data-active="mode === 'idle'"
      @click="mode = 'idle'"
    >
      Idle
    </button>
    <button
      :data-active="mode === 'vrma'"
      @click="mode = 'vrma'"
    >
      VRMA
    </button>
    <input
      type="file"
      accept=".vrma"
      @change="onPickVrma"
    >
  </div>
</template>

<style scoped>
.panel {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(0, 0, 0, 0.7);
  color: #fff;
  padding: 8px 12px;
  border-radius: 6px;
  display: flex;
  gap: 6px;
}
.panel button {
  padding: 4px 10px;
  border-radius: 4px;
  border: 0;
  background: #333;
  color: #fff;
  cursor: pointer;
}
.panel button[data-active='true'] { background: #4af; color: #111; }
</style>
