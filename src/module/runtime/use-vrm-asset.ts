// @ts-nocheck
// Nuxt 専用: `#app` は Nuxt が解決する仮想モジュール。
import { useRuntimeConfig } from '#app';

type Ext = 'vrm' | 'vrma' | 'fbx' | 'glb';
type AssetPath = `/${string}.${Ext}`;

export interface UseVrmAssetReturn {
  url: string;
}

export function useVrmAsset(path: AssetPath): UseVrmAssetReturn {
  const config = useRuntimeConfig();
  const baseURL = (config.app?.baseURL ?? '/').replace(/\/$/, '');
  return { url: `${baseURL}${path}` };
}
