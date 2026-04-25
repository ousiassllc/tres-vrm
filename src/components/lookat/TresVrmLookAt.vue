<script setup lang="ts">
import { inject, toValue, watch, type MaybeRefOrGetter, type PropType } from 'vue';
import { LookAtStateKey } from '../../context/keys';
import type { LookAtTarget } from '../../types';
import { devWarn } from '../../utils/dev';

const props = defineProps({
  target: { type: [String, Object, Function, Boolean] as PropType<MaybeRefOrGetter<LookAtTarget>>, default: null },
  enabled: { type: [Boolean, Function, Object] as PropType<MaybeRefOrGetter<boolean>>, default: true },
  rangeYawDeg: { type: Number, default: 90 },
  rangePitchDeg: { type: Number, default: 45 },
});

const state = inject(LookAtStateKey, null);
if (!state) devWarn('lookat:no-context', '<TresVrmLookAt> must be used inside <TresVrm>.');

watch(
  () => toValue(props.target),
  (t) => {
    if (state) state.target.value = t as LookAtTarget;
  },
  { immediate: true },
);
watch(
  () => toValue(props.enabled),
  (e) => {
    if (state) state.enabled.value = Boolean(e);
  },
  { immediate: true },
);
watch(() => props.rangeYawDeg, (v) => { if (state) state.rangeYawDeg.value = v; }, { immediate: true });
watch(() => props.rangePitchDeg, (v) => { if (state) state.rangePitchDeg.value = v; }, { immediate: true });
</script>

<template><slot /></template>
