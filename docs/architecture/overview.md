# アーキテクチャ概要

`tres-vrm` の全体構成、レイヤー、依存関係、SSR の取り扱い、ビルド戦略を記す。

## 1. 全体像

`tres-vrm` は **TresJS のシーン管理（TresContext）** と **`@pixiv/three-vrm` の VRM ランタイム** を橋渡しする薄い Vue ライブラリである。VRM の機能（表情、視線、SpringBone、VRMA、MToon 等）ごとに **Vue コンポーネント** と **composable** の両 API を提供する。

```mermaid
graph TD
  subgraph Host["Host App (Vue/Nuxt)"]
    A1["Page / Layout / Component"]
  end

  subgraph TresVrm["tres-vrm"]
    direction TB
    M["Nuxt module<br/>(auto-import / Devtools / assets)"]
    C["Vue Components<br/>&lt;TresVrm&gt; / &lt;TresVrmExpression&gt; / ..."]
    H["Composables<br/>useVrm / useExpression / useLookAt / ..."]
    Compat["Compat Layer<br/>(VRM 0.x ↔ 1.0 表面 API 統一)"]
    DT["Devtools Bridge"]
  end

  subgraph Tres["TresJS"]
    Ctx["TresContext<br/>(scene / camera / renderer / clock)"]
    Loop["useLoop"]
  end

  subgraph Three["@pixiv/three-vrm + three"]
    VRM["VRMLoaderPlugin / VRM"]
    SB["VRMSpringBoneLoaderPlugin"]
    AN["VRMAnimationLoaderPlugin"]
    NC["VRMNodeConstraintLoaderPlugin"]
    MT["MToonMaterialLoaderPlugin"]
  end

  A1 --> C
  A1 --> H
  A1 -.uses.-> M
  C --> H
  C --> Ctx
  H --> Ctx
  H --> Loop
  H --> Compat
  Compat --> VRM
  H --> VRM
  H --> SB
  H --> AN
  H --> NC
  H --> MT
  M --> C
  M --> H
  M --> DT
  DT --> H
```

## 2. レイヤー構成

外側に行くほどフレームワーク依存度が高い。

| レイヤー | 役割 | 依存先 |
|---|---|---|
| **Compat** | VRM 0.x / 1.0 の表面差を吸収し、`@pixiv/three-vrm` の VRM をそのまま返す | `@pixiv/three-vrm` |
| **Composables** | Vue 3 のリアクティブ API でロード/制御を提供。TresContext から scene/clock を借りる | TresJS, Vue, Compat |
| **Components** | Composables を `<template>` で薄くラップした宣言的 API | Composables, TresJS |
| **Devtools / Module** | Nuxt module、Vue/Nuxt Devtools 連携、アセット設定 | Components, Composables |

ライブラリ自身は **TresJS の仕組みに完全に乗る**。レンダリング・アニメーションループは `useLoop` を借り、シーン/カメラ/レンダラは `useTresContext` から取得する。`@pixiv/three-vrm` は **peer dependency** として透過に公開し、`vrm` インスタンスはそのまま型ごと利用者へ渡す。

## 3. ディレクトリ構成（`src/`）

ソースは **「種類別 (`components/` と `composables/`) で分けた上で、その内側を機能ドメインで分ける」** 二段階構成。配布側ではドメインごとの **deep import エントリ** を集約して提供する（後述）。

```text
src/
├─ components/
│  ├─ core/          # TresVrm.vue, TresVrmDropzone.vue
│  ├─ humanoid/      # TresVrmPose.vue
│  ├─ expression/    # TresVrmExpression.vue
│  ├─ lookat/        # TresVrmLookAt.vue
│  ├─ animation/     # TresVrmAnimation.vue
│  ├─ camera/        # TresVrmCameraRig.vue
│  ├─ mtoon/         # TresVrmOutline.vue
│  └─ devtools/      # TresVrmInspector.vue
├─ composables/
│  ├─ core/          # useVrm.ts, useVrmLoader.ts, useVrmMeta.ts
│  ├─ humanoid/      # useHumanoid.ts, useRetarget.ts
│  ├─ expression/    # useExpression.ts, useBlink.ts, useLipSync.ts
│  ├─ lookat/        # useLookAt.ts, useFirstPerson.ts
│  ├─ animation/     # useVrmAnimation.ts, useMixamoAnimation.ts, useAnimationMixer.ts, useIdle.ts
│  ├─ springbone/    # useSpringBone.ts
│  ├─ constraint/    # useNodeConstraint.ts
│  ├─ mtoon/         # useMToon.ts
│  ├─ camera/        # useCameraRig.ts
│  └─ devtools/      # useVrmDevtools.ts
├─ compat/           # VRM 0.x ↔ 1.0 互換レイヤ
├─ context/          # vrm 専用の provide/inject ヘルパ
├─ utils/            # 純粋関数群
├─ module/           # Nuxt module
└─ index.ts          # 既定の barrel
```

### 3.1 配布エントリ（`exports` マップ）

ソースが種類別に分かれていても、配布は **ドメイン別 deep import** で並べる：

| 配布パス | 集約元 |
|---|---|
| `tres-vrm` | 全コンポーネント + 全 composable のバレル |
| `tres-vrm/core` | `components/core/*` + `composables/core/*` |
| `tres-vrm/humanoid` | `components/humanoid/*` + `composables/humanoid/*` |
| `tres-vrm/expression` | `components/expression/*` + `composables/expression/*` |
| `tres-vrm/lookat` | `components/lookat/*` + `composables/lookat/*` |
| `tres-vrm/animation` | `components/animation/*` + `composables/animation/*` |
| `tres-vrm/springbone` | `composables/springbone/*` |
| `tres-vrm/constraint` | `composables/constraint/*` |
| `tres-vrm/mtoon` | `components/mtoon/*` + `composables/mtoon/*` |
| `tres-vrm/camera` | `components/camera/*` + `composables/camera/*` |
| `tres-vrm/devtools` | `components/devtools/*` + `composables/devtools/*` |
| `tres-vrm/compat` | `compat/*` |
| `tres-vrm/nuxt` | `module/index.ts`（Nuxt module 本体） |

各ドメインに **`index.ts`（集約用）** を `dist/` に出すビルドスクリプトを置く。型 (`d.ts`) も同様に分割する。

## 4. ランタイム協調モデル

### 4.1 VRM ロードシーケンス

```mermaid
sequenceDiagram
  autonumber
  participant App
  participant TresVrm as <TresVrm>
  participant useVrm
  participant Compat
  participant Loader as GLTFLoader+Plugins
  participant Ctx as TresContext

  App->>TresVrm: src="/avatar.vrm"
  TresVrm->>useVrm: 引数を渡す
  useVrm->>Loader: register(VRMLoaderPlugin, SpringBone, NodeConstraint, Animation, MToon)
  useVrm->>Loader: load(url|blob|file)
  Loader-->>useVrm: gltf.userData.vrm
  useVrm->>Compat: normalize(vrm)
  Compat-->>useVrm: vrm (表面 API 統一済み)
  useVrm->>Ctx: scene.add(vrm.scene)
  useVrm-->>TresVrm: ref(vrm)
  TresVrm-->>App: provide(VrmInjectionKey, vrm)
```

### 4.2 フレーム更新（`useLoop` 共有）

`<TresVrm>` がマウントされると **唯一のフレームコールバック** を `useLoop` に登録し、その中で以下を順に呼ぶ：

```mermaid
sequenceDiagram
  participant Loop as useLoop
  participant TresVrm
  participant Lookat as lookAtManager
  participant Expr as expressionManager
  participant SB as springBoneManager
  participant Mixer as AnimationMixer
  Loop->>TresVrm: onLoop({ delta })
  TresVrm->>Mixer: update(delta)
  TresVrm->>Lookat: update(delta)
  TresVrm->>Expr: update(delta)
  TresVrm->>SB: update(delta)
```

> 子コンポーネント（`<TresVrmAnimation>` 等）は **新しい `useLoop` を増やさず**、provide された vrm の `update*` 関数の実行順をフラグで制御する。

### 4.3 リソース解放

- `<TresVrm>` の `onScopeDispose` で `vrm.scene` をシーンから外し、`disposeMaterials` / `disposeGeometries` を実行する。
- `useLipSync` などの WebAudio 由来リソースは `AudioContext.close()` または `disconnect()` を必ず呼ぶ。
- LRU キャッシュは weak 参照ではなく **明示破棄** に倒す（テストしやすさのため）。

## 5. SSR / SSG 戦略

- **TresJS の仕組みに乗る**。`<TresCanvas>` がブラウザ専用としてマウントされる前提で、`tres-vrm` 側は **import 時の副作用ゼロ** を厳守する：
  - top-level に `window` / `document` / `THREE.WebGLRenderer` への参照を書かない。
  - すべてのフックは `onMounted` 以降にのみブラウザ API を触る。
- Nuxt 3 では **module が auto-import する API も全て純粋なシンボル** にする。`THREE` を即時 import する箇所を作らない。
- Suspense / Lazy hydration を使うアプリでも問題ないよう、初回プレースホルダ高さ確保用 Slot を `<TresVrm>` に持つ。

## 6. Nuxt module

`tres-vrm/nuxt` として提供。責務は次の3点：

1. **auto-import**: `<TresVrm*>` コンポーネント群と `useVrm*` composable 群をプロジェクトに自動登録。
2. **Devtools 拡張**: Nuxt Devtools にカスタムタブを追加し、ロード済み VRM の `meta` / 表情値 / ボーン階層を可視化。
3. **アセット設定補助**: `routeRules` で VRM/VRMA/FBX を `Cache-Control: public, max-age=...` に設定するヘルパと、`public/` 配下の VRM を型付きで参照する `useVrmAsset()` を提供。

```mermaid
graph TD
  Mod[tres-vrm/nuxt module]
  Mod -->|addComponentsDir| AC[Components auto-import]
  Mod -->|addImportsDir| AI[Composables auto-import]
  Mod -->|addCustomTab| DT[Nuxt Devtools tab]
  Mod -->|addRouteRules helpers| RR[Asset cache rules]
  Mod -->|exposes| Cfg["nuxt.config: tresVrm: { ... }"]
```

## 7. ビルド・配布

- パッケージマネージャ: **Bun**。lock は `bun.lockb`。
- バンドラ: **Vite library mode**（または `tsup` のいずれか軽い方）でドメインごとに ESM を出す。
- 出力: ESM のみ。`type: "module"`、`exports` マップで上記 deep import を解決。
- 型: TypeScript の `--declaration` で `d.ts` をミラー出力。
- リリース: changesets ベース。プレリリース (`next` タグ) は `0.x` の試験的機能で活用。

## 8. 主要なリスクと対策

| リスク | 対策 |
|---|---|
| TresJS のメジャー更新で API 破壊 | TresContext の取得を `src/context/` の 1 ファイルに集約し差し替え可能にする |
| `@pixiv/three-vrm` の VRM 1.0 マイナー追加 | `compat/` にバージョン分岐を集約 |
| SSR で Three を即時 import してしまう | ESLint カスタムルール / CI でビルド成果物の Node 実行による副作用検査 |
| `useLoop` の登録が複数になりオーバーヘッド | `<TresVrm>` 1 体に対して 1 ループのみ。子は順序フラグだけ操作する |

## 改訂履歴

| 版 | 日付 | 変更内容 | 変更理由 |
|---|------|---------|---------|
| 1.0 | 2026-04-25 | 初版作成 | — |
