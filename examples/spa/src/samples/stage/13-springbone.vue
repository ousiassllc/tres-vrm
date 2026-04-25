<script setup lang="ts">
import { defineComponent, ref, watchEffect } from 'vue';
import { TresCanvas } from '@tresjs/core';
import { TresVrm, TresVrmGround, useSpringBone, useVrmContext } from 'tres-vrm';
import { ASSETS } from '@tres-vrm/playground-shared';

const stiffness = ref(1);
const drag = ref(0.4);
const gravity = ref(0);

const VrmConsumer = defineComponent({
  setup() {
    const { vrm } = useVrmContext();
    const sb = useSpringBone(vrm);
    watchEffect(() => {
      sb.stiffness.value = stiffness.value;
      sb.drag.value = drag.value;
      sb.gravityPower.value = gravity.value;
    });
    return () => null;
  },
});
</script>

<template>
  <div class="panel">
    <label>stiffness <input
      v-model.number="stiffness"
      type="range"
      min="0"
      max="2"
      step="0.05"
    > {{ stiffness.toFixed(2) }}</label>
    <label>drag <input
      v-model.number="drag"
      type="range"
      min="0"
      max="1"
      step="0.05"
    > {{ drag.toFixed(2) }}</label>
    <label>gravity <input
      v-model.number="gravity"
      type="range"
      min="0"
      max="2"
      step="0.05"
    > {{ gravity.toFixed(2) }}</label>
  </div>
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
.panel {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(0, 0, 0, 0.7);
  color: #fff;
  padding: 8px 12px;
  border-radius: 6px;
  display: grid;
  gap: 6px;
}
.panel input { width: 130px; }
</style>
