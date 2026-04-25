// アセット出典・ライセンスはここに集約する。
// 注意: リポジトリ自身には VRM/VRMA/FBX を同梱しない。すべて公開済み URL を参照する。
//   `useVrmAsset` で `/avatars/sample-a.vrm` のような相対パスにすれば
//   Nuxt の routeRules キャッシュ既定値が効く。
export interface AssetEntry {
  url: string;
  license: string;
  author?: string;
  notes?: string;
}

export const ASSETS = {
  vrm: {
    sampleA: {
      // @pixiv/three-vrm の公式サンプル VRM 1.0
      url: 'https://cdn.jsdelivr.net/gh/pixiv/three-vrm@release/packages/three-vrm/examples/models/VRM1_Constraint_Twist_Sample.vrm',
      license: 'CC0',
      author: 'pixiv Inc.',
      notes: 'Public sample distributed with @pixiv/three-vrm.',
    },
  },
  vrma: {
    wave: {
      // 個人で配布できる VRMA がない場合は Dropzone でユーザー指定を促す。
      url: '',
      license: 'unset — supply via dropzone',
    },
  },
  fbx: {
    walk: {
      url: '',
      license: 'Mixamo Terms — supply via dropzone',
    },
  },
} satisfies {
  vrm: Record<string, AssetEntry>;
  vrma: Record<string, AssetEntry>;
  fbx: Record<string, AssetEntry>;
};
