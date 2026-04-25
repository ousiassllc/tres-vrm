import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin } from '@pixiv/three-vrm';
import type { LoaderPlugin } from '../../types';

export interface UseVrmLoaderOptions {
  plugins?: 'all' | LoaderPlugin[];
}

async function tryImport<T>(name: string): Promise<T | null> {
  try {
    return (await import(/* @vite-ignore */ name)) as T;
  } catch {
    return null;
  }
}

let cachedLoader: GLTFLoader | null = null;
let cachedSpec: string | null = null;

function pluginSpecKey(spec: 'all' | LoaderPlugin[]): string {
  if (spec === 'all') return 'all';
  return [...spec].sort().join(',');
}

async function buildLoader(options: UseVrmLoaderOptions): Promise<GLTFLoader> {
  const loader = new GLTFLoader();
  const wantAll = options.plugins === 'all' || options.plugins === undefined;
  const list = wantAll ? null : new Set(options.plugins as LoaderPlugin[]);

  // Always register VRM core
  loader.register((parser) => new VRMLoaderPlugin(parser));

  if (wantAll || list?.has('mtoon')) {
    const mod = await tryImport<{ MToonMaterialLoaderPlugin: new (parser: unknown) => unknown }>(
      '@pixiv/three-vrm-materials-mtoon',
    );
    if (mod?.MToonMaterialLoaderPlugin) {
      loader.register(
        (parser) => new mod.MToonMaterialLoaderPlugin(parser) as unknown as { beforeRoot?: () => Promise<void> },
      );
    }
  }

  if (wantAll || list?.has('springBone')) {
    const mod = await tryImport<{ VRMSpringBoneLoaderPlugin: new (parser: unknown) => unknown }>(
      '@pixiv/three-vrm-springbone',
    );
    if (mod?.VRMSpringBoneLoaderPlugin) {
      loader.register((parser) => new mod.VRMSpringBoneLoaderPlugin(parser) as never);
    }
  }

  if (wantAll || list?.has('nodeConstraint')) {
    const mod = await tryImport<{ VRMNodeConstraintLoaderPlugin: new (parser: unknown) => unknown }>(
      '@pixiv/three-vrm-node-constraint',
    );
    if (mod?.VRMNodeConstraintLoaderPlugin) {
      loader.register((parser) => new mod.VRMNodeConstraintLoaderPlugin(parser) as never);
    }
  }

  if (wantAll || list?.has('animation')) {
    const mod = await tryImport<{ VRMAnimationLoaderPlugin: new (parser: unknown) => unknown }>(
      '@pixiv/three-vrm-animation',
    );
    if (mod?.VRMAnimationLoaderPlugin) {
      loader.register((parser) => new mod.VRMAnimationLoaderPlugin(parser) as never);
    }
  }

  return loader;
}

export async function useVrmLoaderAsync(
  options: UseVrmLoaderOptions = {},
): Promise<{ loader: GLTFLoader }> {
  const key = pluginSpecKey(options.plugins ?? 'all');
  if (cachedLoader && cachedSpec === key) return { loader: cachedLoader };
  cachedLoader = await buildLoader(options);
  cachedSpec = key;
  return { loader: cachedLoader };
}

export function useVrmLoader(options: UseVrmLoaderOptions = {}): { loader: GLTFLoader } {
  // Synchronous variant (returns a loader with VRMLoaderPlugin only). The async builder
  // adds optional plugins lazily.
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));
  // Asynchronously upgrade with optional plugins.
  void useVrmLoaderAsync(options).then(({ loader: hydrated }) => {
    // Patch in any extra plugins on the same instance if needed in future.
    void hydrated;
  });
  return { loader };
}
