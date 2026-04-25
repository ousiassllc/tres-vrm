# 機能要件

`tres-vrm` は **TresJS（Vue 3 + Three.js）/ Nuxt 3** から **VRM** アバターを宣言的かつ手続き的の両面で扱うための統合ライブラリである。本ドキュメントは、提供する機能の範囲・ユースケース・操作フローを定義する。

## 1. 目的とスコープ

### 1.1 目的

- TresJS のシーン上に VRM アバターを **`<TresVrm>` 1 行で配置** できる開発体験を提供する。
- `@pixiv/three-vrm` 系プラグイン（コア / springbone / animation / node-constraint / materials-mtoon）でできることをすべて、Vue/Nuxt の流儀でカバーする。
- リアクティブなパラメータ（表情、視線、ポーズ等）を Vue の `ref` / `watch` 経由で操作できるようにする。
- Vite SPA・Nuxt 3 SSR/SSG の双方で動作する。

### 1.2 スコープ外

- VRM ファイルそのものの生成・編集（`@pixiv/three-vrm` の責務外）。
- ネイティブアプリ（Electron 単体ターゲットの最適化等）への特化対応。
- サーバーサイドレンダリングでの Three.js 実行（クライアントマウント前提）。

## 2. ターゲットユーザーとユースケース

### 2.1 想定ユーザー

| ペルソナ | 想定スキル | 主要関心 |
|---|---|---|
| Vue 開発者（VTuber/配信ツール） | Vue 3, 一般的な DOM/CSS | アバターの表示・表情・LookAt をリアクティブに制御したい |
| Nuxt 開発者（EC/ショールーム） | Nuxt 3, SSR/SSG | サイトに 3D アバターを軽く差し込みたい。SSR 安全に |
| VRM 制作者 | Three.js, VRM 仕様 | アップロードした VRM の試着・動作確認をしたい |
| 教育/会話 UI 開発者 | Vue/Nuxt | AI 応答に同期して表情・口・視線・カメラを動かしたい |

### 2.2 ユースケース図

```mermaid
graph TD
  U1[VTuber/配信ツール開発者]
  U2[EC/ショールーム開発者]
  U3[VRM 制作者/ビューアー利用者]
  U4[会話 UI 開発者]

  UC1((VRM をシーンに表示))
  UC2((表情/BlendShape を制御))
  UC3((視線を追従させる))
  UC4((自動まばたきを有効化))
  UC5((VRMA を再生))
  UC6((Mixamo FBX をリターゲット))
  UC7((Humanoid を直接操作))
  UC8((Idle モーションを再生))
  UC9((音声でリップシンク))
  UC10((カメラを構図プリセットに))
  UC11((SpringBone 物理を有効化))
  UC12((Devtools でメタ情報確認))

  U1 --> UC1
  U1 --> UC2
  U1 --> UC3
  U1 --> UC4
  U1 --> UC9
  U1 --> UC11
  U2 --> UC1
  U2 --> UC3
  U2 --> UC8
  U2 --> UC10
  U3 --> UC1
  U3 --> UC2
  U3 --> UC5
  U3 --> UC6
  U3 --> UC11
  U3 --> UC12
  U4 --> UC1
  U4 --> UC2
  U4 --> UC3
  U4 --> UC7
  U4 --> UC9
  U4 --> UC10
```

## 3. 機能一覧

凡例: **C** = コンポーネント, **H** = composable, **D** = ディレクティブ/ヘルパー。

### 3.1 ロード/ライフサイクル

| ID | 種別 | 名称 | 概要 |
|---|---|---|---|
| F-LD-01 | C | `<TresVrm>` | `src` から VRM を読み込み TresJS シーンに追加 |
| F-LD-02 | H | `useVrm(source, options?)` | URL/Blob/ArrayBuffer/File を解決して VRM インスタンスを返す |
| F-LD-03 | H | `useVrmLoader()` | GLTFLoader + VRMLoaderPlugin の構成済みローダー取得 |
| F-LD-04 | C | `<TresVrmDropzone>` | ドラッグ&ドロップで VRM を受け取り内部で `useVrm` を駆動 |
| F-LD-05 | H | `useVrmMeta(vrm)` | `meta`（タイトル・作者・サムネ・許諾情報）を `Ref` で公開 |
| F-LD-06 | C/H | キャッシュ | 同一 URL の重複ロードを抑止する LRU キャッシュ |
| F-LD-07 | C/H | プログレス | ロード進捗を `progress` イベント / `Ref<number>` で公開 |

### 3.2 Humanoid / ポーズ

| ID | 種別 | 名称 | 概要 |
|---|---|---|---|
| F-HM-01 | H | `useHumanoid(vrm)` | 標準 Humanoid ボーン名で `setPose` / `getPose` |
| F-HM-02 | C | `<TresVrmPose :pose>` | リアクティブな pose オブジェクトをそのまま当てる |
| F-HM-03 | H | `useRetarget()` | 任意のボーン名マップで Mixamo 等から Humanoid に変換 |

### 3.3 表情 / Expression

| ID | 種別 | 名称 | 概要 |
|---|---|---|---|
| F-EX-01 | H | `useExpression(vrm)` | プリセット（happy/angry/sad/relaxed/surprised/aa…）と任意キーへの値設定 |
| F-EX-02 | C | `<TresVrmExpression name value>` | 子コンポーネントとして表情値を宣言 |
| F-EX-03 | H | `useBlink(vrm, options?)` | 自動まばたき（平均間隔・揺らぎ・確率） |
| F-EX-04 | H | `useLipSync(vrm, source)` | `AudioBuffer` / `MediaStream` / `HTMLAudioElement` から音量と簡易母音推定で aa/ih/ou/ee/oh を駆動 |

### 3.4 視線 / LookAt / FirstPerson

| ID | 種別 | 名称 | 概要 |
|---|---|---|---|
| F-LK-01 | H | `useLookAt(vrm, target)` | `target` に `Object3D` / `'pointer'` / `Ref<Vector3>` / `'camera'` を指定 |
| F-LK-02 | C | `<TresVrmLookAt :target>` | 同上の宣言形 |
| F-LK-03 | H | `useFirstPerson(vrm)` | 一人称カメラ用にメッシュの可視性レイヤを切り替える |

### 3.5 アニメーション

| ID | 種別 | 名称 | 概要 |
|---|---|---|---|
| F-AN-01 | H | `useVrmAnimation(vrm, src)` | VRMA 形式の読み込み・再生・クロスフェード |
| F-AN-02 | C | `<TresVrmAnimation :src :loop>` | 宣言形 VRMA 再生 |
| F-AN-03 | H | `useMixamoAnimation(vrm, src)` | FBX/glTF を Humanoid にリターゲットして再生 |
| F-AN-04 | H | `useAnimationMixer(vrm)` | 任意の `AnimationClip` を流すための `AnimationMixer` ラッパ |
| F-AN-05 | H | `useIdle(vrm, preset?)` | 軽い呼吸・重心揺れの Idle モーション |

### 3.6 物理 / SpringBone / NodeConstraint

| ID | 種別 | 名称 | 概要 |
|---|---|---|---|
| F-PH-01 | C/H | SpringBone 自動更新 | `<TresVrm>` 配下で毎フレーム `springBoneManager.update(dt)` を呼ぶ |
| F-PH-02 | H | `useSpringBone(vrm)` | 重力/剛性/減衰のグローバル係数を `Ref` で操作 |
| F-PH-03 | H | `useNodeConstraint(vrm)` | aim/roll/rotation 制約の有効/無効を制御 |

### 3.7 マテリアル / レンダリング

| ID | 種別 | 名称 | 概要 |
|---|---|---|---|
| F-MT-01 | C/H | MToon 自動セットアップ | `MToonMaterialLoaderPlugin` を既定で適用 |
| F-MT-02 | H | `useMToon(vrm)` | アウトライン幅・シェーディングシフト・リムカラー等を `Ref` 操作 |
| F-MT-03 | C | `<TresVrmOutline>` | アウトライン表示の ON/OFF と色を子で宣言 |

### 3.8 カメラ / シーン補助

| ID | 種別 | 名称 | 概要 |
|---|---|---|---|
| F-CM-01 | C | `<TresVrmCameraRig preset>` | 全身 / バストアップ / 顔アップのプリセット構図 |
| F-CM-02 | H | `useCameraRig(vrm, preset)` | スクリプトから構図切替・補間 |
| F-CM-03 | C | `<TresVrmGround>` | 影と床の簡易プリセット（GroundProjectedSkybox 等は別物） |

### 3.9 開発支援 / 互換

| ID | 種別 | 名称 | 概要 |
|---|---|---|---|
| F-DV-01 | C | `<TresVrmInspector>` | 表情/ボーン/メタを GUI で操作するパネル（dev 限定） |
| F-DV-02 | H | `useVrmDevtools()` | Vue Devtools / Nuxt Devtools 連携用フック |
| F-DV-03 | — | VRM 0.x ↔ 1.0 互換レイヤ | 0.x 由来のキー名・座標系差を吸収（`@pixiv/three-vrm` の上で表面 API を統一） |

## 4. 操作フロー

### 4.1 最小フロー: VRM を表示するまで

```mermaid
sequenceDiagram
  autonumber
  participant App as Vue/Nuxt App
  participant Tres as TresCanvas
  participant V as TresVrm
  participant H as useVrm
  participant L as VRMLoader

  App->>Tres: <TresCanvas>
  App->>V: <TresVrm src="/avatar.vrm" />
  V->>H: useVrm("/avatar.vrm")
  H->>L: load(url)
  L-->>H: vrm
  H-->>V: ref(vrm)
  V->>Tres: scene.add(vrm.scene)
  loop frame
    Tres->>V: onLoop(dt)
    V->>V: vrm.update(dt) (springBone 含む)
  end
```

### 4.2 表情・視線・まばたきの組み合わせ

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Talking: lipSync.start(audio)
  Talking --> Idle: audio ended
  Idle --> LookingAt: lookAt.target = pointer
  LookingAt --> Idle: lookAt.target = null
  Idle --> Blinking: blink interval tick
  Blinking --> Idle: blink complete
  Talking --> Blinking: 並列で自動まばたき
```

### 4.3 ファイルドロップでロード

```mermaid
sequenceDiagram
  autonumber
  participant U as ユーザー
  participant DZ as TresVrmDropzone
  participant H as useVrm
  participant Cv as TresCanvas
  U->>DZ: VRM ファイルをドロップ
  DZ->>H: useVrm(file)
  H-->>DZ: ref(vrm)
  DZ->>Cv: 既存アバターを置換 / 追加
  DZ-->>U: meta（タイトル・作者・許諾）を表示
```

### 4.4 VRMA / Mixamo の再生

```mermaid
sequenceDiagram
  autonumber
  participant App as App
  participant V as TresVrm
  participant A as useVrmAnimation
  participant M as useMixamoAnimation
  App->>V: <TresVrm src=avatar />
  alt VRMA
    App->>A: useVrmAnimation(vrm, "/wave.vrma")
    A-->>App: { play, pause, crossfade }
  else Mixamo (FBX)
    App->>M: useMixamoAnimation(vrm, "/wave.fbx")
    M->>M: ボーン名マッピング & リターゲット
    M-->>App: { play, pause }
  end
  loop frame
    A->>V: mixer.update(dt)
  end
```

## 5. 機能横断要件

- すべての composable は **`onScopeDispose` で確実にリソースを破棄**する（`AnimationMixer` / `OrbitControls` / SpringBone 内部状態）。
- すべての Props は Vue の `Ref` / プレーン値の双方を受け取れる（`MaybeRefOrGetter`）。
- Nuxt 3 では **`<ClientOnly>` 不要**でフォールバック表示できるよう、SSR でロードを遅延させる。
- VRM ファイルの **許諾情報（`meta.allowedUserName` 等）** をデバッグ用 UI で容易に確認できる API を提供（強制ではない）。
- すべての機能は **TresJS Context（renderer/scene/camera/clock）** を `useTresContext` 経由で取得し、独自に new しない。

## 6. 受け入れ基準（MVP）

1. `<TresCanvas><TresVrm src="/avatar.vrm" /></TresCanvas>` だけで VRM が表示される。
2. 表情、まばたき、視線、SpringBone、VRMA 再生が単独で動作する。
3. Mixamo FBX を Humanoid にリターゲットして再生できる。
4. Nuxt 3 の SSR ページに置いてもハイドレーションエラーが出ない。
5. VRM 0.x ファイル / VRM 1.0 ファイルどちらをロードしても同じ表面 API で操作できる。
6. `pnpm build` で `dist/` に ESM/types を生成し、Vite SPA / Nuxt 3 / Storybook から問題なく import できる。

## 改訂履歴

| 版 | 日付 | 変更内容 | 変更理由 |
|---|------|---------|---------|
| 1.0 | 2026-04-25 | 初版作成 | — |
