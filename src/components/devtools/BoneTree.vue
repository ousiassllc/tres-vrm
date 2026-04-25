<script setup lang="ts">
import { ref, type PropType } from 'vue';
import type { HumanoidBoneNode } from '../../types';

defineProps({
  node: { type: Object as PropType<HumanoidBoneNode | null>, required: true },
});

const open = ref(true);
</script>

<template>
  <div
    v-if="node"
    class="bone-tree-node"
  >
    <button
      v-if="node.children.length > 0"
      class="toggle"
      type="button"
      @click="open = !open"
    >
      {{ open ? '▾' : '▸' }}
    </button>
    <span
      v-else
      class="toggle leaf"
    >·</span>
    <span class="name">{{ node.name || '(unnamed)' }}</span>
    <span class="pos">[{{ node.position[0].toFixed(2) }}, {{ node.position[1].toFixed(2) }}, {{ node.position[2].toFixed(2) }}]</span>
    <div
      v-if="open && node.children.length > 0"
      class="children"
    >
      <BoneTree
        v-for="(child, i) in node.children"
        :key="`${child.name}-${i}`"
        :node="child"
      />
    </div>
  </div>
</template>

<style scoped>
.bone-tree-node { padding-left: 4px; font-size: 11px; line-height: 1.5; }
.toggle { width: 14px; background: transparent; color: inherit; border: 0; cursor: pointer; padding: 0; }
.toggle.leaf { cursor: default; opacity: 0.4; }
.name { margin-right: 4px; }
.pos { opacity: 0.45; font-size: 10px; }
.children { padding-left: 12px; border-left: 1px solid rgba(255, 255, 255, 0.1); }
</style>
