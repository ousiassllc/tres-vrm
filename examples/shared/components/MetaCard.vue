<script setup lang="ts">
import type { PropType } from 'vue';
import type { VRMMetaUnified } from 'tres-vrm';

defineProps({
  meta: { type: Object as PropType<VRMMetaUnified | null>, required: true },
});
</script>

<template>
  <div
    v-if="meta"
    class="meta"
  >
    <p><strong>{{ meta.title || '(unknown)' }}</strong> — {{ meta.author }}</p>
    <p>v{{ meta.version }} · license: {{ meta.allowFlags.allowedUserName || 'n/a' }}</p>
  </div>
</template>

<style scoped>
.meta {
  position: absolute;
  top: 12px;
  left: 12px;
  background: rgba(0, 0, 0, 0.6);
  padding: 6px 10px;
  border-radius: 4px;
  font-size: 12px;
  color: #ddd;
  pointer-events: none;
}
</style>
