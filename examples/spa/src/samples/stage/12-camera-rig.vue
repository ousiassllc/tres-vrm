<script setup lang="ts">
import { ref } from 'vue';
import { AvatarStage } from '../../../../shared/components';
import { TresVrmCameraRig } from 'tres-vrm';
import type { CameraPreset } from 'tres-vrm';
import { ASSETS } from '@tres-vrm/playground-shared';

const preset = ref<CameraPreset>('fullBody');
</script>

<template>
  <AvatarStage :src="ASSETS.vrm.sampleA.url">
    <TresVrmCameraRig :preset="preset" />
  </AvatarStage>
  <div class="panel">
    <button
      v-for="p in ['fullBody', 'bustUp', 'face'] as CameraPreset[]"
      :key="p"
      :data-active="preset === p"
      @click="preset = p"
    >
      {{ p }}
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
