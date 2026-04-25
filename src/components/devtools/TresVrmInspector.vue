<script setup lang="ts">
import { computed, inject, type PropType } from 'vue';
import { ExpressionStateKey, VrmContextKey } from '../../context/keys';
import { useVrmDevtools } from '../../composables/devtools/use-vrm-devtools';
import { isDevBuild } from '../../utils/dev';
import BoneTree from './BoneTree.vue';

const props = defineProps({
  enabled: { type: Boolean, default: () => isDevBuild() },
  panel: {
    type: String as PropType<'right' | 'left' | 'floating'>,
    default: 'right',
  },
});

const ctx = inject(VrmContextKey, null);
const expr = inject(ExpressionStateKey, null);

const snapshot = ctx ? useVrmDevtools(ctx.vrm) : { snapshot: computed(() => null) };
const visible = computed(() => props.enabled && ctx);

function setExpr(name: string, value: number): void {
  expr?.set(name, value);
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="tres-vrm-inspector"
      :data-panel="panel"
    >
      <h3>tres-vrm Inspector</h3>
      <section v-if="snapshot.snapshot.value">
        <h4>Meta</h4>
        <p><strong>{{ snapshot.snapshot.value.meta.title }}</strong> by {{ snapshot.snapshot.value.meta.author }}</p>
        <p>v{{ snapshot.snapshot.value.meta.version }} — license: {{ snapshot.snapshot.value.meta.allowedUserName || 'n/a' }}</p>
      </section>
      <section v-if="snapshot.snapshot.value">
        <h4>Expressions</h4>
        <div
          v-for="(value, name) in snapshot.snapshot.value.expressions"
          :key="name"
        >
          <label>
            {{ name }}
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              :value="value"
              @input="setExpr(String(name), Number(($event.target as HTMLInputElement).value))"
            >
            {{ value.toFixed(2) }}
          </label>
        </div>
      </section>
      <section v-if="snapshot.snapshot.value?.bones.root">
        <h4>Bones</h4>
        <BoneTree :node="snapshot.snapshot.value.bones.root" />
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.tres-vrm-inspector {
  position: fixed;
  top: 0;
  width: 280px;
  height: 100%;
  background: rgba(0, 0, 0, 0.78);
  color: #fff;
  font-family: ui-monospace, monospace;
  padding: 12px;
  overflow: auto;
  z-index: 9999;
}
.tres-vrm-inspector[data-panel='right'] { right: 0; }
.tres-vrm-inspector[data-panel='left'] { left: 0; }
.tres-vrm-inspector[data-panel='floating'] {
  right: 12px;
  top: 12px;
  height: 70vh;
  border-radius: 8px;
  width: 260px;
}
.tres-vrm-inspector input { width: 110px; }
</style>
