<script setup lang="ts">
import { defineComponent, ref } from 'vue';
import { TresCanvas } from '@tresjs/core';
import { useLoop } from '@tresjs/core';
import { TresVrm, TresVrmGround, useIdle, useVrmContext } from 'tres-vrm';
import { ASSETS } from '@tres-vrm/playground-shared';

const preset = ref<'breath' | 'sway' | 'natural'>('natural');

const VrmConsumer = defineComponent({
  setup() {
    const { vrm } = useVrmContext();
    const idle = useIdle(vrm, preset.value);
    const loop = useLoop() as unknown as { onBeforeRender: (cb: (ctx: { delta: number }) => void) => unknown };
    loop.onBeforeRender(({ delta }) => idle.tick(delta));
    return () => null;
  },
});
</script>

<template>
  <div class="panel">
    <button
      v-for="p in ['breath', 'sway', 'natural'] as const"
      :key="p"
      :data-active="preset === p"
      @click="preset = p"
    >
      {{ p }}
    </button>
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
      <VrmConsumer :key="preset" />
    </TresVrm>
  </TresCanvas>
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
