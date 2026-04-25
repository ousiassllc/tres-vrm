import { describe, expect, test } from 'bun:test';
import { effectScope } from 'vue';
import type { VRM } from '@pixiv/three-vrm';
import { useVrmMeta } from '../src/composables/core/use-vrm-meta';

describe('useVrmMeta', () => {
  test('null vrm の時は null', () => {
    const scope = effectScope();
    scope.run(() => {
      const meta = useVrmMeta(() => null);
      expect(meta.value).toBeNull();
    });
    scope.stop();
  });

  test('VRM 1.0 の meta から title/author を取り出す', () => {
    const scope = effectScope();
    scope.run(() => {
      const vrm = {
        meta: {
          metaVersion: '1.0',
          name: 'Avatar',
          authors: ['A', 'B'],
          version: '1',
          thumbnailImage: { src: 't.png' },
        },
      } as unknown as VRM;
      const meta = useVrmMeta(() => vrm);
      expect(meta.value?.title).toBe('Avatar');
      expect(meta.value?.author).toBe('A, B');
      expect(meta.value?.thumbnail).toBe('t.png');
    });
    scope.stop();
  });
});
