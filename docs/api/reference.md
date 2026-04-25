# API リファレンス

`tres-vrm` が公開する **コンポーネント** と **composable** の仕様を定義する。すべての公開 API は ESM・TypeScript 型付きで配布する。

凡例:
- `MaybeRefOrGetter<T>` … `T | Ref<T> | () => T`（VueUse 互換）。
- すべての composable は **`(value, options?)`** の引数スタイル。
- すべての composable は `onScopeDispose` でリソース解放を行う。

## 1. 共通型

```ts
type LoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

type VrmSource = string | Blob | ArrayBuffer | File;

interface VrmOptions {
  autoLookAt?: boolean;        // 既定 true
  autoBlink?: boolean;         // 既定 true（reduced-motion 時は無効）
  springBone?: boolean;        // 既定 true
  nodeConstraint?: boolean;    // 既定 true
  mtoon?: MToonOptions;
  compat?: 'auto' | 'v0' | 'v1'; // 既定 'auto'
  onProgress?: (p: number) => void;
}

type VrmInstance = import('@pixiv/three-vrm').VRM;
```

エラー: 低レベルではすべて `throw` する。`useVrm` 等の上位 API は **`error: Ref<Error | null>`** と **`emit('error', e)`** で通知する。Vue の `errorCaptured` でも捕捉可能。

## 2. コンポーネント

### 2.1 `<TresVrm>`

VRM をシーンに追加するルートコンポーネント。子コンポーネントへ provide する。

#### Props

| 名前 | 型 | 既定 | 説明 |
|---|---|---|---|
| `src` | `VrmSource` | — | 必須。URL / Blob / ArrayBuffer / File |
| `position` | `[number, number, number] \| Vector3` | `[0,0,0]` | ルート位置 |
| `rotation` | `[number, number, number] \| Euler` | `[0,0,0]` | ルート回転 |
| `scale` | `number \| [number, number, number]` | `1` | スケール |
| `autoLookAt` | `boolean` | `true` | LookAt 自動更新 |
| `autoBlink` | `boolean` | `true` | 自動まばたき |
| `springBone` | `boolean` | `true` | SpringBone 自動更新 |
| `nodeConstraint` | `boolean` | `true` | NodeConstraint 自動更新 |
| `mtoon` | `MToonOptions` | — | MToon オプション |
| `compat` | `'auto'\|'v0'\|'v1'` | `'auto'` | 互換モード |
| `placeholderHeight` | `number \| string` | `0` | ハイドレーション前のプレースホルダ高さ |

#### Events

| 名前 | ペイロード | 説明 |
|---|---|---|
| `load` | `{ source: VrmSource }` | ロード開始 |
| `progress` | `number (0-1)` | ロード進捗 |
| `loaded` | `VrmInstance` | ロード完了 |
| `error` | `Error` | ロード失敗 |

#### v-model

| モディファイア | 型 | 説明 |
|---|---|---|
| `v-model:expression` | `Partial<Record<ExpressionName, number>>` | 表情値の双方向 |
| `v-model:lookAt` | `LookAtTarget` | 視線対象 |
| `v-model:pose` | `Partial<Record<HumanoidBoneName, BoneTransform>>` | Humanoid ポーズ |

#### Slots

| 名前 | Slot props | 説明 |
|---|---|---|
| default | `{ vrm: VrmInstance \| null, status: LoadStatus, progress: number, error: Error \| null }` | 子コンポーネントを配置する場 |
| `#loading` | `{ progress: number }` | ロード中に描画される代替 |
| `#error` | `{ error: Error, retry: () => void }` | エラー時に描画される代替 |

#### 例

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { TresCanvas } from '@tresjs/core';
import { TresVrm, TresVrmExpression, TresVrmLookAt } from 'tres-vrm';
const expression = ref({ happy: 1.0 });
</script>

<template>
  <TresCanvas>
    <TresPerspectiveCamera :position="[0, 1.4, 2]" />
    <TresVrm
      src="/avatar.vrm"
      v-model:expression="expression"
      @loaded="(vrm) => console.log(vrm.meta.title)"
    >
      <TresVrmLookAt target="pointer" />
      <template #loading="{ progress }">
        <TresMesh><TresPlaneGeometry /></TresMesh>
      </template>
    </TresVrm>
  </TresCanvas>
</template>
```

### 2.2 `<TresVrmDropzone>`

ドロップ領域。受け取った VRM ファイルを `<TresVrm>` の `src` として供給する。

| Props | 型 | 既定 | 説明 |
|---|---|---|---|
| `accept` | `string` | `.vrm` | 受け入れ拡張子 |
| `multiple` | `boolean` | `false` | 複数同時受け入れ |

| Events | ペイロード |
|---|---|
| `drop` | `File[]` |
| `error` | `Error` |

### 2.3 `<TresVrmExpression>`

```vue
<TresVrm src="/avatar.vrm">
  <TresVrmExpression name="happy" :value="0.6" />
</TresVrm>
```

| Props | 型 | 説明 |
|---|---|---|
| `name` | `MaybeRefOrGetter<ExpressionName>` | 表情キー |
| `value` | `MaybeRefOrGetter<number>` | 0.0–1.0 |

### 2.4 `<TresVrmLookAt>`

| Props | 型 | 既定 | 説明 |
|---|---|---|---|
| `target` | `MaybeRefOrGetter<LookAtTarget>` | `null` | 注視先 |
| `enabled` | `MaybeRefOrGetter<boolean>` | `true` | 有効化 |
| `rangeYawDeg` | `number` | `90` | 水平可動範囲 |
| `rangePitchDeg` | `number` | `45` | 垂直可動範囲 |

### 2.5 `<TresVrmAnimation>`

| Props | 型 | 既定 | 説明 |
|---|---|---|---|
| `src` | `VrmAnimationSource` | — | VRMA URL / ArrayBuffer / AnimationClip |
| `loop` | `boolean` | `true` | ループ再生 |
| `fadeInMs` | `number` | `200` | 直前クリップとのクロスフェード |
| `timeScale` | `number` | `1.0` | 再生倍速 |
| `paused` | `boolean` | `false` | 一時停止 |

| Events | ペイロード |
|---|---|
| `start` | `{ name: string }` |
| `loop` | `{ count: number }` |
| `finish` | `{ name: string }` |

### 2.6 `<TresVrmPose>`

| Props | 型 | 説明 |
|---|---|---|
| `pose` | `MaybeRefOrGetter<Partial<Record<HumanoidBoneName, BoneTransform>>>` | リアクティブなポーズ |

### 2.7 `<TresVrmCameraRig>`

| Props | 型 | 既定 | 説明 |
|---|---|---|---|
| `preset` | `MaybeRefOrGetter<CameraPreset>` | `'fullBody'` | プリセット |
| `transitionMs` | `number` | `300` | プリセット遷移補間 |
| `targetOffset` | `[number, number, number]` | `[0, 1.4, 0]` | 注視オフセット |

### 2.8 `<TresVrmOutline>`

| Props | 型 | 既定 | 説明 |
|---|---|---|---|
| `enabled` | `boolean` | `true` | アウトライン |
| `color` | `string \| Color` | `'#000'` | 線色 |
| `width` | `number` | `0.003` | 線幅 |

### 2.9 `<TresVrmInspector>`（dev）

| Props | 型 | 既定 | 説明 |
|---|---|---|---|
| `enabled` | `boolean` | `import.meta.env.DEV` | 表示制御 |
| `panel` | `'right' \| 'left' \| 'floating'` | `'right'` | 配置 |

セクション: **Meta**（タイトル/作者/許諾）、**Expressions**（スライダで編集可）、**Bones**（Humanoid ボーン階層を再帰表示。各ノードは ▾/▸ で折りたたみ可）。

### 2.10 `<TresVrmGround>`

`<TresVrm>` の下に置く床と影の簡易プリセット。`<TresCanvas>` 内であれば `<TresVrm>` の外でも利用可能。

| Props | 型 | 既定 | 説明 |
|---|---|---|---|
| `size` | `number` | `4` | 床のサイズ（メートル） |
| `shadow` | `boolean` | `true` | 影を受ける |
| `color` | `string \| Color` | `'#1a1a1a'` | 床色 |
| `opacity` | `number` | `0.6` | 不透明度 |

## 3. Composable

### 3.1 `useVrm(source, options?)`

```ts
function useVrm(
  source: MaybeRefOrGetter<VrmSource>,
  options?: VrmOptions,
): {
  vrm: Ref<VrmInstance | null>;
  status: Ref<LoadStatus>;
  progress: Ref<number>;
  error: Ref<Error | null>;
  reload: () => Promise<void>;
  dispose: () => void;
};
```

### 3.2 `useVrmLoader(options?)`

```ts
function useVrmLoader(options?: { plugins?: 'all' | LoaderPlugin[] }):
  Promise<{ loader: GLTFLoader }>;
```

Optional plugin (springbone / nodeConstraint / animation / mtoon) は dynamic import で読み込むため Promise を返す。利用側は必ず `await` する。`useVrmLoaderAsync` は同名のエイリアスとして公開する。

### 3.3 `useVrmMeta(vrm)`

```ts
function useVrmMeta(vrm: MaybeRefOrGetter<VrmInstance | null>):
  Ref<VRMMetaUnified | null>;
```

### 3.4 `useExpression(vrm, options?)`

```ts
function useExpression(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
  options?: { presets?: ExpressionName[] },
): {
  values: Map<ExpressionName, Ref<number>>;
  set: (name: ExpressionName, value: number) => void;
  setMany: (map: Partial<Record<ExpressionName, number>>) => void;
  reset: () => void;
};
```

### 3.5 `useBlink(vrm, options?)`

```ts
interface BlinkOptions {
  minIntervalMs?: number;        // 既定 2000
  maxIntervalMs?: number;        // 既定 6000
  durationMs?: number;           // 既定 120
  probability?: number;          // 既定 1.0
  respectReducedMotion?: boolean;// 既定 true
  enabled?: MaybeRefOrGetter<boolean>;
}
function useBlink(vrm, options?: BlinkOptions): {
  enabled: Ref<boolean>;
  blinkOnce: () => void;
};
```

### 3.6 `useLipSync(vrm, source, options?)`

```ts
type AudioSource = AudioBuffer | MediaStream | HTMLAudioElement;
interface LipSyncOptions {
  analyzer?: 'volume' | 'vowel'; // 既定 'volume'
  gain?: number;                  // 既定 1.0
  mouthShapes?: ExpressionName[];// 既定 ['aa','ih','ou','ee','oh']
  smoothing?: number;             // 既定 0.6
  enabled?: MaybeRefOrGetter<boolean>;
}
function useLipSync(vrm, source: MaybeRefOrGetter<AudioSource>, options?: LipSyncOptions): {
  enabled: Ref<boolean>;
  level: Ref<number>;
  start: () => void;
  stop: () => void;
};
```

### 3.7 `useLookAt(vrm, target, options?)`

```ts
type LookAtTarget = null | 'pointer' | 'camera' | Object3D | Ref<Vector3>;
function useLookAt(vrm, target: MaybeRefOrGetter<LookAtTarget>, options?: {
  rangeYawDeg?: number;
  rangePitchDeg?: number;
  enabled?: MaybeRefOrGetter<boolean>;
}): {
  enabled: Ref<boolean>;
};
```

### 3.8 `useFirstPerson(vrm)`

```ts
function useFirstPerson(vrm): {
  active: Ref<boolean>;
  camera: Ref<Camera | null>;
  enter: () => void;
  exit: () => void;
  bindCamera: (camera: Camera | null) => void;
};
```

`bindCamera` で対象カメラを束ね、`enter` で `firstPersonOnly` レイヤ (= 9) を enable・`thirdPersonOnly` レイヤ (= 10) を disable に切り替える。`exit` は逆。`firstPerson.setup()` は初回 `enter` 時に一度だけ呼ぶ。`vrm` が差し替わった場合は次回 `enter` で再 setup される。

### 3.9 `useHumanoid(vrm)`

```ts
function useHumanoid(vrm): {
  setPose: (pose: Partial<Record<HumanoidBoneName, BoneTransform>>) => void;
  getPose: () => Record<HumanoidBoneName, BoneTransform>;
  resetPose: () => void;
};
```

### 3.10 `useRetarget(options)`

```ts
function useRetarget(options: {
  preset?: 'mixamo' | 'auto' | 'manual';
  boneNameMap?: Record<string, HumanoidBoneName>;
}): {
  retarget: (clip: AnimationClip, source: Object3D) => AnimationClip;
};
```

### 3.11 `useVrmAnimation(vrm, source, options?)`

```ts
function useVrmAnimation(vrm, source: MaybeRefOrGetter<VrmAnimationSource>, options?: {
  loop?: boolean;
  autoplay?: boolean;
  fadeInMs?: number;
  timeScale?: MaybeRefOrGetter<number>;
}): {
  current: Ref<string | null>;
  play: (opts?: PlayOptions) => Promise<void>;
  crossfade: (to: VrmAnimationSource, durationMs: number) => Promise<void>;
  pause: () => void;
  stop: () => void;
};
```

### 3.12 `useMixamoAnimation(vrm, source, options?)`

```ts
function useMixamoAnimation(vrm, source: MaybeRefOrGetter<MixamoAnimationSource>, options?: {
  boneNameMap?: Record<string, HumanoidBoneName>;
  autoplay?: boolean;
  loop?: boolean;
}): {
  play: () => Promise<void>;
  pause: () => void;
  stop: () => void;
};
```

### 3.13 `useAnimationMixer(vrm)`

```ts
function useAnimationMixer(vrm): {
  mixer: Ref<AnimationMixer | null>;
  actions: Map<string, AnimationAction>;
};
```

### 3.14 `useIdle(vrm, preset?)`

```ts
function useIdle(vrm, preset?: 'breath' | 'sway' | 'natural'): {
  enabled: Ref<boolean>;
};
```

### 3.15 `useSpringBone(vrm)`

```ts
function useSpringBone(vrm): {
  enabled: Ref<boolean>;
  stiffness: Ref<number>;
  drag: Ref<number>;
  gravityDir: Ref<Vector3>;
  gravityPower: Ref<number>;
  collidersEnabled: Ref<boolean>;
};
```

### 3.16 `useNodeConstraint(vrm)`

```ts
function useNodeConstraint(vrm): {
  aimEnabled: Ref<boolean>;
  rollEnabled: Ref<boolean>;
  rotationEnabled: Ref<boolean>;
};
```

### 3.17 `useMToon(vrm)`

```ts
function useMToon(vrm): {
  outline: Ref<boolean>;
  outlineColor: Ref<Color>;
  outlineWidth: Ref<number>;
  shadingShift: Ref<number>;
  rimColor: Ref<Color>;
};
```

### 3.18 `useCameraRig(vrm, preset?, options?)`

```ts
function useCameraRig(vrm, preset?: MaybeRefOrGetter<CameraPreset>, options?: {
  transitionMs?: number;
  targetOffset?: [number, number, number];
}): {
  preset: Ref<CameraPreset>;
  setPreset: (preset: CameraPreset) => void;
};
```

### 3.19 `useVrmDevtools(vrm)`

```ts
function useVrmDevtools(vrm): {
  snapshot: Ref<VrmDevtoolsSnapshot>;
};
```

### 3.20 `useVrmContext()`

`<TresVrm>` の **子側**から `vrm` と各 state にアクセスするためのヘルパ。`<TresVrm>` の外で呼ぶと `E_VRM_NO_CONTEXT` を throw する。

```ts
function useVrmContext(): {
  vrm: Ref<VrmInstance | null>;
  status: Ref<LoadStatus>;
  progress: Ref<number>;
  error: Ref<Error | null>;
};
```

### 3.21 `useVrmAsset(path)`（Nuxt 限定）

`tres-vrm/nuxt` で公開する Nuxt 専用 composable。`public/` 配下の VRM/VRMA/FBX を型付きで参照する。`baseURL` 解決と `routeRules` のキャッシュ既定値が連携する。

```ts
// 'tres-vrm/nuxt/runtime' から auto-import
function useVrmAsset(path: `/${string}.${'vrm' | 'vrma' | 'fbx' | 'glb'}`): {
  url: string;
};
```

## 4. ロード/エラーフロー

```mermaid
sequenceDiagram
  autonumber
  participant App
  participant Comp as <TresVrm>
  participant H as useVrm
  participant L as Loader
  App->>Comp: src="/avatar.vrm"
  Comp->>Comp: emit('load', {source})
  Comp->>H: useVrm(src)
  H->>L: load(url, onProgress)
  L-->>H: progress
  H-->>Comp: progress.value=p
  Comp-->>App: emit('progress', p)
  alt success
    L-->>H: vrm
    H-->>Comp: vrm.value=vrm; status='loaded'
    Comp-->>App: emit('loaded', vrm)
  else failure
    L-->>H: throw e
    H-->>Comp: error.value=e; status='error'
    Comp-->>App: emit('error', e)
    Note over App,Comp: errorCaptured でも捕捉可
  end
```

## 5. プラグイン方式（応用）

カスタム機能を増やしたいユーザー向けに、VRM プラグインを追加するヘルパを提供する。

```ts
function defineVrmExtension<TName extends string, TApi>(name: TName, factory: (vrm: VrmInstance) => TApi):
  Extension<TName, TApi>;

// 利用側:
const myFx = defineVrmExtension('myFx', (vrm) => ({ pulse: () => {/* ... */} }));
const { vrm } = useVrm('/avatar.vrm');
const fx = useVrmExtension(vrm, myFx);
fx.value?.pulse();
```

## 6. 公開する型一覧（抜粋）

```ts
export type {
  LoadStatus, VrmSource, VrmOptions, VrmInstance,
  ExpressionName, ExpressionState, BlinkOptions, LipSyncOptions, AudioSource,
  LookAtTarget, LookAtState, FirstPersonState,
  HumanoidBoneName, BoneTransform, AnimationState, PlayOptions,
  VrmAnimationSource, MixamoAnimationSource, RetargetMap,
  SpringBoneState, NodeConstraintState, MToonState, MToonOptions,
  CameraPreset, CameraRigState,
  VRMMetaUnified, AllowFlags,
  VrmDevtoolsSnapshot,
};
```

## 改訂履歴

| 版 | 日付 | 変更内容 | 変更理由 |
|---|------|---------|---------|
| 1.0 | 2026-04-25 | 初版作成 | — |
| 1.1 | 2026-04-25 | `<TresVrmGround>` / `useVrmContext` / `useVrmAsset` を追補 | 整合性チェックで他ドキュメントとの差分を検出 |
| 1.2 | 2026-04-25 | `useFirstPerson` に `camera` / `bindCamera` を追補 | レイヤ切替に必要なカメラ束ね API を実装で追加 |
| 1.3 | 2026-04-25 | `useVrmLoader` を `Promise` 包みに変更 | optional plugin が dynamic import 経由のため同期返却が原理的に不可能 |
