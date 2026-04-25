<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
const Sample = defineAsyncComponent(() => import('../../../spa/src/samples/animation/09-mixamo.vue'));
</script>

<template>
  <ClientOnly>
    <Sample />
  </ClientOnly>
</template>
