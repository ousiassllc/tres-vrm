<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
const Sample = defineAsyncComponent(() => import('../../../spa/src/samples/interaction/04-expression.vue'));
</script>

<template>
  <ClientOnly>
    <Sample />
  </ClientOnly>
</template>
