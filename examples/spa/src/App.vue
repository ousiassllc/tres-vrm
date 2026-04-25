<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { SampleShell } from '../../shared/components';
import type { SampleEntry } from '@tres-vrm/playground-shared';

const route = useRoute();
const router = useRouter();
const current = computed<SampleEntry | null>(
  () => (route.meta.sample as SampleEntry | undefined) ?? null,
);

function onSelect(s: SampleEntry): void {
  void router.push({ path: `/${s.id}` });
}
</script>

<template>
  <SampleShell
    :current="current"
    @select="onSelect"
  >
    <RouterView />
  </SampleShell>
</template>
