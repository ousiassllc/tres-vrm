<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
const Sample = defineAsyncComponent(() => import('../../../spa/src/samples/stage/12-camera-rig.vue'));
</script>

<template>
  <ClientOnly>
    <Sample />
  </ClientOnly>
</template>
