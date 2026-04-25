<script setup lang="ts">
// @ts-nocheck
// Nuxt 専用: `#app` の useRuntimeConfig に依存する。
// Nuxt 以外の Vite SPA からは import しないこと。
import { computed } from 'vue';
import { useRuntimeConfig } from '#app';

interface RuntimeConfigPublic {
  tresVrm?: { ssrPlaceholder?: 'transparent' | 'opaque' };
}

const props = defineProps<{
  height?: number | string;
  width?: number | string;
}>();

const config = (useRuntimeConfig().public as RuntimeConfigPublic).tresVrm;
const mode = config?.ssrPlaceholder ?? 'transparent';

const style = computed(() => ({
  display: 'block',
  width: typeof props.width === 'number' ? `${props.width}px` : (props.width ?? '100%'),
  height: typeof props.height === 'number' ? `${props.height}px` : (props.height ?? '100%'),
  background: mode === 'opaque' ? '#0a0a0a' : 'transparent',
}));
</script>

<template>
  <div
    class="tres-vrm-ssr-placeholder"
    :style="style"
  >
    <slot />
  </div>
</template>
