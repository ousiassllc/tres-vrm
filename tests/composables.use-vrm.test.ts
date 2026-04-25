import { describe, expect, mock, test } from 'bun:test';
import { effectScope, nextTick } from 'vue';
import { Group } from 'three';
import type { VRM } from '@pixiv/three-vrm';

type LoaderCallback = (gltf: { userData: { vrm: VRM | null }; scene: Group; animations: never[] }) => void;
type ErrorCallback = (e: Error) => void;
type ProgressCallback = (e: { loaded: number; total: number; lengthComputable: boolean }) => void;

let nextLoadHandler: ((ok: LoaderCallback, progress: ProgressCallback, fail: ErrorCallback) => void) | null = null;

const mockLoader = {
  load: (
    _url: string,
    ok: LoaderCallback,
    progress: ProgressCallback,
    fail: ErrorCallback,
  ): void => {
    if (!nextLoadHandler) throw new Error('test forgot to set nextLoadHandler');
    nextLoadHandler(ok, progress, fail);
  },
};
mock.module('../src/composables/core/use-vrm-loader', () => ({
  useVrmLoaderAsync: async () => ({ loader: mockLoader }),
  useVrmLoader: async () => ({ loader: mockLoader }),
}));

const { useVrm } = await import('../src/composables/core/use-vrm');
const { clearVrmCache } = await import('../src/composables/core/cache');

function buildFakeVrm(): VRM {
  return { meta: {}, scene: new Group() } as unknown as VRM;
}

describe('useVrm', () => {
  test('URL を渡すと loaded ステータスに到達し vrm が公開される', async () => {
    clearVrmCache();
    const fake = buildFakeVrm();
    nextLoadHandler = (ok, progress) => {
      progress({ loaded: 50, total: 100, lengthComputable: true });
      ok({ userData: { vrm: fake }, scene: fake.scene, animations: [] });
    };
    const scope = effectScope();
    let result: ReturnType<typeof useVrm> | null = null;
    scope.run(() => {
      result = useVrm(() => 'http://example.com/a.vrm', { cache: false });
    });
    await nextTick();
    await new Promise((r) => setTimeout(r, 5));
    expect(result!.status.value).toBe('loaded');
    expect(result!.vrm.value).toBe(fake);
    expect(result!.progress.value).toBe(1);
    scope.stop();
  });

  test('VRM extension が欠けていると E_VRM_INVALID で error になる', async () => {
    clearVrmCache();
    nextLoadHandler = (ok) => {
      ok({ userData: { vrm: null }, scene: new Group(), animations: [] });
    };
    const scope = effectScope();
    let result: ReturnType<typeof useVrm> | null = null;
    scope.run(() => {
      result = useVrm(() => 'http://example.com/missing.vrm', { cache: false });
    });
    await nextTick();
    await new Promise((r) => setTimeout(r, 5));
    expect(result!.status.value).toBe('error');
    expect(result!.error.value?.message ?? '').toContain('VRM');
    scope.stop();
  });

  test('loader 失敗は E_VRM_LOAD として包まれる', async () => {
    clearVrmCache();
    nextLoadHandler = (_ok, _progress, fail) => {
      fail(new Error('network kaboom'));
    };
    const scope = effectScope();
    let result: ReturnType<typeof useVrm> | null = null;
    scope.run(() => {
      result = useVrm(() => 'http://example.com/broken.vrm', { cache: false });
    });
    await nextTick();
    await new Promise((r) => setTimeout(r, 5));
    expect(result!.status.value).toBe('error');
    expect(result!.error.value?.message ?? '').toContain('Failed to load VRM');
    scope.stop();
  });

  test('reload() は cache を破棄して再ロードする', async () => {
    clearVrmCache();
    let calls = 0;
    nextLoadHandler = (ok) => {
      calls++;
      ok({ userData: { vrm: buildFakeVrm() }, scene: new Group(), animations: [] });
    };
    const scope = effectScope();
    let result: ReturnType<typeof useVrm> | null = null;
    scope.run(() => {
      result = useVrm(() => 'http://example.com/r.vrm', { cache: true });
    });
    await nextTick();
    await new Promise((r) => setTimeout(r, 5));
    await result!.reload();
    await new Promise((r) => setTimeout(r, 5));
    expect(calls).toBe(2);
    scope.stop();
  });

  test('dispose() は vrm を null に戻す', async () => {
    clearVrmCache();
    nextLoadHandler = (ok) => {
      ok({ userData: { vrm: buildFakeVrm() }, scene: new Group(), animations: [] });
    };
    const scope = effectScope();
    let result: ReturnType<typeof useVrm> | null = null;
    scope.run(() => {
      result = useVrm(() => 'http://example.com/d.vrm', { cache: false });
    });
    await nextTick();
    await new Promise((r) => setTimeout(r, 5));
    expect(result!.vrm.value).not.toBeNull();
    result!.dispose();
    expect(result!.vrm.value).toBeNull();
    scope.stop();
  });
});
