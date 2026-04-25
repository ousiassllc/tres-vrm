<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
const Sample = defineAsyncComponent(() => import('../../../spa/src/samples/animation/11-mixer.vue'));
</script>

<template>
  <ClientOnly>
    <Sample />
  </ClientOnly>
</template>
