// アセットの出典・ライセンスはここに集約する。
// 注意: 実 VRM/VRMA/FBX ファイルはリポジトリに含めない (gitignore 済み)。
//   playground を動かす前に、以下のパスにそれぞれ自前の .vrm / .vrma / .fbx を配置すること:
//     - examples/spa/public/avatars/sample.vrm
//     - examples/nuxt/public/avatars/sample.vrm
//   どちらの環境でも `/avatars/sample.vrm` で参照できる。Nuxt 側は module の
//   cacheRoutes を使って `/avatars/**.vrm` に Cache-Control を当てられる。
export interface AssetEntry {
  url: string;
  license: string;
  author?: string;
  notes?: string;
}

export const ASSETS = {
  vrm: {
    sampleA: {
      url: '/avatars/sample.vrm',
      license: 'project-owner-provided',
      author: 'project owner',
      notes: 'Place your own .vrm file at examples/{spa,nuxt}/public/avatars/sample.vrm.',
    },
  },
  vrma: {
    wave: {
      url: '',
      license: 'unset — supply via Dropzone or place at /avatars/wave.vrma',
    },
  },
  fbx: {
    walk: {
      url: '',
      license: 'Mixamo Terms — supply via Dropzone or place at /avatars/walk.fbx',
    },
  },
} satisfies {
  vrm: Record<string, AssetEntry>;
  vrma: Record<string, AssetEntry>;
  fbx: Record<string, AssetEntry>;
};
