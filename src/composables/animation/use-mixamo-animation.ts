import { ref, watch, toValue, onScopeDispose, type MaybeRefOrGetter } from 'vue';
import { AnimationMixer, Group, LoopRepeat, type AnimationAction } from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { HumanoidBoneName, MixamoAnimationSource, VrmInstance } from '../../types';
import { TresVrmError } from '../../utils/error';
import { useRetarget } from '../humanoid/use-retarget';
import { useAnimationMixer } from './use-animation-mixer';

export interface UseMixamoAnimationOptions {
  boneNameMap?: Record<string, HumanoidBoneName>;
  autoplay?: boolean;
  loop?: boolean;
}

export interface UseMixamoAnimationReturn {
  play: () => Promise<void>;
  pause: () => void;
  stop: () => void;
  update: (dt: number) => void;
}

async function loadFbxOrGltf(source: MixamoAnimationSource): Promise<Group> {
  if (source instanceof Group) return source;
  if (typeof source !== 'string' && !(typeof Blob !== 'undefined' && source instanceof Blob)) {
    return source as unknown as Group;
  }
  const url = typeof source === 'string' ? source : URL.createObjectURL(source);
  const isFbx = /\.fbx($|\?)/i.test(url);
  try {
    if (isFbx) {
      const loader = new FBXLoader();
      return await new Promise<Group>((resolve, reject) =>
        loader.load(url, resolve, undefined, reject),
      );
    }
    const loader = new GLTFLoader();
    const gltf = await new Promise<{ scene: Group; animations: import('three').AnimationClip[] }>((resolve, reject) =>
      loader.load(url, (g) => resolve(g as never), undefined, reject),
    );
    const root = gltf.scene as Group & { animations?: import('three').AnimationClip[] };
    root.animations = gltf.animations;
    return root;
  } finally {
    if (typeof source !== 'string') URL.revokeObjectURL(url);
  }
}

export function useMixamoAnimation(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
  source: MaybeRefOrGetter<MixamoAnimationSource | null>,
  options: UseMixamoAnimationOptions = {},
): UseMixamoAnimationReturn {
  const { mixer, actions, update } = useAnimationMixer(vrm);
  const { retarget } = useRetarget({
    preset: 'mixamo',
    boneNameMap: options.boneNameMap,
  });
  const currentName = ref<string | null>(null);

  async function play(): Promise<void> {
    const v = toValue(vrm);
    const s = toValue(source);
    if (!v || !s) return;
    if (!mixer.value) mixer.value = new AnimationMixer(v.scene);

    const root = await loadFbxOrGltf(s);
    const animations = (root as Group & { animations?: import('three').AnimationClip[] }).animations ?? [];
    const clip = animations[0];
    if (!clip) throw new TresVrmError('E_RETARGET_BONE', 'No animation clip in source.');
    const retargeted = retarget(clip, root, { vrm: v });
    const name = clip.name || 'mixamo';

    let action: AnimationAction | undefined = actions.get(name);
    if (!action) {
      action = mixer.value.clipAction(retargeted, v.scene);
      actions.set(name, action);
    }
    if (options.loop !== false) action.setLoop(LoopRepeat, Infinity);
    if (currentName.value && currentName.value !== name) {
      actions.get(currentName.value)?.fadeOut(0.2);
    }
    action.reset().fadeIn(0.2).play();
    currentName.value = name;
  }

  function pause(): void {
    if (!currentName.value) return;
    const a = actions.get(currentName.value);
    if (a) a.paused = true;
  }
  function stop(): void {
    actions.forEach((a) => a.stop());
    currentName.value = null;
  }

  watch(
    () => toValue(source),
    () => {
      if (options.autoplay !== false) void play();
    },
    { immediate: true },
  );

  onScopeDispose(stop);

  return { play, pause, stop, update };
}
