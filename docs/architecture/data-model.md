# データモデル / 型設計

`tres-vrm` はサーバー DB を持たないブラウザライブラリのため、本書では **ER 図の代わりに「VRM ランタイム型」と「リアクティブ状態モデル」のクラス関係** を Mermaid のクラス図で示す。

## 1. 全体俯瞰

```mermaid
classDiagram
  direction LR

  class VrmContext {
    +Ref~VRM | null~ vrm
    +Ref~LoadStatus~ status
    +Ref~number~ progress
    +Ref~Error | null~ error
    +VrmOptions options
  }

  class VRM {
    +Group scene
    +VRMHumanoid humanoid
    +VRMExpressionManager expressionManager
    +VRMLookAt lookAt
    +VRMFirstPerson firstPerson
    +VRMMeta meta
    +VRMSpringBoneManager? springBoneManager
    +VRMNodeConstraintManager? nodeConstraintManager
    +update(delta: number): void
  }

  class ExpressionState {
    +Map~string, Ref~number~~ values
    +BlinkOptions? blink
    +LipSyncBinding? lipSync
  }

  class LookAtState {
    +Ref~LookAtTarget~ target
    +Ref~boolean~ enabled
  }

  class AnimationState {
    +AnimationMixer mixer
    +Map~string, AnimationAction~ actions
    +Ref~string | null~ current
    +Ref~number~ timeScale
  }

  class SpringBoneState {
    +Ref~boolean~ enabled
    +Ref~number~ stiffness
    +Ref~Vector3~ gravityDir
    +Ref~number~ gravityPower
  }

  class CameraRigState {
    +Ref~CameraPreset~ preset
    +Ref~number~ transitionMs
  }

  class VrmCache {
    +LRUMap~string, Promise~VRM~~ entries
    +number max
    +get(key: string): Promise~VRM~ | null
    +set(key: string, value: Promise~VRM~)
  }

  VrmContext --> VRM : holds
  VrmContext --> ExpressionState : exposes
  VrmContext --> LookAtState : exposes
  VrmContext --> AnimationState : exposes
  VrmContext --> SpringBoneState : exposes
  VrmContext --> CameraRigState : exposes
  VrmCache ..> VRM : caches
```

## 2. ロードステータス

```mermaid
classDiagram
  class LoadStatus {
    <<enumeration>>
    idle
    loading
    loaded
    error
  }
  class VrmSource {
    <<union>>
    string  // URL
    Blob
    ArrayBuffer
    File
  }
  class VrmOptions {
    +boolean autoLookAt
    +boolean autoBlink
    +boolean springBone
    +boolean nodeConstraint
    +MToonOptions? mtoon
    +'auto'|'v0'|'v1' compat
    +(progress: number) => void onProgress
  }
  VrmContext --> LoadStatus
  VrmContext --> VrmOptions
```

## 3. 表情モデル

```mermaid
classDiagram
  direction LR
  class ExpressionState {
    +Map~ExpressionName, Ref~number~~ values
    +BlinkOptions? blink
    +LipSyncBinding? lipSync
    +set(name: ExpressionName, value: number): void
    +setMany(map: Partial~Record~ExpressionName, number~~): void
    +reset(): void
  }
  class ExpressionName {
    <<union>>
    'happy'
    'angry'
    'sad'
    'relaxed'
    'surprised'
    'aa'
    'ih'
    'ou'
    'ee'
    'oh'
    'blink'
    'blinkLeft'
    'blinkRight'
    'neutral'
    string  // custom keys
  }
  class BlinkOptions {
    +number minIntervalMs
    +number maxIntervalMs
    +number durationMs
    +number probability
    +boolean respectReducedMotion
  }
  class LipSyncBinding {
    +AudioSource source
    +'volume' | 'vowel' analyzer
    +number gain
    +ExpressionName[] mouthShapes
  }
  class AudioSource {
    <<union>>
    AudioBuffer
    MediaStream
    HTMLAudioElement
  }
  ExpressionState --> ExpressionName
  ExpressionState --> BlinkOptions
  ExpressionState --> LipSyncBinding
  LipSyncBinding --> AudioSource
```

## 4. LookAt / FirstPerson モデル

```mermaid
classDiagram
  class LookAtTarget {
    <<union>>
    null
    'pointer'
    'camera'
    Object3D
    Ref~Vector3~
  }
  class LookAtState {
    +Ref~LookAtTarget~ target
    +Ref~boolean~ enabled
    +Ref~number~ rangeYawDeg
    +Ref~number~ rangePitchDeg
  }
  class FirstPersonState {
    +Ref~boolean~ active
    +Ref~Camera | null~ camera
  }
  LookAtState --> LookAtTarget
```

## 5. アニメーションモデル

```mermaid
classDiagram
  direction LR
  class AnimationState {
    +AnimationMixer mixer
    +Map~string, AnimationAction~ actions
    +Ref~string | null~ current
    +Ref~number~ timeScale
    +play(name: string, opts?: PlayOptions): Promise~void~
    +crossfade(to: string, durationMs: number): Promise~void~
    +pause(): void
    +stop(): void
  }
  class PlayOptions {
    +boolean loop
    +number fadeInMs
    +THREE.LoopMode mode
  }
  class VrmAnimationSource {
    <<union>>
    string  // VRMA URL
    ArrayBuffer
    AnimationClip
  }
  class MixamoAnimationSource {
    <<union>>
    string  // FBX or glTF URL
    Blob
    Group  // 既ロード済 FBX
  }
  class RetargetMap {
    +Record~string, string~ boneNameMap
    +'mixamo'|'auto'|'manual' preset
  }
  AnimationState --> PlayOptions
  AnimationState --> VrmAnimationSource
  AnimationState --> MixamoAnimationSource
  AnimationState --> RetargetMap
```

## 6. SpringBone / NodeConstraint / MToon モデル

```mermaid
classDiagram
  class SpringBoneState {
    +Ref~boolean~ enabled
    +Ref~number~ stiffness
    +Ref~number~ drag
    +Ref~Vector3~ gravityDir
    +Ref~number~ gravityPower
    +Ref~boolean~ collidersEnabled
  }
  class NodeConstraintState {
    +Ref~boolean~ aimEnabled
    +Ref~boolean~ rollEnabled
    +Ref~boolean~ rotationEnabled
  }
  class MToonState {
    +Ref~boolean~ outline
    +Ref~Color~ outlineColor
    +Ref~number~ outlineWidth
    +Ref~number~ shadingShift
    +Ref~Color~ rimColor
  }
```

## 7. カメラ / シーン補助モデル

```mermaid
classDiagram
  class CameraPreset {
    <<union>>
    'fullBody'
    'bustUp'
    'face'
    'free'
  }
  class CameraRigState {
    +Ref~CameraPreset~ preset
    +Ref~number~ transitionMs
    +Ref~Vector3~ targetOffset
    +setPreset(preset: CameraPreset): void
  }
  CameraRigState --> CameraPreset
```

## 8. Devtools 用ビューモデル

```mermaid
classDiagram
  class VrmDevtoolsSnapshot {
    +VrmMetaSummary meta
    +HumanoidBoneTree bones
    +ExpressionMap expressions
    +AnimationSummary animations
    +PerfSample perf
  }
  class VrmMetaSummary {
    +string title
    +string author
    +string thumbnail
    +string version
    +string allowedUserName
  }
  class HumanoidBoneTree {
    +Node root
  }
  class ExpressionMap {
    +Record~string, number~ values
  }
  class AnimationSummary {
    +string current
    +Record~string, number~ weights
  }
  class PerfSample {
    +number frameMs
    +number drawCalls
    +number triangles
  }
  VrmDevtoolsSnapshot --> VrmMetaSummary
  VrmDevtoolsSnapshot --> HumanoidBoneTree
  VrmDevtoolsSnapshot --> ExpressionMap
  VrmDevtoolsSnapshot --> AnimationSummary
  VrmDevtoolsSnapshot --> PerfSample
```

## 9. Provide / Inject キー

| キー | 型 | 提供者 | 利用者 |
|---|---|---|---|
| `VrmInjectionKey` | `Ref<VRM \| null>` | `<TresVrm>` | 子コンポーネント全般 |
| `VrmContextKey` | `VrmContext` | `<TresVrm>` | `useVrmContext()` |
| `ExpressionStateKey` | `ExpressionState` | `<TresVrm>` | `<TresVrmExpression>`, `useExpression` |
| `LookAtStateKey` | `LookAtState` | `<TresVrm>` | `<TresVrmLookAt>`, `useLookAt` |
| `AnimationStateKey` | `AnimationState` | `<TresVrm>` | `<TresVrmAnimation>`, `useVrmAnimation` |
| `SpringBoneStateKey` | `SpringBoneState` | `<TresVrm>` | `useSpringBone` |

> Provide は **`<TresVrm>` 1 つにつき 1 セット**。複数アバターを同一シーンに置く場合は、それぞれの `<TresVrm>` がローカル context を提供する。

## 10. 互換レイヤ（VRM 0.x ↔ 1.0）

```mermaid
classDiagram
  class CompatNormalizer {
    +normalize(vrm: VRM): VRM
    -mapExpressionNamesV0toV1(): void
    -fixCoordSystem(): void
    -mapMetaV0toV1(): void
  }
  class VRMMetaUnified {
    +string title
    +string author
    +string version
    +string thumbnail
    +AllowFlags allowFlags
  }
  class AllowFlags {
    +boolean allowedUserName
    +boolean violentUsage
    +boolean sexualUsage
    +boolean commercialUsage
    +string licenseUrl
  }
  CompatNormalizer ..> VRM : transforms
  VRM --> VRMMetaUnified
```

## 11. キャッシュモデル

```mermaid
classDiagram
  class VrmCache {
    +number max
    +get(key: string): Promise~VRM~ | null
    +set(key: string, value: Promise~VRM~): void
    +delete(key: string): void
    +clear(): void
  }
  class CacheKey {
    <<rule>>
    URL: 文字列そのまま
    Blob/File: 生成しない（参照消失で GC）
    ArrayBuffer: ハッシュ計算なしで都度ロード
  }
```

## 改訂履歴

| 版 | 日付 | 変更内容 | 変更理由 |
|---|------|---------|---------|
| 1.0 | 2026-04-25 | 初版作成 | — |
