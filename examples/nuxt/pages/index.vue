<script setup lang="ts">
import { SAMPLES } from '@tres-vrm/playground-shared';
const first = SAMPLES[0];
definePageMeta({
  middleware: defineNuxtRouteMiddleware(() => {
    if (first) return navigateTo(`/${first.category}/${first.file}`, { replace: true });
  }),
});
</script>

<template>
  <div />
</template>
