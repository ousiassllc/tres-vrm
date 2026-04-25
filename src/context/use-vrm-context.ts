import { inject } from 'vue';
import { VrmContextKey, type VrmContextValue } from './keys';
import { TresVrmError } from '../utils/error';

export function useVrmContext(): VrmContextValue {
  const ctx = inject(VrmContextKey, null);
  if (!ctx) {
    throw new TresVrmError(
      'E_VRM_NO_CONTEXT',
      'useVrmContext() must be called inside <TresVrm>.',
    );
  }
  return ctx;
}

export function tryUseVrmContext(): VrmContextValue | null {
  return inject(VrmContextKey, null);
}
