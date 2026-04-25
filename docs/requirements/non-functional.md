# 非機能要件

`tres-vrm` の品質特性に関する要件を定義する。本ライブラリは **TresJS の上に乗る薄いラッパ** であるため、レンダリング性能・ブラウザサポートの大枠は TresJS / Three.js に追従し、本書では **「ライブラリ自身がもたらすオーバーヘッドの上限」と「TresJS と矛盾しない設計上の制約」** を規定する。

## 1. 性能

### 1.1 基本方針

レンダリングの素の性能（FPS、GPU 負荷、メモリ）は **TresCanvas / Three.js のレンダラ設定に従属** する。`tres-vrm` 側は「TresJS のフレームレートを不必要に劣化させない」「TresJS の `useLoop` を独占しない」ことに責任を負う。

### 1.2 量的目標（ライブラリ起因のオーバーヘッド）

| 項目 | 目標 | 計測方法 |
|---|---|---|
| `<TresVrm>` 1 体追加によるフレームあたり追加コスト（SpringBone/LookAt/Expression すべて有効） | 中位デスクトップで **0.5ms/frame 以下** を目安 | playground のベンチで `performance.measure` |
| 同 SpringBone OFF | **0.1ms/frame 以下** | 同上 |
| `useVrm` のロード後セットアップ（plugin 設定〜 `vrm.scene` 追加まで、I/O 除く） | **20ms 以下**（中位 PC） | `performance.now()` 差分 |
| `useLipSync` の解析パス（毎フレーム） | **0.2ms/frame 以下** | 同上 |
| 連続再ロード時のメモリリーク | 100 ロード後に **GC 回収可能な未解放参照ゼロ** | DevTools Heap snapshot 比較 |

> 上記はあくまでライブラリ起因の **追加コスト** に対する目標。アバター本体のメッシュ/シェーダ/テクスチャ起因の負荷は対象外。

### 1.3 性能を保つための設計制約

- `useLoop`（TresJS のフレームコールバック）は **必要なときだけ購読** し、未使用機能のフックは登録しない。
- 重い処理（リターゲット計算、母音推定の係数行列）は **初回 1 回のみ** 計算してキャッシュする。
- `Object3D.matrixWorld` の更新は VRM ルートに対して **最小限**（`matrixAutoUpdate` を不必要に true のままにしない）。
- 同一 URL の VRM は **LRU キャッシュ** で重複ロードを抑止する（最大件数は設定可能、既定 4）。

## 2. ブラウザ・実行環境

### 2.1 ランタイム互換

- **TresJS の対応範囲に追従**する。Vue 3 / Three.js の最新メジャーで `tres-vrm` も追従する。
- 具体的なバージョンマトリクスは README とリリースノートで明示する（peer dep の semver で表現）。

### 2.2 既定の前提

| 環境 | 前提 |
|---|---|
| ブラウザ | TresJS が動作する Evergreen ブラウザ（WebGL2 必須） |
| Node.js（ビルド時） | LTS（v20 以上） |
| パッケージマネージャ（開発） | **Bun**（lock は `bun.lockb`） |
| ホスト Vue | Vue 3.4 以上 |
| ホスト Nuxt | Nuxt 3.10 以上 |
| Three.js | TresJS が要求するレンジに追従 |
| @pixiv/three-vrm | 安定版に追従（peer dep） |

### 2.3 SSR/SSG

- Nuxt 3 の SSR/SSG では **クライアント側でのみ Three.js を初期化**する（`<TresCanvas>` の振る舞いに準拠）。
- `tres-vrm` の **どの import も Node 側で副作用を起こさない**（top-level に `window` 参照などを書かない）。
- ハイドレーション前後でレイアウトシフトが起きないよう、初期 placeholder（黒/透明領域）の高さ確保 API を提供する。

## 3. セキュリティ

- VRM ファイルのロードは **DOMPurify の対象外**（バイナリ）だが、URL は `URL` で正規化し、`javascript:` などの危険スキームを拒否する。
- `useVrm(file: File)` に渡された `File` は `URL.createObjectURL` を使う場合に限り、利用後 **必ず `URL.revokeObjectURL`** する。
- VRM の `meta` 情報は **生のまま** 公開する（改変しない）。サニタイズはアプリ側の責務。
- CSP 想定: `worker-src blob:` を要求しない実装を初期スコープとする（リターゲット等は WebWorker 化を将来検討に留める）。
- 依存ライブラリの脆弱性は CI で `bun audit` 系のチェック（または npm audit 互換ツール）で監視する。

## 4. 保守性 / 可搬性

- **TypeScript で実装**し、`d.ts` を同梱する。`exports` map を切り、ESM のみ提供する（CJS は出さない）。
- 公開 API は **semver 厳守**。`v0.x` の間は破壊的変更をマイナーで許可するが、`CHANGELOG.md` で必ず明示する。
- 実装は機能ごとに **deep import** できるよう分割する（`tres-vrm/core`, `tres-vrm/animation`, `tres-vrm/lipsync` …）。コアエントリは `tres-vrm`。
- `@pixiv/three-vrm` 系は **peer dependency** とし、ホストアプリと同じインスタンスを共有する。
- VRM 0.x / 1.0 の差分吸収は **互換レイヤ 1 箇所** に集約（`/compat`）し、機能側コードに分散させない。

## 5. テスト方針

| 層 | ツール | 対象 |
|---|---|---|
| 単体 | **bun:test** | composable 単体（純粋ロジック）、互換レイヤ、ボーン名マッピング |
| コンポーネント | **bun:test + @vue/test-utils + happy-dom** | `<TresVrm>` 等のマウント・アンマウント、Props/Emits |
| 統合（ブラウザ） | **Playwright** | 実ブラウザで TresCanvas に VRM を表示し、視覚スナップショット差分・FPS 計測 |
| 型 | **tsc --noEmit** | 公開 API の型シグネチャ |
| Lint | **eslint + @vue/eslint-config-typescript** | 静的解析 |

### 5.1 受け入れ基準

- すべての公開 composable に最低 1 件のユニットテストがある。
- 主要シナリオ（ロード、表情、LookAt、SpringBone、VRMA、Mixamo、LipSync）に Playwright のスモークが 1 件以上ある。
- CI（GitHub Actions）で `bun install` → `bun run lint` → `bun run typecheck` → `bun test` → `bun run build` → `bun run e2e` がすべてグリーン。

## 6. アクセシビリティ

- `prefers-reduced-motion: reduce` を尊重する composable オプションを提供する（自動まばたき/Idle/カメラアニメを抑制）。**既定では尊重する**。
- 3D シーンに代替テキスト（`aria-label`）を付与できる Slot/Prop を持つ。
- VRM のメタ情報を視覚障害者向けに読み上げ可能なリージョンとして公開できる開発者向け API を提供する（強制ではない）。

## 7. ライセンスと知的財産

- 本ライブラリのライセンスは **MIT**。
- リポジトリには VRM サンプルアセットを含めず、playground/サンプルに使う VRM は **公式配布の許諾下** で参照する（`docs/playground/overview.md` で明記）。
- `meta.allowedUserName` 等の VRM 利用許諾は本ライブラリでは強制チェックしないが、`useVrmMeta` で確認可能にする旨を README に注記する。

## 8. 観測性 / デバッグ

- 開発ビルド時のみ `console.warn` で互換性問題（VRM 0.x 由来のキー名指定など）を出す。本番ビルドではドロップする。
- Vue Devtools / Nuxt Devtools にカスタム inspector を表示する `useVrmDevtools` を提供する。
- ロード進捗は `progress` イベントと `Ref<number>` の双方で公開する。

## 9. ロードマップ視点の非機能要件

- WebGPU が TresJS で安定したらバックエンドを切り替えてもライブラリ側で破壊的変更が出ないこと（レンダラ非依存の API 設計）。
- VRM 仕様の将来バージョン（1.x のマイナー追加）に追従できるよう、互換レイヤを公開モジュールとして分離しておく。

## 改訂履歴

| 版 | 日付 | 変更内容 | 変更理由 |
|---|------|---------|---------|
| 1.0 | 2026-04-25 | 初版作成 | — |
