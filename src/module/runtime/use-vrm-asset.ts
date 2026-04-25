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
