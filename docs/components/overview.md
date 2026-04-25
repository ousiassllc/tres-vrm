# コンポーネント設計

`<TresVrm>` を中心としたコンポーネントツリー、責務分割、provide/inject 通信、composable との分業方針を定義する。

## 1. 設計原則

1. **Compound Component**: VRM 機能を表すコンポーネント (`<TresVrm*>`) は **`<TresVrm>` の子として配置** することを正規パターンとする。親が provide した状態を子が inject して操作する。
2. **コンポーネントは composable の薄いラッパ**: テンプレート側で `defineProps` → `useXxx` を呼び、Props/Slots/Events を整理するだけにとどめる。重要なロジックはすべて composable 側に置く。
3. **`useLoop` は `<TresVrm>` で 1 回だけ登録**: 子はループに直接購読せず、親に「やるべき事」を登録する。
4. **両 API 提供**: 同じ機能はコンポーネントと composable の両方で操作できる。コンポーネントは「テンプレートで書きたい層」、composable は「`<script setup>` で動的に組みたい層」が使う。
5. **TresJS の流儀を尊重**: `useTresContext` で scene/camera/renderer/clock を取得し、独自に new しない。

## 2. コンポーネント階層

```mermaid
graph TD
  Canvas[TresCanvas]
  Vrm[<TresVrm>]
  Drop[<TresVrmDropzone>]
  Expr[<TresVrmExpression>]
  Pose[<TresVrmPose>]
  Look[<TresVrmLookAt>]
  Anim[<TresVrmAnimation>]
  Cam[<TresVrmCameraRig>]
  Out[<TresVrmOutline>]
  Insp[<TresVrmInspector>]
  Ground[<TresVrmGround>]

  Canvas --> Vrm
  Drop --> Vrm
  Vrm --> Expr
  Vrm --> Pose
  Vrm --> Look
  Vrm --> Anim
  Vrm --> Cam
  Vrm --> Out
  Vrm --> Insp
  Canvas --> Ground
```

> `<TresVrmDropzone>` は **DOM 側のラッパ**（ドロップ受付）であり、`<TresCanvas>` の **外側** で `<TresVrm>` の `src` をリアクティブに切り替える役割を担う。

## 3. 各コンポーネントの責務

| コンポーネント | 責務 | provide | inject | 委譲する composable |
|---|---|---|---|---|
| `<TresVrm>` | ロード、リソース管理、`useLoop` 登録、provide ハブ | `VrmContextKey`, `ExpressionStateKey`, `LookAtStateKey`, `AnimationStateKey`, `SpringBoneStateKey` | `useTresContext` | `useVrm`, `useExpression`, `useLookAt`, `useSpringBone`, `useNodeConstraint`, `useMToon`, `useAnimationMixer`, `useBlink` |
| `<TresVrmDropzone>` | DOM ドロップ受付、`File` をイベントで通知 | — | — | — |
| `<TresVrmExpression>` | 単一表情の宣言的バインド | — | `ExpressionStateKey` | （直接 inject から書き込み） |
| `<TresVrmPose>` | Humanoid ポーズ適用 | — | `VrmContextKey` | `useHumanoid` |
| `<TresVrmLookAt>` | 視線対象の宣言 | — | `LookAtStateKey` | `useLookAt` |
| `<TresVrmAnimation>` | VRMA 再生・クロスフェード | — | `VrmContextKey`, `AnimationStateKey` | `useVrmAnimation` |
| `<TresVrmCameraRig>` | プリセット構図への補間 | — | `VrmContextKey`, `useTresContext` | `useCameraRig` |
| `<TresVrmOutline>` | MToon アウトラインの ON/OFF | — | `VrmContextKey` | `useMToon` |
| `<TresVrmInspector>` | dev 用 GUI（dat.gui 等） | — | すべての Key | `useVrmDevtools` |
| `<TresVrmGround>` | 床と影の簡易プリセット | — | `useTresContext` | — |

## 4. provide/inject の流れ

```mermaid
sequenceDiagram
  autonumber
  participant V as <TresVrm>
  participant E as <TresVrmExpression>
  participant L as <TresVrmLookAt>
  participant A as <TresVrmAnimation>

  V->>V: useVrm() で vrm を取得
  V->>V: useExpression(vrm), useLookAt(vrm), useAnimationMixer(vrm)
  V->>V: provide(VrmContextKey, ctx)
  V->>V: provide(ExpressionStateKey, exprState)
  V->>V: provide(LookAtStateKey, lookAtState)
  V->>V: provide(AnimationStateKey, animState)
  par 子はそれぞれ inject
    E->>V: inject(ExpressionStateKey)
    L->>V: inject(LookAtStateKey)
    A->>V: inject(AnimationStateKey)
  end
  E->>E: watch(value) → exprState.set(name, value)
  L->>L: watch(target) → lookAtState.target = target
  A->>A: watch(src) → animState.crossfade(src)
```

## 5. ライフサイクル

### 5.1 マウント順序

```mermaid
sequenceDiagram
  autonumber
  participant V as <TresVrm> setup
  participant U as useVrm
  participant Loop as useLoop
  V->>U: load(src)
  U-->>V: vrm (Promise)
  V->>V: provide すべてのキー
  V->>Loop: register(onLoop)
  Note right of V: onMounted の後、子のテンプレートが挿入される
  V->>V: 子コンポーネントが inject して watch を張る
```

### 5.2 アンマウント

`<TresVrm>` の `onScopeDispose` で:

1. `useLoop` のコールバック解除。
2. `vrm.scene` をシーンから外す。
3. ジオメトリ・マテリアル・テクスチャを `dispose`。
4. SpringBone / NodeConstraint manager を null へ。
5. キャッシュ参照は LRU の policy 次第（明示 `dispose` で消すか、保持か）。

子コンポーネントは独自に解放するべき外部リソース（オーディオストリームなど）のみを `onScopeDispose` で行う。

## 6. Slot 設計

### 6.1 `<TresVrm>` の slots

```vue
<TresVrm src="/avatar.vrm">
  <!-- default slot: VRM の子コンポーネント群 -->
  <TresVrmExpression name="happy" :value="0.6" />
  <TresVrmLookAt target="pointer" />

  <!-- 名前付きslot: VRMロード状態に応じた DOM/シーン代替表示 -->
  <template #loading="{ progress }">
    <TresMesh :scale="progress"><TresPlaneGeometry /></TresMesh>
  </template>
  <template #error="{ error, retry }">
    <TresMesh @click="retry"><TresBoxGeometry /></TresMesh>
  </template>
</TresVrm>
```

### 6.2 Slot props の凍結ルール

slot props は **読み取り専用** として渡す。書き込みは v-model か Events 経由で行う。これにより slot から直接破壊的な操作を行うコードを排除する。

## 7. 命名規約

| 区分 | 接頭辞 | 例 |
|---|---|---|
| コンポーネント | `Tres` + `Vrm` | `TresVrm`, `TresVrmExpression`, `TresVrmAnimation` |
| Composable | `use` + `Vrm`?  + 機能名 | `useVrm`, `useExpression`, `useLookAt`, `useVrmAnimation` |
| 型 | パスカルケース | `VrmOptions`, `LookAtTarget`, `ExpressionName` |
| Provide キー | `<Domain>StateKey` / `VrmContextKey` | `ExpressionStateKey` |
| Event | 小文字単語 / 名詞 | `load`, `loaded`, `progress`, `error` |

## 8. テスト戦略との対応

- 各コンポーネントは **入力 (Props/Slots) → 出力 (Events / シーン副作用)** の単位でテスト可能になるよう設計する。
- composable はコンポーネントに依存しないため、`bun:test` で単体テストする。
- コンポーネントは `@vue/test-utils` + `happy-dom` でマウントテスト、シーンへの追加は **Three.js のシーンモック** を使う（実 WebGL を起動しない）。
- 視覚回帰は Playwright + 実 WebGL のスモークテストに集中させる。

## 9. アンチパターン

| やってはいけないこと | 理由 |
|---|---|
| 子コンポーネントが `useLoop` に追加で購読する | フレームコスト二重化、登録解除漏れ |
| コンポーネントから直接 Three オブジェクトを new | TresJS context の管理外になり、SSR でも壊れる |
| 同じ provide キーを子で再 provide する | Compound の親子関係を超えて参照が混線 |
| Props を直接 mutate して双方向化する | v-model の流儀から外れる。expression/lookAt/pose は v-model で表現する |

## 改訂履歴

| 版 | 日付 | 変更内容 | 変更理由 |
|---|------|---------|---------|
| 1.0 | 2026-04-25 | 初版作成 | — |
