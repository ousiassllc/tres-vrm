# Playground / サンプル設計

`tres-vrm` の機能を実際に確認・検証するための playground を `examples/` 配下に置く。**Vite SPA** と **Nuxt 3** の 2 ターゲットを同梱し、同じサンプル一覧を両方から再現できるようにする。

## 1. ディレクトリ構成

```text
examples/
├─ spa/                      # Vite + Vue 3 SPA
│  ├─ index.html
│  ├─ vite.config.ts
│  ├─ package.json
│  └─ src/
│     ├─ main.ts
│     ├─ App.vue
│     ├─ router.ts           # サンプル一覧のルーティング
│     └─ samples/
│        ├─ basic/           # 01-basic-load.vue, 02-dropzone.vue, 03-inspector.vue
│        ├─ interaction/     # 04-expression.vue, 05-blink.vue, 06-lipsync.vue, 07-lookat.vue
│        ├─ animation/       # 08-vrma.vue, 09-mixamo.vue, 10-idle.vue, 11-mixer.vue
│        └─ stage/           # 12-camera-rig.vue, 13-springbone.vue
├─ nuxt/                     # Nuxt 3 アプリ
│  ├─ nuxt.config.ts         # tresVrm: { devtools: true }
│  ├─ package.json
│  └─ pages/
│     ├─ basic/...
│     ├─ interaction/...
│     ├─ animation/...
│     └─ stage/...
└─ shared/                   # 両者で共有するソース（コンポーネント・素材リスト）
   ├─ components/
   ├─ samples-manifest.ts    # サンプル一覧の単一ソース
   └─ assets-manifest.ts     # 参照する公式 VRM/VRMA/FBX URL
```

> Bun workspace で `examples/spa` と `examples/nuxt` を子パッケージとして登録し、`shared` を `workspace:*` で参照する。

## 2. サンプル一覧

`shared/samples-manifest.ts` を **唯一の真実** とし、SPA・Nuxt 双方が読み込む。

| ID | カテゴリ | サンプル名 | 主要 API | 確認したいこと |
|---|---|---|---|---|
| 01 | basic | Basic Load | `<TresVrm src>` | URL から VRM 表示・SpringBone 自動更新 |
| 02 | basic | Dropzone | `<TresVrmDropzone>` + `<TresVrm>` | File ドロップでアバター差し替え |
| 03 | basic | Inspector | `<TresVrmInspector>` | 表情・ボーン・メタの確認 GUI |
| 04 | interaction | Expression Slider | `useExpression`, v-model:expression | 表情値のリアクティブ反映 |
| 05 | interaction | Auto Blink | `useBlink` | 自動まばたきと reduced-motion |
| 06 | interaction | Lip Sync | `useLipSync` | `<audio>`/MediaStream/Buffer 別の動作 |
| 07 | interaction | Look At Pointer | `<TresVrmLookAt target="pointer">` | カメラ・ポインタ・任意オブジェクト |
| 08 | animation | VRMA Player | `<TresVrmAnimation>` | VRMA の再生・クロスフェード |
| 09 | animation | Mixamo Retarget | `useMixamoAnimation` | Mixamo FBX を Humanoid にリターゲット |
| 10 | animation | Idle Preset | `useIdle` | breath / sway / natural |
| 11 | animation | Animation Switcher | VRMA + Mixamo + Idle をキックで切替 | クロスフェードの繋がりと優先度 |
| 12 | stage | Camera Rig Preset | `<TresVrmCameraRig>` | fullBody / bustUp / face の遷移補間 |
| 13 | stage | SpringBone Tuning | `useSpringBone` | 重力・剛性・減衰の手動調整 |

## 3. アセット調達

- **リポジトリに VRM/VRMA/FBX を同梱しない**。容量肥大化と配布ライセンスの問題を回避する。
- `shared/assets-manifest.ts` に公開済みの URL（`@pixiv/three-vrm` 公式サンプル、Mixamo の自前変換物等）を列挙し、各サンプルから参照する。
- `assets-manifest.ts` 内で **アセット出典・ライセンス・許諾** をコメントとして必ず明記する。
- ユーザーアップロード（Dropzone）で自前 VRM を試せるパスをすべてのサンプルに用意する。

```ts
// shared/assets-manifest.ts（例）
export const ASSETS = {
  vrm: {
    sampleA: {
      url: 'https://example.com/sample-a.vrm',
      license: 'CC BY 4.0',
      author: '...',
    },
  },
  vrma: {
    wave: { url: 'https://example.com/wave.vrma', license: 'CC0' },
  },
  fbx: {
    walk: { url: 'https://example.com/walk.fbx', license: 'Mixamo Terms' },
  },
} as const;
```

## 4. 共通レイアウト

両ターゲットで同じ操作感にするため、`shared/components/` にラッパを置く：

- `<SampleShell>`: サイドバー（サンプル一覧）+ ステージ + パネル
- `<AvatarStage>`: `<TresCanvas>` + `<TresVrm>` + 共通ライティング/床
- `<ControlPanel>`: 右ペインの GUI コンテナ
- `<MetaCard>`: VRM `meta` を表示するカード

## 5. ルーティング

- SPA: `vue-router` の `createWebHashHistory`（GitHub Pages 等で動かす想定）。
- Nuxt: ファイルベースルーティングで `pages/<category>/<name>.vue`。
- どちらも `samples-manifest.ts` を読み、サイドバーを生成する。

```mermaid
graph TD
  Home[/ ]
  Manifest[samples-manifest.ts]
  Sample01[01 Basic Load]
  Sample04[04 Expression]
  Sample08[08 VRMA Player]
  Home --> Manifest
  Manifest --> Sample01
  Manifest --> Sample04
  Manifest --> Sample08
```

## 6. 実行・ビルド

| コマンド | 用途 |
|---|---|
| `bun run dev:spa` | SPA を Vite で起動 |
| `bun run dev:nuxt` | Nuxt 3 を起動 |
| `bun run build:spa` | SPA を `dist/spa` にビルド |
| `bun run build:nuxt` | Nuxt 3 を `dist/nuxt` にビルド |
| `bun run preview` | 各々のプレビュー |

`pnpm`/`npm` ではなく **Bun** で動かす。SPA の Vite と Nuxt の Nitro が衝突しないよう、それぞれ独立した `package.json` を持つ。

## 7. CI 連携

- GitHub Actions で SPA をビルドし、`gh-pages` に publish するワークフローを用意する（opt-in）。
- e2e は **SPA を Playwright が起動し、各サンプルのスモーク**を回す。Nuxt 側は別ジョブで build + smoke。

## 8. アクセシビリティ

- すべてのサンプルに `prefers-reduced-motion` トグルを画面上に表示する（自動まばたき・Idle・カメラ補間を抑制）。
- VRM の `meta` を画面隅に常時表示し、許諾情報を見えるようにする。

## 改訂履歴

| 版 | 日付 | 変更内容 | 変更理由 |
|---|------|---------|---------|
| 1.0 | 2026-04-25 | 初版作成 | — |
