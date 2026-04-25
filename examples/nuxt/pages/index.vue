<script setup lang="ts">
import { SAMPLES } from '@tres-vrm/playground-shared';
const first = SAMPLES[0];
if (first) await navigateTo(`/${first.category}/${first.file}`);
</script>

<template>
  <div />
</template>
