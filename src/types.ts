import type { Ref } from 'vue';
import type { AnimationClip, AnimationAction, AnimationMixer, Color, Group, Object3D, Vector3 } from 'three';
import type { VRM } from '@pixiv/three-vrm';

export type LoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

export type VrmSource = string | Blob | ArrayBuffer | File;

export type VrmInstance = VRM;

export type CompatMode = 'auto' | 'v0' | 'v1';

export interface MToonOptions {
  outline?: boolean;
  outlineColor?: string | Color;
  outlineWidth?: number;
  shadingShift?: number;
  rimColor?: string | Color;
}

export interface VrmOptions {
  autoLookAt?: boolean;
  autoBlink?: boolean;
  springBone?: boolean;
  nodeConstraint?: boolean;
  mtoon?: MToonOptions;
  compat?: CompatMode;
  onProgress?: (progress: number) => void;
  cache?: boolean;
}

export type ExpressionPresetName =
  | 'happy'
  | 'angry'
  | 'sad'
  | 'relaxed'
  | 'surprised'
  | 'aa'
  | 'ih'
  | 'ou'
  | 'ee'
  | 'oh'
  | 'blink'
  | 'blinkLeft'
  | 'blinkRight'
  | 'neutral';

export type ExpressionName = ExpressionPresetName | (string & {});

export interface BlinkOptions {
  minIntervalMs?: number;
  maxIntervalMs?: number;
  durationMs?: number;
  probability?: number;
  respectReducedMotion?: boolean;
}

export type AudioSource = AudioBuffer | MediaStream | HTMLAudioElement;

export interface LipSyncOptions {
  analyzer?: 'volume' | 'vowel';
  gain?: number;
  mouthShapes?: ExpressionName[];
  smoothing?: number;
  enabled?: boolean;
}

export interface LipSyncBinding {
  source: AudioSource;
  analyzer: 'volume' | 'vowel';
  gain: number;
  mouthShapes: ExpressionName[];
}

export type LookAtTarget =
  | null
  | 'pointer'
  | 'camera'
  | Object3D
  | Ref<Vector3 | null>
  | Vector3;

export type HumanoidBoneName =
  | 'hips'
  | 'spine'
  | 'chest'
  | 'upperChest'
  | 'neck'
  | 'head'
  | 'leftShoulder'
  | 'rightShoulder'
  | 'leftUpperArm'
  | 'rightUpperArm'
  | 'leftLowerArm'
  | 'rightLowerArm'
  | 'leftHand'
  | 'rightHand'
  | 'leftUpperLeg'
  | 'rightUpperLeg'
  | 'leftLowerLeg'
  | 'rightLowerLeg'
  | 'leftFoot'
  | 'rightFoot'
  | 'leftToes'
  | 'rightToes'
  | 'leftEye'
  | 'rightEye'
  | 'jaw'
  | (string & {});

export interface BoneTransform {
  position?: [number, number, number];
  rotation?: [number, number, number, number];
  scale?: [number, number, number];
}

export interface PlayOptions {
  loop?: boolean;
  fadeInMs?: number;
  timeScale?: number;
}

export type VrmAnimationSource = string | ArrayBuffer | AnimationClip;

export type MixamoAnimationSource = string | Blob | Group;

export interface RetargetMap {
  boneNameMap: Record<string, HumanoidBoneName>;
  preset?: 'mixamo' | 'auto' | 'manual';
}

export type CameraPreset = 'fullBody' | 'bustUp' | 'face' | 'free';

export interface VRMMetaUnified {
  title: string;
  author: string;
  version: string;
  thumbnail: string;
  allowFlags: AllowFlags;
}

export interface AllowFlags {
  allowedUserName: string;
  violentUsage: boolean;
  sexualUsage: boolean;
  commercialUsage: boolean;
  licenseUrl: string;
}

export interface VrmDevtoolsSnapshot {
  meta: VrmMetaSummary;
  bones: HumanoidBoneTree;
  expressions: Record<string, number>;
  animations: AnimationSummary;
  perf: PerfSample;
}

export interface VrmMetaSummary {
  title: string;
  author: string;
  thumbnail: string;
  version: string;
  allowedUserName: string;
}

export interface HumanoidBoneTree {
  root: HumanoidBoneNode | null;
}

export interface HumanoidBoneNode {
  name: string;
  position: [number, number, number];
  children: HumanoidBoneNode[];
}

export interface AnimationSummary {
  current: string | null;
  weights: Record<string, number>;
}

export interface PerfSample {
  frameMs: number;
  drawCalls: number;
  triangles: number;
}

export interface AnimationStateApi {
  mixer: AnimationMixer | null;
  actions: Map<string, AnimationAction>;
  current: string | null;
  timeScale: number;
}

export type LoaderPlugin = 'springBone' | 'nodeConstraint' | 'animation' | 'mtoon';
