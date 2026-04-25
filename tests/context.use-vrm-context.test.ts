import { describe, expect, test } from 'bun:test';
import { defineComponent, h, provide, ref } from 'vue';
import { TresVrmError } from '../src/utils/error';
import { VrmContextKey, type VrmContextValue } from '../src/context/keys';
import { useVrmContext, tryUseVrmContext } from '../src/context/use-vrm-context';
import { mountIn } from './helpers/mount';

describe('useVrmContext', () => {
  test('<TresVrm> の外で呼ぶと E_VRM_NO_CONTEXT を投げる', () => {
    const Child = defineComponent({
      setup() {
        useVrmContext();
        return () => h('span');
      },
    });
    expect(() => mountIn(Child)).toThrow(TresVrmError);
  });

  test('provide された context を返す', () => {
    let captured: VrmContextValue | null = null;
    const Child = defineComponent({
      setup() {
        captured = useVrmContext();
        return () => h('span');
      },
    });
    const Parent = defineComponent({
      setup() {
        const ctx: VrmContextValue = {
          vrm: ref(null),
          status: ref('idle'),
          progress: ref(0),
          error: ref(null),
          version: ref('v1'),
          reloadToken: ref(0),
          reload: () => {},
        };
        provide(VrmContextKey, ctx);
        return () => h(Child);
      },
    });
    const m = mountIn(Parent);
    expect(captured).not.toBeNull();
    expect(captured!.status.value).toBe('idle');
    m.unmount();
  });

  test('tryUseVrmContext は外で null を返す', () => {
    let captured: VrmContextValue | null | undefined = undefined;
    const Child = defineComponent({
      setup() {
        captured = tryUseVrmContext();
        return () => h('span');
      },
    });
    const m = mountIn(Child);
    expect(captured).toBeNull();
    m.unmount();
  });
});
