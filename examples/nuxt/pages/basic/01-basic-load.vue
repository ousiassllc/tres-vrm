<script setup lang="ts">
import { ASSETS } from '@tres-vrm/playground-shared';
</script>

<template>
  <ClientOnly>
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
      <TresVrm :src="ASSETS.vrm.sampleA.url" />
    </TresCanvas>
  </ClientOnly>
</template>
