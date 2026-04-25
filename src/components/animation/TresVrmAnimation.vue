<script setup lang="ts">
import { inject, onScopeDispose, watch, type PropType } from 'vue';
import { AnimationStateKey } from '../../context/keys';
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

const state = inject(AnimationStateKey, null);
if (!state) devWarn('animation:no-context', '<TresVrmAnimation> must be used inside <TresVrm>.');

const offLoop = state?.onLoop(({ name, count }) => {
  if (props.loop !== false && name) emit('loop', { count });
});
const offFinish = state?.onFinish(({ name }) => {
  if (name) emit('finish', { name });
});

watch(
  () => state?.current.value,
  (name, prev) => {
    if (name && name !== prev) emit('start', { name });
  },
);

watch(
  () => props.src,
  (src) => {
    if (!state || !src) return;
    void state.crossfade(src, props.fadeInMs);
  },
  { immediate: true },
);

watch(
  () => props.paused,
  (p) => {
    if (!state) return;
    if (p) state.pause();
    else void state.play(undefined, { fadeInMs: props.fadeInMs });
  },
);

watch(
  () => props.timeScale,
  (scale) => {
    state?.setTimeScale(scale);
  },
  { immediate: true },
);

onScopeDispose(() => {
  offLoop?.();
  offFinish?.();
});
</script>

<template><slot /></template>
