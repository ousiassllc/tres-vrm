<script setup lang="ts">
import { defineComponent, ref } from 'vue';
import { TresCanvas } from '@tresjs/core';
import { TresVrm, TresVrmGround, useLipSync, useVrmContext } from 'tres-vrm';
import { ASSETS } from '@tres-vrm/playground-shared';

const audioRef = ref<HTMLAudioElement | null>(null);
const playing = ref(false);

const VrmConsumer = defineComponent({
  setup() {
    const { vrm } = useVrmContext();
    useLipSync(vrm, () => audioRef.value, { analyzer: 'volume' });
    return () => null;
  },
});
</script>

<template>
  <div class="audio-row">
    <audio
      ref="audioRef"
      controls
      crossorigin
      src="https://upload.wikimedia.org/wikipedia/commons/c/c8/Example.ogg"
      @play="playing = true"
      @pause="playing = false"
    />
    <span>{{ playing ? '🔊' : '⏸' }} lip sync (volume mode)</span>
  </div>
  <TresCanvas
    clear-color="#202024"
    shadows
  >
    <TresPerspectiveCamera
      :position="[0, 1.4, 1.6]"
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
.audio-row {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(0, 0, 0, 0.7);
  color: #fff;
  padding: 8px 12px;
  border-radius: 6px;
  display: flex;
  gap: 8px;
  align-items: center;
}
</style>
