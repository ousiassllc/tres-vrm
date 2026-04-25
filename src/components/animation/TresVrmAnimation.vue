<script setup lang="ts">
import { inject, watch, toRef, type PropType } from 'vue';
import { VrmContextKey } from '../../context/keys';
import { useVrmAnimation } from '../../composables/animation/use-vrm-animation';
import type { VrmAnimationSource } from '../../types';
import { devWarn } from '../../utils/dev';

const props = defineProps({
  src: { type: [String, ArrayBuffer, Object] as PropType<VrmAnimationSource>, required: true },
  loop: { type: Boolean, default: true },
  fadeInMs: { type: Number, default: 200 },
  timeScale: { type: Number, default: 1 },
  paused: { type: Boolean, default: false },
});

const emit = defineEmits<{
  start: [{ name: string }];
  loop: [{ count: number }];
  finish: [{ name: string }];
}>();

const ctx = inject(VrmContextKey, null);
if (!ctx) devWarn('animation:no-context', '<TresVrmAnimation> must be used inside <TresVrm>.');

const player = ctx
  ? useVrmAnimation(ctx.vrm, toRef(props, 'src'), {
      loop: props.loop,
      autoplay: true,
      fadeInMs: props.fadeInMs,
      timeScale: () => props.timeScale,
    })
  : null;

watch(
  () => player?.current.value,
  (name, prev) => {
    if (name && name !== prev) emit('start', { name });
    if (!name && prev) emit('finish', { name: prev });
  },
);

watch(
  () => props.paused,
  (p) => {
    if (!player) return;
    if (p) player.pause();
    else void player.play({ fadeInMs: props.fadeInMs });
  },
);
</script>

<template><slot /></template>
