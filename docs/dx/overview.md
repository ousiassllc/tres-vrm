# DX / フレームワーク連携設計

`tres-vrm` を **TresJS / Nuxt 3** ユーザーが「すぐ使える・正しく書ける・困ったらすぐ気づける」体験で利用できるよう、開発者体験 (DX) の設計を定義する。

## 1. 設計目標

1. **インストールから 5 行以内で動く** — `bun add tres-vrm` のあと、`<TresVrm src>` だけで表示できる。
2. **エディタ補完がそのまま効く** — `vue-tsc` / Volar / IDE で Props・Slot props・Events に型が出る。
3. **Nuxt では追加コードを書かない** — module を有効にすれば auto-import が効き、Devtools にも出る。
4. **間違えた使い方は警告でわかる** — 子コンポーネントを `<TresVrm>` の外に置いたなど典型ミスを開発時のみ警告。

## 2. TresJS との連携方針

| 連携ポイント | 方針 |
|---|---|
| シーン | `useTresContext().scene.value` から取得（独自管理しない） |
| カメラ | `useTresContext().camera` から取得し、CameraRig は補間計算のみ |
| レンダラ | 直接触らない。ピクセル比・サイズは TresJS 側 |
| クロック | `useLoop()` のみ購読、独自 `requestAnimationFrame` は使わない |
| Cientos | 競合しない（`<OrbitControls>` 等は併用可） |

`<TresVrm>` の内部は概念的に次の擬似コード：

```ts
const { scene, camera, clock } = useTresContext();
const { vrm, status, progress, error } = useVrm(toRef(props, 'src'), props);
const { onLoop } = useLoop();

provide(VrmContextKey, { vrm, status, progress, error });
provide(ExpressionStateKey, useExpression(vrm));
provide(LookAtStateKey, useLookAt(vrm, () => props.lookAtTarget));
provide(AnimationStateKey, useAnimationMixer(vrm));
provide(SpringBoneStateKey, useSpringBone(vrm));

watchEffect(() => {
  if (vrm.value) scene.value.add(vrm.value.scene);
});

onLoop(({ delta }) => {
  if (!vrm.value) return;
  vrm.value.update(delta);
});

onScopeDispose(() => disposeVrm(vrm.value));
```

## 3. Nuxt module 設計

`tres-vrm/nuxt` を `defineNuxtModule` で実装する。`nuxt.config.ts` への追加例：

```ts
export default defineNuxtConfig({
  modules: ['@tresjs/nuxt', 'tres-vrm/nuxt'],
  tresVrm: {
    devtools: true,
    autoImport: true,         // 既定 true
    components: true,         // 既定 true（コンポーネント自動登録）
    composables: true,        // 既定 true（composable 自動登録）
    cacheRoutes: ['/avatars/**.vrm'], // routeRules にキャッシュ helper を入れる
  },
});
```

### 3.1 module の責務

```mermaid
graph TD
  Cfg[nuxt.config: tresVrm]
  Mod[tres-vrm/nuxt module]
  Mod -->|addComponentsDir| Comps[examples/components 含む全コンポーネント]
  Mod -->|addImports| Imps[useVrm, useExpression, useLookAt, ...]
  Mod -->|addCustomTab| DT[Nuxt Devtools tab tres-vrm]
  Mod -->|extendRouteRules| RR[VRM/VRMA/FBX キャッシュ既定値]
  Mod -->|addPlugin| Plg[tresVrm 設定をクライアントに注入]
  Cfg --> Mod
```

### 3.2 module オプション

```ts
interface TresVrmModuleOptions {
  devtools?: boolean;            // 既定 true（dev のみ）
  autoImport?: boolean;          // 既定 true
  components?: boolean | { prefix?: string };  // 既定 true。prefix='Tres' は base
  composables?: boolean;         // 既定 true
  cacheRoutes?: string[];        // routeRules にキャッシュ既定値を適用するパターン
  ssrPlaceholder?: 'transparent' | 'opaque'; // 既定 'transparent'
}
```

### 3.3 auto-import の対象

| 種類 | 対象 |
|---|---|
| コンポーネント | `Tres*` 名で公開する全コンポーネント |
| composable | `useVrm`, `useExpression`, `useBlink`, `useLipSync`, `useLookAt`, `useFirstPerson`, `useHumanoid`, `useRetarget`, `useVrmAnimation`, `useMixamoAnimation`, `useAnimationMixer`, `useIdle`, `useSpringBone`, `useNodeConstraint`, `useMToon`, `useCameraRig`, `useVrmDevtools`, `useVrmContext`, `useVrmAsset` |
| 型 | `auto-imports.d.ts` に書き出され、Volar が認識 |

## 4. Vue / Nuxt Devtools

### 4.1 Vue Devtools プラグイン

- `useVrmDevtools(vrm)` を呼ぶと、Vue Devtools の "Custom Inspector" にツリーが出る：
  - `meta`（タイトル/作者/許諾）
  - `expressions`（現在値）
  - `humanoid bones`（座標）
  - `animations`（現在再生）
  - `perf`（フレームコスト）
- Devtools を入れていない本番ビルドでは **コードごと tree-shake**（`import.meta.env.DEV` ガード）。

### 4.2 Nuxt Devtools タブ

- 同じスナップショットを Nuxt Devtools のタブで表示。
- ロード済み VRM の一覧、最後に出たエラー、リロードボタンを提供。

```mermaid
graph TD
  App[App runtime]
  Hook[useVrmDevtools]
  Bridge[Devtools bridge]
  VueDT[Vue Devtools panel]
  NuxtDT[Nuxt Devtools tab]
  App --> Hook
  Hook --> Bridge
  Bridge --> VueDT
  Bridge --> NuxtDT
```

## 5. 型補完 / IDE 体験

- 公開 API はすべて `d.ts` 同梱、`exports` マップに `types` 条件を含める。
- Volar/`vue-tsc` 用に **コンポーネントの Props・Events・Slots を `defineComponent`** で型注釈する（`<script setup lang="ts">` + `defineProps<...>()` / `defineEmits<...>()` / `defineSlots<...>()`）。
- `MaybeRefOrGetter<T>` を多用するため、`unref()` の場所では `toValue()` を使い VueUse の型と整合させる。
- Nuxt の `ModuleOptions` も `d.ts` で公開し、`tresVrm: { ... }` に補完が効く。

## 6. ロギング / 警告

- 開発ビルドのみ `console.warn` で次のような警告を出す：
  - `<TresVrmExpression>` が `<TresVrm>` 外で使われた。
  - `useVrm` を `<TresCanvas>` の外で呼んだ（TresContext が無い）。
  - VRM 0.x の表情キーを直接使った（`'fun'` → `'happy'` などの推奨マップを表示）。
- 本番ビルド (`import.meta.env.PROD`) ではすべてドロップ。

## 7. エラーメッセージ仕様

| コード | 意味 | メッセージ例 |
|---|---|---|
| `E_VRM_NO_CONTEXT` | TresContext 取得失敗 | "useVrm() must be called inside <TresCanvas>." |
| `E_VRM_LOAD` | ロード失敗 | "Failed to load VRM from <src>: <reason>" |
| `E_VRM_INVALID` | VRM 拡張が見つからない | "The given file is glTF but does not include VRM extension." |
| `E_VRM_COMPAT` | 互換レイヤで吸収できない差分 | "VRM 0.x feature 'X' has no equivalent in 1.0; consider 'Y' instead." |
| `E_RETARGET_BONE` | リターゲット時のボーン欠落 | "Source rig is missing required bone 'leftUpperArm'." |

エラーは `class TresVrmError extends Error` を使い、`code` と `cause` を持つ。

## 8. ドキュメントと例の運用

- `docs/` の Markdown は Hextra 等 Hugo 静的サイトに変換することを将来選択肢に残す（`spec-to-hugo` スキル想定）。
- 各機能に対応する **生 Vue サンプル** を `examples/` の playground と紐付ける（playground 設計参照）。
- README は **5 行で動くスニペット** を冒頭に置く方針。

## 9. リリース / 互換ポリシー

- Bun + changesets でバージョニング。
- 破壊的変更は **メジャー** で行い、`CHANGELOG.md` に「移行ガイド」セクションを 1 つは含める。
- `0.x` の間はマイナーで破壊変更を許容するが、`@deprecated` JSDoc を最低 1 マイナー前に付けて移行案内を出す。

## 10. 開発フロー（このリポジトリ自身の DX）

| コマンド | 内容 |
|---|---|
| `bun install` | 依存解決 |
| `bun run dev:spa` / `bun run dev:nuxt` | playground を起動 |
| `bun run lint` | ESLint |
| `bun run typecheck` | `vue-tsc --noEmit` |
| `bun test` | bun:test |
| `bun run e2e` | Playwright |
| `bun run build` | ライブラリと playground のビルド |
| `bun run release` | changesets による version + publish |

PR には **ライブラリ変更 + playground 反映 + テスト** の 3 点セットを基本とし、機能だけ・テストだけの PR は避ける。

## 改訂履歴

| 版 | 日付 | 変更内容 | 変更理由 |
|---|------|---------|---------|
| 1.0 | 2026-04-25 | 初版作成 | — |
