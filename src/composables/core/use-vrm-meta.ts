import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import type { VrmInstance, VRMMetaUnified } from '../../types';
import { unifyMeta } from '../../compat/meta';

export function useVrmMeta(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
): ComputedRef<VRMMetaUnified | null> {
  return computed(() => unifyMeta(toValue(vrm)));
}
