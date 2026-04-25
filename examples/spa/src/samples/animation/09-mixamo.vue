<script setup lang="ts">
import { defineComponent, ref } from 'vue';
import { TresCanvas } from '@tresjs/core';
import { TresVrm, TresVrmGround, useMixamoAnimation, useVrmContext } from 'tres-vrm';
import { ASSETS } from '@tres-vrm/playground-shared';

const fbxUrl = ref<string | null>(null);

const VrmConsumer = defineComponent({
  setup() {
    const { vrm } = useVrmContext();
    useMixamoAnimation(vrm, () => fbxUrl.value, { autoplay: true, loop: true });
    return () => null;
  },
});

function onPick(e: Event): void {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) fbxUrl.value = URL.createObjectURL(file);
}
</script>

<template>
  <label class="picker">
    Drop a Mixamo .fbx file:
    <input
      type="file"
      accept=".fbx"
      @change="onPick"
    >
  </label>
  <TresCanvas
    clear-color="#202024"
    shadows
  >
    <TresPerspectiveCamera
      :position="[0, 1.4, 2.4]"
      :fov="35"
    />
    <TresAmbientLight :intensity="0.7" />
    <TresDirectionalLight
      :position="[3, 5, 2]"
      :intensity="1.4"
    />
    <TresVrmGround :size="6" />
    <TresVrm :src="ASSETS.vrm.sampleA.url">
      <VrmConsumer />
    </TresVrm>
  </TresCanvas>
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
