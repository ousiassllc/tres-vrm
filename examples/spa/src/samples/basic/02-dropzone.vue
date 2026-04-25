<script setup lang="ts">
import { ref } from 'vue';
import { TresCanvas } from '@tresjs/core';
import { TresVrm, TresVrmDropzone, TresVrmGround } from 'tres-vrm';
import { ASSETS } from '@tres-vrm/playground-shared';

const src = ref<string | File>(ASSETS.vrm.sampleA.url);

function onDrop(files: File[]): void {
  if (files[0]) src.value = files[0];
}
</script>

<template>
  <TresVrmDropzone
    accept=".vrm"
    @drop="onDrop"
  />
  <div class="canvas">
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
      />
      <TresVrmGround :size="6" />
      <TresVrm :src="src" />
    </TresCanvas>
  </div>
</template>

<style scoped>
.canvas { position: absolute; inset: 0; }
</style>
