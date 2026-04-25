<script setup lang="ts">
import { TresCanvas } from '@tresjs/core';
import { TresVrm, TresVrmGround } from 'tres-vrm';
import { ASSETS } from '@tres-vrm/playground-shared';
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
    <TresVrm :src="ASSETS.vrm.sampleA.url" />
  </TresCanvas>
</template>
