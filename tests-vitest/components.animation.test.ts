import { describe, expect, test } from 'vitest';
import { defineComponent, h, provide, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { AnimationClip } from 'three';
import TresVrmAnimation from '../src/components/animation/TresVrmAnimation.vue';
import { AnimationStateKey, type AnimationStateValue } from '../src/context/keys';
import type { VrmAnimationSource } from '../src/types';

interface Calls {
  crossfade: Array<[VrmAnimationSource, number]>;
  play: Array<[VrmAnimationSource | undefined, { fadeInMs?: number } | undefined]>;
  pause: number;
  stop: number;
  setTimeScale: number[];
  loopHandlers: Array<(e: { name: string | null; count: number }) => void>;
  finishHandlers: Array<(e: { name: string | null }) => void>;
}

function makeState(): { state: AnimationStateValue; calls: Calls } {
  const calls: Calls = {
    crossfade: [],
    play: [],
    pause: 0,
    stop: 0,
    setTimeScale: [],
    loopHandlers: [],
    finishHandlers: [],
  };
  const state: AnimationStateValue = {
    current: ref(null),
    play: async (src, opts) => {
      calls.play.push([src, opts]);
    },
    crossfade: async (to, ms) => {
      calls.crossfade.push([to, ms]);
    },
    pause: () => {
      calls.pause++;
    },
    stop: () => {
      calls.stop++;
    },
    registerClip: () => {},
    removeClip: () => {},
    onLoop: (h) => {
      calls.loopHandlers.push(h);
      return () => {};
    },
    onFinish: (h) => {
      calls.finishHandlers.push(h);
      return () => {};
    },
    setTimeScale: (s) => {
      calls.setTimeScale.push(s);
    },
  };
  return { state, calls };
}

function mountWith(state: AnimationStateValue, props: Record<string, unknown>) {
  const Parent = defineComponent({
    setup() {
      provide(AnimationStateKey, state);
      return () => h(TresVrmAnimation, props as never);
    },
  });
  return mount(Parent);
}

describe('<TresVrmAnimation> SFC mount', () => {
  test('mount で props.src を crossfade に流す', () => {
    const { state, calls } = makeState();
    const url = 'https://example.com/wave.vrma';
    mountWith(state, { src: url, fadeInMs: 500 });
    expect(calls.crossfade).toEqual([[url, 500]]);
  });

  test('AnimationClip 直渡しでも crossfade される', () => {
    const { state, calls } = makeState();
    const clip = new AnimationClip('test', 0.5, []);
    mountWith(state, { src: clip });
    expect(calls.crossfade).toHaveLength(1);
    expect(calls.crossfade[0]?.[0]).toBe(clip);
  });

  test('paused=true で pause、false で play(undefined) が呼ばれる', async () => {
    const { state, calls } = makeState();
    const paused = ref(false);
    const Parent = defineComponent({
      setup() {
        provide(AnimationStateKey, state);
        return () => h(TresVrmAnimation, { src: 'a.vrma', paused: paused.value });
      },
    });
    const wrapper = mount(Parent);
    paused.value = true;
    await wrapper.vm.$nextTick();
    expect(calls.pause).toBe(1);
    paused.value = false;
    await wrapper.vm.$nextTick();
    expect(calls.play).toHaveLength(1);
    expect(calls.play[0]?.[0]).toBeUndefined();
  });

  test('timeScale 変更で setTimeScale が呼ばれる', async () => {
    const { state, calls } = makeState();
    const ts = ref(1);
    const Parent = defineComponent({
      setup() {
        provide(AnimationStateKey, state);
        return () => h(TresVrmAnimation, { src: 'a.vrma', timeScale: ts.value });
      },
    });
    const wrapper = mount(Parent);
    expect(calls.setTimeScale).toEqual([1]);
    ts.value = 2;
    await wrapper.vm.$nextTick();
    expect(calls.setTimeScale).toEqual([1, 2]);
  });

  test('current が変わると start イベントが emit される', async () => {
    const { state } = makeState();
    const Parent = defineComponent({
      setup() {
        provide(AnimationStateKey, state);
        return () => h(TresVrmAnimation, { src: 'x.vrma' });
      },
    });
    const wrapper = mount(Parent);
    state.current.value = 'idle';
    await wrapper.vm.$nextTick();
    state.current.value = 'wave';
    await wrapper.vm.$nextTick();
    // start は子コンポーネント側で emit されるので、wrapper.findComponent で検証
    const child = wrapper.findComponent(TresVrmAnimation);
    expect(child.emitted('start')).toBeDefined();
    const events = child.emitted('start') as Array<[{ name: string }]>;
    expect(events.map((e) => e[0].name)).toEqual(['idle', 'wave']);
  });

  test('onLoop 経由で loop イベントが emit される', async () => {
    const { state, calls } = makeState();
    const Parent = defineComponent({
      setup() {
        provide(AnimationStateKey, state);
        return () => h(TresVrmAnimation, { src: 'x.vrma', loop: true });
      },
    });
    const wrapper = mount(Parent);
    expect(calls.loopHandlers).toHaveLength(1);
    calls.loopHandlers[0]?.({ name: 'walk', count: 3 });
    await wrapper.vm.$nextTick();
    const child = wrapper.findComponent(TresVrmAnimation);
    const events = child.emitted('loop') as Array<[{ count: number }]> | undefined;
    expect(events?.[0]?.[0]).toEqual({ count: 3 });
  });

  test('unmount で onLoop / onFinish の解除関数が呼ばれる', () => {
    const offCalls = { loop: 0, finish: 0 };
    const state: AnimationStateValue = {
      current: ref(null),
      play: async () => {},
      crossfade: async () => {},
      pause: () => {},
      stop: () => {},
      registerClip: () => {},
      removeClip: () => {},
      onLoop: () => () => {
        offCalls.loop++;
      },
      onFinish: () => () => {
        offCalls.finish++;
      },
      setTimeScale: () => {},
    };
    const wrapper = mountWith(state, { src: 'x.vrma' });
    wrapper.unmount();
    expect(offCalls.loop).toBe(1);
    expect(offCalls.finish).toBe(1);
  });
});
