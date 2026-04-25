import { ref, watch, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { Object3D, Vector3 } from 'three';
import type { CameraPreset, VrmInstance } from '../../types';

export interface UseCameraRigOptions {
  transitionMs?: number;
  targetOffset?: [number, number, number];
}

export interface UseCameraRigReturn {
  preset: Ref<CameraPreset>;
  setPreset: (preset: CameraPreset) => void;
  tick: (dt: number) => void;
}

interface PresetConfig {
  pos: Vector3;
  look: Vector3;
}

function presetConfig(preset: CameraPreset, headHeight: number, hipHeight: number): PresetConfig {
  switch (preset) {
    case 'face':
      return { pos: new Vector3(0, headHeight, 0.4), look: new Vector3(0, headHeight, 0) };
    case 'bustUp':
      return { pos: new Vector3(0, headHeight - 0.05, 0.85), look: new Vector3(0, headHeight - 0.15, 0) };
    case 'fullBody':
      return { pos: new Vector3(0, hipHeight + 0.4, 2.4), look: new Vector3(0, hipHeight, 0) };
    default:
      return { pos: new Vector3(0, hipHeight + 0.4, 2.4), look: new Vector3(0, hipHeight, 0) };
  }
}

export function useCameraRig(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
  preset: MaybeRefOrGetter<CameraPreset> = 'fullBody',
  options: UseCameraRigOptions = {},
): UseCameraRigReturn {
  const presetRef = ref<CameraPreset>(toValue(preset));
  const transitionMs = options.transitionMs ?? 300;
  const offset = options.targetOffset ?? [0, 1.4, 0];

  let cameraRef: import('three').Camera | null = null;
  let from: PresetConfig | null = null;
  let to: PresetConfig | null = null;
  let elapsed = 0;
  const probe = new Object3D();

  function setCamera(camera: import('three').Camera | null): void {
    cameraRef = camera;
    applyImmediately();
  }

  function applyImmediately(): void {
    if (!cameraRef) return;
    const v = toValue(vrm);
    if (!v) return;
    const humanoid = v.humanoid as unknown as {
      getNormalizedBoneNode?: (n: string) => Object3D | null;
    };
    const head = humanoid.getNormalizedBoneNode?.('head');
    const hips = humanoid.getNormalizedBoneNode?.('hips');
    const headY = head ? head.getWorldPosition(new Vector3()).y : offset[1] + 0.3;
    const hipY = hips ? hips.getWorldPosition(new Vector3()).y : offset[1];
    to = presetConfig(presetRef.value, headY, hipY);
    from = {
      pos: cameraRef.position.clone(),
      look: probe.position.clone(),
    };
    elapsed = 0;
  }

  function tick(dt: number): void {
    if (!cameraRef || !to) return;
    if (transitionMs <= 0) {
      cameraRef.position.copy(to.pos);
      cameraRef.lookAt(to.look);
      to = null;
      return;
    }
    elapsed += dt * 1000;
    const t = Math.min(1, elapsed / transitionMs);
    const e = 1 - Math.pow(1 - t, 3);
    if (from) cameraRef.position.lerpVectors(from.pos, to.pos, e);
    cameraRef.lookAt(to.look);
    if (t >= 1) to = null;
  }

  watch(
    () => toValue(preset),
    (p) => {
      presetRef.value = p;
      applyImmediately();
    },
  );

  function setPreset(p: CameraPreset): void {
    presetRef.value = p;
    applyImmediately();
  }

  return Object.assign(
    { preset: presetRef, setPreset, tick },
    { _attachCamera: setCamera },
  ) as UseCameraRigReturn;
}

export const CAMERA_RIG_TICK_KEY = Symbol.for('tres-vrm:camera-rig:tick');
