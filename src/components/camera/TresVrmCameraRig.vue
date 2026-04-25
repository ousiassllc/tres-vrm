<script setup lang="ts">
import { inject, toRef, watchEffect, onScopeDispose, type PropType } from 'vue';
import { useTresContext, useLoop } from '@tresjs/core';
import { VrmContextKey } from '../../context/keys';
import { useCameraRig } from '../../composables/camera/use-camera-rig';
import type { CameraPreset } from '../../types';
import { devWarn } from '../../utils/dev';

const props = defineProps({
  preset: { type: String as PropType<CameraPreset>, default: 'fullBody' },
  transitionMs: { type: Number, default: 300 },
  targetOffset: {
    type: Array as unknown as PropType<[number, number, number]>,
    default: () => [0, 1.4, 0],
  },
});

const ctx = inject(VrmContextKey, null);
if (!ctx) devWarn('camera-rig:no-context', '<TresVrmCameraRig> must be used inside <TresVrm>.');

const tres = useTresContext();
const loop = useLoop();
const onLoop = (cb: (ctx: { delta: number }) => void): unknown =>
  (loop as unknown as { onBeforeRender: (cb: (ctx: { delta: number }) => void) => unknown }).onBeforeRender(cb);

const rig = ctx
  ? useCameraRig(ctx.vrm, toRef(props, 'preset'), {
      transitionMs: props.transitionMs,
      targetOffset: props.targetOffset,
    })
  : null;

watchEffect(() => {
  const camera = tres.camera.value;
  if (!camera || !rig) return;
  (rig as unknown as { _attachCamera: (c: unknown) => void })._attachCamera?.(camera);
});

const stop = onLoop(({ delta }: { delta: number }) => {
  rig?.tick(delta);
});

onScopeDispose(() => {
  if (typeof stop === 'function') (stop as () => void)();
});
</script>

<template><slot /></template>
