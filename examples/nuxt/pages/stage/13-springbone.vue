<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
const Sample = defineAsyncComponent(() => import('../../../spa/src/samples/stage/13-springbone.vue'));
</script>

<template>
  <ClientOnly>
    <Sample />
  </ClientOnly>
</template>
