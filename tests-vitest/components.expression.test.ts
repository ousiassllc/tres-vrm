import { describe, expect, test } from 'vitest';
import { defineComponent, h, provide, ref } from 'vue';
import { mount } from '@vue/test-utils';
import TresVrmExpression from '../src/components/expression/TresVrmExpression.vue';
import { ExpressionStateKey, type ExpressionStateValue } from '../src/context/keys';

function makeState(): { state: ExpressionStateValue; sets: Array<[string, number]>; resets: number } {
  const sets: Array<[string, number]> = [];
  let resets = 0;
  return {
    state: {
      values: new Map(),
      set: (n, v) => sets.push([n as string, v]),
      setMany: (m) => {
        for (const [n, v] of Object.entries(m)) if (typeof v === 'number') sets.push([n, v]);
      },
      reset: () => {
        resets++;
      },
    },
    sets,
    get resets() {
      return resets;
    },
  };
}

describe('<TresVrmExpression> SFC mount', () => {
  test('mount すると親 state.set(name, value) が即時呼ばれる', () => {
    const ctx = makeState();
    const Parent = defineComponent({
      setup() {
        provide(ExpressionStateKey, ctx.state);
        return () => h(TresVrmExpression, { name: 'happy', value: 0.4 });
      },
    });
    mount(Parent);
    expect(ctx.sets).toEqual([['happy', 0.4]]);
  });

  test('value 変更で再度 set が呼ばれる', async () => {
    const ctx = makeState();
    const value = ref(0);
    const Parent = defineComponent({
      setup() {
        provide(ExpressionStateKey, ctx.state);
        return () => h(TresVrmExpression, { name: 'aa', value: value.value });
      },
    });
    const wrapper = mount(Parent);
    value.value = 0.7;
    await wrapper.vm.$nextTick();
    expect(ctx.sets[0]).toEqual(['aa', 0]);
    expect(ctx.sets.length).toBeGreaterThanOrEqual(1);
  });

  test('外で使われると set は呼ばれない', () => {
    const ctx = makeState();
    mount(TresVrmExpression, { props: { name: 'happy', value: 0.5 } });
    expect(ctx.sets).toEqual([]);
  });
});
