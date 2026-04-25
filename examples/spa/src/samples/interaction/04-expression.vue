<script setup lang="ts">
import { ref } from 'vue';
import { AvatarStage } from '../../../../shared/components';
import { ASSETS } from '@tres-vrm/playground-shared';
import type { ExpressionName } from 'tres-vrm';

const expression = ref<Partial<Record<ExpressionName, number>>>({
  happy: 0,
  angry: 0,
  sad: 0,
});
</script>

<template>
  <AvatarStage :src="ASSETS.vrm.sampleA.url" />
  <div class="panel">
    <label
      v-for="key of Object.keys(expression) as ExpressionName[]"
      :key="key"
    >
      {{ key }}
      <input
        type="range"
        min="0"
        max="1"
        step="0.01"
        :value="expression[key] ?? 0"
        @input="expression[key] = Number(($event.target as HTMLInputElement).value)"
      >
      {{ (expression[key] ?? 0).toFixed(2) }}
    </label>
  </div>
</template>

<style scoped>
.panel {
  position: absolute;
  right: 12px;
  top: 12px;
  background: rgba(0, 0, 0, 0.7);
  padding: 12px;
  border-radius: 6px;
  color: #fff;
  display: grid;
  gap: 8px;
}
.panel input { width: 140px; }
</style>
