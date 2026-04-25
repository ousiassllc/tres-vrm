<script setup lang="ts">
import { computed, inject, toValue, type MaybeRefOrGetter, type PropType } from 'vue';
import { ExpressionStateKey, VrmContextKey, type ExpressionStateValue } from '../../context/keys';
import { useVrmDevtools } from '../../composables/devtools/use-vrm-devtools';
import { isDevBuild } from '../../utils/dev';
import BoneTree from './BoneTree.vue';
import type { VrmInstance } from '../../types';

const props = defineProps({
  enabled: { type: Boolean, default: () => isDevBuild() },
  panel: {
    type: String as PropType<'right' | 'left' | 'floating'>,
    default: 'right',
  },
  /**
   * `<TresCanvas>` の外で使う場合に渡す VRM 参照。省略時は `<TresVrm>` の
   * provide(VrmContextKey) からの inject にフォールバックする。
   */
  vrm: {
    type: [Object, Function] as PropType<MaybeRefOrGetter<VrmInstance | null> | undefined>,
    default: undefined,
  },
  /**
   * 表情スライダ操作用 state。省略時は inject(ExpressionStateKey) を使う。
   */
  expression: {
    type: Object as PropType<ExpressionStateValue | null | undefined>,
    default: undefined,
  },
});

const ctxFromInject = inject(VrmContextKey, null);
const exprFromInject = inject(ExpressionStateKey, null);

const vrm = computed<VrmInstance | null>(() => {
  if (props.vrm !== undefined) return toValue(props.vrm) ?? null;
  return ctxFromInject?.vrm.value ?? null;
});

const exprState = computed<ExpressionStateValue | null>(() =>
  props.expression !== undefined ? props.expression : exprFromInject,
);

const snapshot = useVrmDevtools(vrm);
const visible = computed(
  () => props.enabled && (vrm.value !== null || ctxFromInject !== null),
);

function setExpr(name: string, value: number): void {
  exprState.value?.set(name, value);
}
</script>

<template>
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
