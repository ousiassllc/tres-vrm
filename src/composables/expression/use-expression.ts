import { ref, watch, toValue, onScopeDispose, type MaybeRefOrGetter, type Ref } from 'vue';
import type { ExpressionName, VrmInstance } from '../../types';
import { detectVrmVersion, resolveExpressionName } from '../../compat/normalize';

export interface UseExpressionReturn {
  values: Map<ExpressionName, Ref<number>>;
  set: (name: ExpressionName, value: number) => void;
  setMany: (map: Partial<Record<ExpressionName, number>>) => void;
  reset: () => void;
}

const DEFAULT_PRESETS: ExpressionName[] = [
  'happy', 'angry', 'sad', 'relaxed', 'surprised',
  'aa', 'ih', 'ou', 'ee', 'oh',
  'blink', 'blinkLeft', 'blinkRight', 'neutral',
];

export function useExpression(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
  options: { presets?: ExpressionName[] } = {},
): UseExpressionReturn {
  const presets = options.presets ?? DEFAULT_PRESETS;
  const values = new Map<ExpressionName, Ref<number>>();
  for (const name of presets) values.set(name, ref(0));

  function ensureRef(name: ExpressionName): Ref<number> {
    let r = values.get(name);
    if (!r) {
      r = ref(0);
      values.set(name, r);
    }
    return r;
  }

  function applyToVrm(name: ExpressionName, value: number): void {
    const v = toValue(vrm);
    if (!v?.expressionManager) return;
    const version = detectVrmVersion(v);
    let targetName: string;
    try {
      targetName = resolveExpressionName(name, version);
    } catch {
      // E_VRM_COMPAT (e.g. 1.0 にしか無い "relaxed" を 0.x VRM に当てた)
      // → 静かに skip。明示的に throw したい場合は resolveExpressionName を直接呼ぶ。
      return;
    }
    try {
      v.expressionManager.setValue(targetName, value);
    } catch {
      // ignore unknown expressions
    }
  }

  function set(name: ExpressionName, value: number): void {
    const r = ensureRef(name);
    r.value = value;
    applyToVrm(name, value);
  }

  function setMany(map: Partial<Record<ExpressionName, number>>): void {
    for (const [k, v] of Object.entries(map)) {
      if (typeof v === 'number') set(k as ExpressionName, v);
    }
  }

  function reset(): void {
    for (const [name, r] of values) {
      r.value = 0;
      applyToVrm(name, 0);
    }
  }

  // Re-apply on vrm change
  const stop = watch(
    () => toValue(vrm),
    (v) => {
      if (!v) return;
      for (const [name, r] of values) applyToVrm(name, r.value);
    },
  );

  onScopeDispose(() => stop());

  return { values, set, setMany, reset };
}
