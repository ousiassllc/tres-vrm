<script setup lang="ts">
import { computed } from 'vue';
import { SAMPLES, type SampleEntry } from '@tres-vrm/playground-shared';
import { useRoute, useRouter } from 'vue-router';
import { SampleShell } from '../../shared/components';

const route = useRoute();
const router = useRouter();

const current = computed<SampleEntry | null>(() => {
  const id = route.path.split('/').filter(Boolean).pop() ?? '';
  return SAMPLES.find((s) => s.id === id) ?? null;
});

function onSelect(s: SampleEntry): void {
  void router.push(`/${s.category}/${s.file}`);
}
</script>

<template>
  <SampleShell
    :current="current"
    @select="onSelect"
  >
    <slot />
  </SampleShell>
</template>
