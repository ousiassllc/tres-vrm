<script setup lang="ts">
import { inject, toValue, watch, type MaybeRefOrGetter, type PropType } from 'vue';
import { VrmContextKey } from '../../context/keys';
import { useHumanoid } from '../../composables/humanoid/use-humanoid';
import type { BoneTransform, HumanoidBoneName } from '../../types';
import { devWarn } from '../../utils/dev';

const props = defineProps({
  pose: {
    type: [Object, Function] as PropType<MaybeRefOrGetter<Partial<Record<HumanoidBoneName, BoneTransform>>>>,
    default: () => ({}),
  },
});

const ctx = inject(VrmContextKey, null);
if (!ctx) devWarn('pose:no-context', '<TresVrmPose> must be used inside <TresVrm>.');

const humanoid = ctx ? useHumanoid(ctx.vrm) : null;

watch(
  () => toValue(props.pose),
  (pose) => {
    if (!humanoid || !pose) return;
    humanoid.setPose(pose);
  },
  { deep: true, immediate: true },
);
</script>

<template><slot /></template>
