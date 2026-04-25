<script setup lang="ts">
import { inject, toValue, watch, type MaybeRefOrGetter, type PropType } from 'vue';
import { ExpressionStateKey } from '../../context/keys';
import type { ExpressionName } from '../../types';
import { devWarn } from '../../utils/dev';

const props = defineProps({
  name: { type: [String, Function, Object] as PropType<MaybeRefOrGetter<ExpressionName>>, required: true },
  value: { type: [Number, Function, Object] as PropType<MaybeRefOrGetter<number>>, required: true },
});

const state = inject(ExpressionStateKey, null);
if (!state) {
  devWarn(
    'expression:no-context',
    '<TresVrmExpression> used outside of <TresVrm>; the value will be ignored.',
  );
}

watch(
  () => [toValue(props.name), toValue(props.value)] as const,
  ([n, v]) => {
    if (!state || !n) return;
    state.set(n, Number(v) || 0);
  },
  { immediate: true },
);
</script>

<template><slot /></template>
