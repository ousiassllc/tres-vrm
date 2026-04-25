import { shallowRef, watch, onScopeDispose, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { AnimationMixer, type AnimationAction } from 'three';
import type { VrmInstance } from '../../types';

export interface UseAnimationMixerReturn {
  mixer: Ref<AnimationMixer | null>;
  actions: Map<string, AnimationAction>;
  update: (dt: number) => void;
  dispose: () => void;
}

export function useAnimationMixer(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
): UseAnimationMixerReturn {
  const mixer = shallowRef<AnimationMixer | null>(null) as Ref<AnimationMixer | null>;
  const actions = new Map<string, AnimationAction>();

  function init(v: VrmInstance | null): void {
    if (!v) {
      mixer.value = null;
      return;
    }
    if (mixer.value) return;
    mixer.value = new AnimationMixer(v.scene);
  }

  watch(
    () => toValue(vrm),
    (v) => {
      dispose();
      init(v);
    },
    { immediate: true },
  );

  function update(dt: number): void {
    mixer.value?.update(dt);
  }

  function dispose(): void {
    if (mixer.value) {
      try {
        mixer.value.stopAllAction();
      } catch {
        // noop
      }
    }
    actions.clear();
    mixer.value = null;
  }

  onScopeDispose(dispose);

  return { mixer, actions, update, dispose };
}

export const MIXER_TICK_KEY = Symbol.for('tres-vrm:mixer:tick');
