<script setup lang="ts">
import { inject, watch, type PropType } from 'vue';
import { Color } from 'three';
import { VrmContextKey } from '../../context/keys';
import { useMToon } from '../../composables/mtoon/use-mtoon';
import { devWarn } from '../../utils/dev';

const props = defineProps({
  enabled: { type: Boolean, default: true },
  color: { type: [String, Object] as PropType<string | Color>, default: '#000' },
  width: { type: Number, default: 0.003 },
});

const ctx = inject(VrmContextKey, null);
if (!ctx) devWarn('outline:no-context', '<TresVrmOutline> must be used inside <TresVrm>.');

const mtoon = ctx ? useMToon(ctx.vrm) : null;

watch(
  () => [props.enabled, props.color, props.width] as const,
  ([enabled, color, width]) => {
    if (!mtoon) return;
    mtoon.outline.value = enabled;
    mtoon.outlineWidth.value = width;
    mtoon.outlineColor.value = color instanceof Color ? color : new Color(color);
  },
  { immediate: true },
);
</script>

<template><slot /></template>
