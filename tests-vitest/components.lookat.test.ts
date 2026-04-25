import { describe, expect, test } from 'vitest';
import { defineComponent, h, provide, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { Vector3 } from 'three';
import TresVrmLookAt from '../src/components/lookat/TresVrmLookAt.vue';
import { LookAtStateKey, type LookAtStateValue } from '../src/context/keys';

function makeState(): LookAtStateValue {
  return {
    target: ref(null),
    enabled: ref(true),
    rangeYawDeg: ref(90),
    rangePitchDeg: ref(45),
  };
}

describe('<TresVrmLookAt> SFC mount', () => {
  test('Props を inject 状態に転写する', () => {
    const state = makeState();
    const Parent = defineComponent({
      setup() {
        provide(LookAtStateKey, state);
        return () =>
          h(TresVrmLookAt, {
            target: 'pointer' as const,
            enabled: false,
            rangeYawDeg: 60,
            rangePitchDeg: 30,
          });
      },
    });
    mount(Parent);
    expect(state.target.value).toBe('pointer');
    expect(state.enabled.value).toBe(false);
    expect(state.rangeYawDeg.value).toBe(60);
    expect(state.rangePitchDeg.value).toBe(30);
  });

  test('target に Vector3 を渡すとそのまま state に入る', () => {
    const state = makeState();
    const v = new Vector3(1, 2, 3);
    const Parent = defineComponent({
      setup() {
        provide(LookAtStateKey, state);
        return () => h(TresVrmLookAt, { target: v });
      },
    });
    mount(Parent);
    // Vue が ref に Vector3 を入れる時 reactive 化するので identity ではなく値で確認
    const target = state.target.value as Vector3;
    expect(target.x).toBe(1);
    expect(target.y).toBe(2);
    expect(target.z).toBe(3);
  });
});
