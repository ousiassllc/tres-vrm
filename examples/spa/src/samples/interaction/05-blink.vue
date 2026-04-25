<script setup lang="ts">
import { ref } from 'vue';
import { AvatarStage } from '../../../../shared/components';
import { ASSETS } from '@tres-vrm/playground-shared';

const autoBlink = ref(true);
</script>

<template>
  <AvatarStage
    :src="ASSETS.vrm.sampleA.url"
    :auto-blink="autoBlink"
  />
  <label class="toggle">
    <input
      v-model="autoBlink"
      type="checkbox"
    >
    Auto blink ({{ autoBlink ? 'on' : 'off' }})
  </label>
</template>

<style scoped>
.toggle {
  position: absolute;
  right: 12px;
  top: 12px;
  background: rgba(0, 0, 0, 0.7);
  color: #fff;
  padding: 8px 12px;
  border-radius: 6px;
}
</style>
