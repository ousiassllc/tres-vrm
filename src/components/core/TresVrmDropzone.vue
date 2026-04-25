<script setup lang="ts">
import { ref } from 'vue';

defineProps({
  accept: { type: String, default: '.vrm' },
  multiple: { type: Boolean, default: false },
});

const emit = defineEmits<{
  drop: [File[]];
  error: [Error];
}>();

const dragging = ref(false);

function pickFiles(list: FileList | null): File[] {
  if (!list) return [];
  return Array.from(list);
}

function onDrop(e: DragEvent): void {
  e.preventDefault();
  dragging.value = false;
  try {
    const files = pickFiles(e.dataTransfer?.files ?? null);
    if (files.length > 0) emit('drop', files);
  } catch (err) {
    emit('error', err as Error);
  }
}

function onChange(e: Event): void {
  const target = e.target as HTMLInputElement;
  const files = pickFiles(target.files);
  if (files.length > 0) emit('drop', files);
}
</script>

<template>
  <div
    class="tres-vrm-dropzone"
    :data-dragging="dragging"
    @dragover.prevent="dragging = true"
    @dragleave.prevent="dragging = false"
    @drop="onDrop"
  >
    <slot :dragging="dragging">
      <p>Drop a {{ accept }} file here</p>
    </slot>
    <input
      type="file"
      :accept="accept"
      :multiple="multiple"
      @change="onChange"
    >
  </div>
</template>

<style scoped>
.tres-vrm-dropzone {
  border: 2px dashed #888;
  padding: 1rem;
  text-align: center;
}
.tres-vrm-dropzone[data-dragging='true'] {
  border-color: #4af;
  background: rgba(80, 160, 255, 0.08);
}
</style>
