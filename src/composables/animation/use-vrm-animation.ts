import { ref, watch, onScopeDispose, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { AnimationClip, AnimationMixer, LoopRepeat } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PlayOptions, VrmAnimationSource, VrmInstance } from '../../types';
import { useVrmLoaderAsync } from '../core/use-vrm-loader';
import { TresVrmError } from '../../utils/error';
import { useAnimationMixer } from './use-animation-mixer';

export interface UseVrmAnimationOptions {
  loop?: boolean;
  autoplay?: boolean;
  fadeInMs?: number;
  timeScale?: MaybeRefOrGetter<number>;
}

export interface UseVrmAnimationReturn {
  current: Ref<string | null>;
  mixer: Ref<AnimationMixer | null>;
  play: (opts?: PlayOptions) => Promise<void>;
  crossfade: (to: VrmAnimationSource, durationMs: number) => Promise<void>;
  pause: () => void;
  stop: () => void;
  update: (dt: number) => void;
  registerClip: (name: string, clip: AnimationClip) => void;
  removeClip: (name: string) => void;
  onLoop: (handler: (event: { name: string | null; count: number }) => void) => () => void;
  onFinish: (handler: (event: { name: string | null }) => void) => () => void;
  setTimeScale: (scale: number) => void;
}

async function loadVrmaClip(
  source: VrmAnimationSource,
  vrm: VrmInstance,
): Promise<AnimationClip> {
  if (source instanceof AnimationClip) return source;

  let url: string;
  let revoke: (() => void) | null = null;
  if (typeof source === 'string') url = source;
  else if (source instanceof ArrayBuffer) {
    const blob = new Blob([source], { type: 'application/octet-stream' });
    url = URL.createObjectURL(blob);
    revoke = () => URL.revokeObjectURL(url);
  } else {
    throw new TresVrmError('E_VRM_UNSUPPORTED_SOURCE', 'Unsupported VRMA source.');
  }

  try {
    const { loader } = await useVrmLoaderAsync({});
    const gltf = await new Promise<GLTF>((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });
    const userData = gltf.userData as { vrmAnimations?: unknown[] };
    const vrmAnimations = userData.vrmAnimations;
    if (!vrmAnimations || vrmAnimations.length === 0) {
      // fallback: pick first AnimationClip from gltf.animations
      const clip = gltf.animations[0];
      if (!clip) throw new TresVrmError('E_VRM_INVALID', 'No animations in source.');
      return clip;
    }
    const va = vrmAnimations[0] as { createAnimationClip?: (vrm: VrmInstance) => AnimationClip };
    if (typeof va.createAnimationClip === 'function') {
      return va.createAnimationClip(vrm);
    }
    const clip = gltf.animations[0];
    if (!clip) throw new TresVrmError('E_VRM_INVALID', 'No animations in source.');
    return clip;
  } finally {
    revoke?.();
  }
}

export function useVrmAnimation(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
  source: MaybeRefOrGetter<VrmAnimationSource | null>,
  options: UseVrmAnimationOptions = {},
): UseVrmAnimationReturn {
  const { mixer, actions, update } = useAnimationMixer(vrm);
  const current = ref<string | null>(null);
  const loopHandlers = new Set<(e: { name: string | null; count: number }) => void>();
  const finishHandlers = new Set<(e: { name: string | null }) => void>();
  let mixerListenersBound: AnimationMixer | null = null;
  let loopCounts = new Map<string, number>();

  function bindMixerListeners(m: AnimationMixer | null): void {
    if (mixerListenersBound === m) return;
    if (mixerListenersBound) {
      mixerListenersBound.removeEventListener('loop', onMixerLoop);
      mixerListenersBound.removeEventListener('finished', onMixerFinish);
    }
    mixerListenersBound = m;
    if (m) {
      m.addEventListener('loop', onMixerLoop);
      m.addEventListener('finished', onMixerFinish);
      loopCounts = new Map();
    }
  }

  function actionName(action: import('three').AnimationAction | undefined): string | null {
    if (!action) return null;
    for (const [name, a] of actions) if (a === action) return name;
    return null;
  }

  function onMixerLoop(event: { action: import('three').AnimationAction; loopDelta: number }): void {
    const name = actionName(event.action);
    const next = (loopCounts.get(name ?? '__anon') ?? 0) + 1;
    loopCounts.set(name ?? '__anon', next);
    for (const h of loopHandlers) h({ name, count: next });
  }

  function onMixerFinish(event: { action: import('three').AnimationAction }): void {
    const name = actionName(event.action);
    if (current.value === name) current.value = null;
    for (const h of finishHandlers) h({ name });
  }

  async function ensureClip(): Promise<{ name: string; clip: AnimationClip } | null> {
    const v = toValue(vrm);
    const s = toValue(source);
    if (!v || !s) return null;
    const clip = await loadVrmaClip(s, v);
    const name = typeof s === 'string' ? s : clip.name || 'vrma';
    return { name, clip };
  }

  async function play(opts: PlayOptions = {}): Promise<void> {
    const v = toValue(vrm);
    if (!v) return;
    if (!mixer.value) mixer.value = new AnimationMixer(v.scene);
    bindMixerListeners(mixer.value);
    const got = await ensureClip();
    if (!got) {
      // source が無い場合は current の action を resume する (pause→play サイクル用)。
      if (current.value) {
        const a = actions.get(current.value);
        if (a) {
          a.paused = false;
          if (!a.isRunning()) a.play();
        }
      }
      return;
    }
    const { name, clip } = got;
    let action = actions.get(name);
    if (!action) {
      action = mixer.value.clipAction(clip);
      actions.set(name, action);
    }
    if (options.loop !== false && opts.loop !== false) action.setLoop(LoopRepeat, Infinity);
    const fade = opts.fadeInMs ?? options.fadeInMs ?? 200;
    if (current.value && current.value !== name) {
      const prev = actions.get(current.value);
      if (prev) prev.crossFadeTo(action, fade / 1000, false).play();
    }
    action.reset().fadeIn(fade / 1000).play();
    if (opts.timeScale !== undefined) action.timeScale = opts.timeScale;
    else if (options.timeScale !== undefined) action.timeScale = Number(toValue(options.timeScale)) || 1;
    current.value = name;
  }

  async function crossfade(to: VrmAnimationSource, durationMs: number): Promise<void> {
    const v = toValue(vrm);
    if (!v) return;
    if (!mixer.value) mixer.value = new AnimationMixer(v.scene);
    bindMixerListeners(mixer.value);
    const clip = await loadVrmaClip(to, v);
    const name = typeof to === 'string' ? to : clip.name || 'vrma';
    let next = actions.get(name);
    if (!next) {
      next = mixer.value.clipAction(clip);
      actions.set(name, next);
    }
    if (current.value && current.value !== name) {
      const prev = actions.get(current.value);
      prev?.crossFadeTo(next, durationMs / 1000, false);
    }
    if (options.loop !== false) next.setLoop(LoopRepeat, Infinity);
    next.reset().play();
    current.value = name;
  }

  function pause(): void {
    if (current.value) {
      const a = actions.get(current.value);
      if (a) a.paused = true;
    }
  }
  function stop(): void {
    actions.forEach((a) => a.stop());
    current.value = null;
  }

  function setTimeScale(scale: number): void {
    if (!current.value) return;
    const action = actions.get(current.value);
    if (action) action.timeScale = scale;
  }

  function registerClip(name: string, clip: AnimationClip): void {
    const v = toValue(vrm);
    if (!v) return;
    if (!mixer.value) mixer.value = new AnimationMixer(v.scene);
    bindMixerListeners(mixer.value);
    if (!actions.has(name)) {
      const action = mixer.value.clipAction(clip);
      actions.set(name, action);
    }
  }

  function removeClip(name: string): void {
    const action = actions.get(name);
    if (action) {
      action.stop();
      mixer.value?.uncacheAction(action.getClip());
      actions.delete(name);
      if (current.value === name) current.value = null;
    }
  }

  function onLoop(handler: (e: { name: string | null; count: number }) => void): () => void {
    loopHandlers.add(handler);
    return () => loopHandlers.delete(handler);
  }

  function onFinish(handler: (e: { name: string | null }) => void): () => void {
    finishHandlers.add(handler);
    return () => finishHandlers.delete(handler);
  }

  watch(
    () => toValue(source),
    () => {
      if (options.autoplay !== false) void play();
    },
    { immediate: true },
  );

  onScopeDispose(() => {
    bindMixerListeners(null);
    loopHandlers.clear();
    finishHandlers.clear();
    stop();
  });

  return {
    current,
    mixer,
    play,
    crossfade,
    pause,
    stop,
    update,
    registerClip,
    removeClip,
    onLoop,
    onFinish,
    setTimeScale,
  };
}
