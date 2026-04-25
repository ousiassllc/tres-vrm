import type { InjectionKey, Ref } from 'vue';
import type { Vector3 } from 'three';
import type {
  AnimationStateApi,
  ExpressionName,
  LoadStatus,
  LookAtTarget,
  VrmInstance,
} from '../types';

export interface VrmContextValue {
  vrm: Ref<VrmInstance | null>;
  status: Ref<LoadStatus>;
  progress: Ref<number>;
  error: Ref<Error | null>;
  version: Ref<'v0' | 'v1'>;
  /** Increment to request reload */
  reloadToken: Ref<number>;
  reload: () => void;
}

export interface ExpressionStateValue {
  values: Map<ExpressionName, Ref<number>>;
  set: (name: ExpressionName, value: number) => void;
  setMany: (map: Partial<Record<ExpressionName, number>>) => void;
  reset: () => void;
}

export interface LookAtStateValue {
  target: Ref<LookAtTarget>;
  enabled: Ref<boolean>;
  rangeYawDeg: Ref<number>;
  rangePitchDeg: Ref<number>;
}

export interface SpringBoneStateValue {
  enabled: Ref<boolean>;
  stiffness: Ref<number>;
  drag: Ref<number>;
  gravityDir: Ref<Vector3>;
  gravityPower: Ref<number>;
  collidersEnabled: Ref<boolean>;
}

export interface AnimationStateValue {
  state: Ref<AnimationStateApi>;
  play: (name: string, opts?: { loop?: boolean; fadeInMs?: number; timeScale?: number }) => Promise<void>;
  crossfade: (to: string, durationMs: number) => Promise<void>;
  pause: () => void;
  stop: () => void;
  registerClip: (name: string, clip: import('three').AnimationClip) => void;
  removeClip: (name: string) => void;
}

export const VrmContextKey: InjectionKey<VrmContextValue> = Symbol('tres-vrm:context');
export const VrmInjectionKey: InjectionKey<Ref<VrmInstance | null>> = Symbol('tres-vrm:vrm');
export const ExpressionStateKey: InjectionKey<ExpressionStateValue> = Symbol('tres-vrm:expression');
export const LookAtStateKey: InjectionKey<LookAtStateValue> = Symbol('tres-vrm:lookat');
export const AnimationStateKey: InjectionKey<AnimationStateValue> = Symbol('tres-vrm:animation');
export const SpringBoneStateKey: InjectionKey<SpringBoneStateValue> = Symbol('tres-vrm:springbone');
