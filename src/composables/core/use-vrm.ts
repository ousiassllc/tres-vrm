import { ref, shallowRef, watch, onScopeDispose, toValue, getCurrentInstance, type MaybeRefOrGetter, type Ref } from 'vue';
import { useTresContext } from '@tresjs/core';
import type { VRM } from '@pixiv/three-vrm';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { LoadStatus, VrmInstance, VrmOptions, VrmSource } from '../../types';
import { TresVrmError } from '../../utils/error';
import { safeNormalizeUrl } from '../../utils/url';
import { disposeObject3D } from '../../utils/dispose';
import { devWarn } from '../../utils/dev';
import { normalizeVrm } from '../../compat/normalize';
import { useVrmLoaderAsync } from './use-vrm-loader';
import { getVrmCache, deleteVrmCacheEntry } from './cache';

export interface UseVrmReturn {
  vrm: Ref<VrmInstance | null>;
  status: Ref<LoadStatus>;
  progress: Ref<number>;
  error: Ref<Error | null>;
  reload: () => Promise<void>;
  dispose: () => void;
}

interface LoadContext {
  cancelled: boolean;
}

function sourceCacheKey(src: VrmSource): string | null {
  if (typeof src === 'string') return safeNormalizeUrl(src);
  return null;
}

function warnIfOutsideTresCanvas(): void {
  if (!getCurrentInstance()) {
    devWarn(
      'useVrm:no-component',
      'useVrm() should be called inside a Vue component setup.',
    );
    return;
  }
  try {
    // TresJS は TresCanvas 外で useTresContext() を呼ぶと throw する。
    useTresContext();
  } catch {
    devWarn(
      'useVrm:no-tres-context',
      'useVrm() must be called inside <TresCanvas>. TresContext was not found.',
    );
  }
}

async function readSourceUrl(
  src: VrmSource,
  revokers: Array<() => void>,
): Promise<string> {
  if (typeof src === 'string') return safeNormalizeUrl(src);
  if (typeof Blob !== 'undefined' && src instanceof Blob) {
    const url = URL.createObjectURL(src);
    revokers.push(() => URL.revokeObjectURL(url));
    return url;
  }
  if (src instanceof ArrayBuffer) {
    const blob = new Blob([src], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    revokers.push(() => URL.revokeObjectURL(url));
    return url;
  }
  throw new TresVrmError('E_VRM_UNSUPPORTED_SOURCE', 'Unsupported VRM source.');
}

async function loadOnce(
  source: VrmSource,
  options: VrmOptions,
  onProgress: (p: number) => void,
  ctx: LoadContext,
): Promise<VRM> {
  const revokers: Array<() => void> = [];
  try {
    const url = await readSourceUrl(source, revokers);
    const { loader } = await useVrmLoaderAsync({});
    const gltf = await new Promise<GLTF>((resolve, reject) => {
      loader.load(
        url,
        (g) => resolve(g),
        (event) => {
          if (event.lengthComputable && event.total > 0) {
            onProgress(Math.min(1, event.loaded / event.total));
          }
        },
        (err) => reject(err),
      );
    });
    if (ctx.cancelled) throw new TresVrmError('E_VRM_DISPOSED', 'Load cancelled.');
    const vrm = (gltf.userData as { vrm?: VRM }).vrm;
    if (!vrm) {
      throw new TresVrmError('E_VRM_INVALID', 'glTF does not include a VRM extension.');
    }
    onProgress(1);
    return vrm;
  } catch (err) {
    if (err instanceof TresVrmError) throw err;
    throw new TresVrmError(
      'E_VRM_LOAD',
      `Failed to load VRM: ${(err as Error)?.message ?? String(err)}`,
      { cause: err },
    );
  } finally {
    for (const r of revokers) {
      try {
        r();
      } catch {
        // noop
      }
    }
  }
}

export function useVrm(
  source: MaybeRefOrGetter<VrmSource>,
  options: VrmOptions = {},
): UseVrmReturn {
  warnIfOutsideTresCanvas();
  const vrm: Ref<VrmInstance | null> = shallowRef<VrmInstance | null>(null);
  const status = ref<LoadStatus>('idle');
  const progress = ref(0);
  const error = ref<Error | null>(null);

  let activeCtx: LoadContext | null = null;

  async function run(): Promise<void> {
    const src = toValue(source);
    if (src === null || src === undefined) {
      vrm.value = null;
      status.value = 'idle';
      progress.value = 0;
      error.value = null;
      return;
    }

    if (activeCtx) activeCtx.cancelled = true;
    const ctx: LoadContext = { cancelled: false };
    activeCtx = ctx;

    status.value = 'loading';
    progress.value = 0;
    error.value = null;

    const useCache = options.cache !== false;
    const cacheKey = useCache ? sourceCacheKey(src) : null;
    const cache = getVrmCache();

    try {
      let promise: Promise<VRM>;
      if (cacheKey && cache.get(cacheKey)) {
        promise = cache.get(cacheKey) as Promise<VRM>;
      } else {
        promise = loadOnce(src, options, (p) => {
          progress.value = p;
          options.onProgress?.(p);
        }, ctx);
        if (cacheKey) cache.set(cacheKey, promise);
      }
      const loaded = await promise;
      if (ctx.cancelled) return;
      const { vrm: normalized } = normalizeVrm(loaded, options.compat ?? 'auto');
      vrm.value = normalized;
      status.value = 'loaded';
      progress.value = 1;
    } catch (err) {
      if (ctx.cancelled) return;
      if (cacheKey) deleteVrmCacheEntry(cacheKey);
      const e = err instanceof Error ? err : new Error(String(err));
      error.value = e;
      status.value = 'error';
      devWarn(`load-error:${cacheKey ?? 'blob'}`, e.message);
    }
  }

  function disposeCurrent(): void {
    if (!vrm.value) return;
    try {
      disposeObject3D(vrm.value.scene);
    } catch {
      // noop
    }
    vrm.value = null;
  }

  watch(
    () => toValue(source),
    () => {
      void run();
    },
    { immediate: true },
  );

  onScopeDispose(() => {
    if (activeCtx) activeCtx.cancelled = true;
    disposeCurrent();
  });

  return {
    vrm,
    status,
    progress,
    error,
    async reload() {
      const src = toValue(source);
      const key = src ? sourceCacheKey(src) : null;
      if (key) deleteVrmCacheEntry(key);
      await run();
    },
    dispose: disposeCurrent,
  };
}
