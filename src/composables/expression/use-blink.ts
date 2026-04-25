import { ref, watch, onScopeDispose, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import type { BlinkOptions, VrmInstance } from '../../types';
import { prefersReducedMotion } from '../../utils/reduced-motion';
import { detectVrmVersion, resolveExpressionName } from '../../compat/normalize';

export interface UseBlinkOptions extends BlinkOptions {
  enabled?: MaybeRefOrGetter<boolean>;
}

export interface UseBlinkReturn {
  enabled: Ref<boolean>;
  blinkOnce: () => void;
}

const DEFAULTS: Required<Omit<BlinkOptions, 'enabled'>> = {
  minIntervalMs: 2000,
  maxIntervalMs: 6000,
  durationMs: 120,
  probability: 1.0,
  respectReducedMotion: true,
};

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function useBlink(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
  options: UseBlinkOptions = {},
): UseBlinkReturn {
  const cfg = { ...DEFAULTS, ...options };
  const initial =
    options.enabled !== undefined ? Boolean(toValue(options.enabled)) : cfg.respectReducedMotion ? !prefersReducedMotion() : true;
  const enabled = ref(initial);

  let timer: ReturnType<typeof setTimeout> | null = null;

  function setBlinkValue(v: VrmInstance | null, value: number): void {
    if (!v?.expressionManager) return;
    const version = detectVrmVersion(v);
    const name = resolveExpressionName('blink', version);
    try {
      v.expressionManager.setValue(name, value);
    } catch {
      // noop
    }
  }

  function doBlink(): void {
    const v = toValue(vrm);
    if (!v) return;
    setBlinkValue(v, 1);
    setTimeout(() => {
      setBlinkValue(v, 0);
    }, cfg.durationMs);
  }

  function tick(): void {
    if (!enabled.value) return;
    if (Math.random() <= cfg.probability) doBlink();
    schedule();
  }

  function schedule(): void {
    clear();
    timer = setTimeout(tick, rand(cfg.minIntervalMs, cfg.maxIntervalMs));
  }

  function clear(): void {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  watch(
    enabled,
    (on) => {
      if (on) schedule();
      else clear();
    },
    { immediate: true },
  );

  if (options.enabled !== undefined) {
    watch(
      () => toValue(options.enabled!),
      (v) => {
        enabled.value = Boolean(v);
      },
    );
  }

  onScopeDispose(() => clear());

  return {
    enabled,
    blinkOnce: doBlink,
  };
}
