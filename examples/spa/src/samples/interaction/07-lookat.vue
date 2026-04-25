<script setup lang="ts">
import { ref } from 'vue';
import { AvatarStage } from '../../../../shared/components';
import { TresVrmLookAt } from 'tres-vrm';
import type { LookAtTarget } from 'tres-vrm';
import { ASSETS } from '@tres-vrm/playground-shared';

const targetType = ref<'pointer' | 'camera' | 'none'>('pointer');
const target = ref<LookAtTarget>('pointer');

function set(v: typeof targetType.value): void {
  targetType.value = v;
  target.value = v === 'none' ? null : v;
}
</script>

<template>
  <AvatarStage :src="ASSETS.vrm.sampleA.url">
    <TresVrmLookAt :target="target" />
  </AvatarStage>
  <div class="panel">
    <button
      v-for="t in ['pointer', 'camera', 'none'] as const"
      :key="t"
      :data-active="targetType === t"
      @click="set(t)"
    >
      {{ t }}
    </button>
  </div>
</template>

<style scoped>
.panel {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  gap: 6px;
}
.panel button {
  padding: 6px 12px;
  border-radius: 6px;
  border: 0;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  cursor: pointer;
}
.panel button[data-active='true'] { background: #4af; color: #111; }
</style>
