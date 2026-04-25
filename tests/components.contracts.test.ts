// SFC を import すると bun test が .vue を解釈できないため、
// ここでは「コンポーネントの責務 = provide された state を inject して書き込む」
// という契約だけを defineComponent で再現してテストする。
// SFC 自体の挙動は playground での E2E に任せる。
import { describe, expect, test } from 'bun:test';
import { defineComponent, h, inject, provide, ref, watch } from 'vue';
import {
  ExpressionStateKey,
  LookAtStateKey,
  SpringBoneStateKey,
  VrmContextKey,
  type ExpressionStateValue,
  type LookAtStateValue,
  type SpringBoneStateValue,
  type VrmContextValue,
} from '../src/context/keys';
import { mountIn } from './helpers/mount';

describe('component contracts (provide/inject keys)', () => {
  test('ExpressionStateKey で provide → inject → state.set が呼ばれる', () => {
    const sets: Array<[string, number]> = [];
    const state: ExpressionStateValue = {
      values: new Map(),
      set: (n, v) => sets.push([n as string, v]),
      setMany: () => {},
      reset: () => {},
    };
    const Child = defineComponent({
      setup() {
        const s = inject(ExpressionStateKey)!;
        const value = ref(0.4);
        watch(value, (v) => s.set('happy', v), { immediate: true });
        return () => h('span');
      },
    });
    const Parent = defineComponent({
      setup() {
        provide(ExpressionStateKey, state);
        return () => h(Child);
      },
    });
    const m = mountIn(Parent);
    expect(sets).toEqual([['happy', 0.4]]);
    m.unmount();
  });

  test('LookAtStateKey で provide すると子の watch が target を書き換えられる', () => {
    const state: LookAtStateValue = {
      target: ref(null),
      enabled: ref(true),
      rangeYawDeg: ref(90),
      rangePitchDeg: ref(45),
    };
    const Child = defineComponent({
      setup() {
        const s = inject(LookAtStateKey)!;
        s.target.value = 'pointer';
        s.rangeYawDeg.value = 60;
        return () => h('span');
      },
    });
    const Parent = defineComponent({
      setup() {
        provide(LookAtStateKey, state);
        return () => h(Child);
      },
    });
    const m = mountIn(Parent);
    expect(state.target.value).toBe('pointer');
    expect(state.rangeYawDeg.value).toBe(60);
    m.unmount();
  });

  test('SpringBoneStateKey で provide すると子から有効/無効を切替できる', () => {
    const state: SpringBoneStateValue = {
      enabled: ref(true),
      stiffness: ref(1),
      drag: ref(0.4),
      gravityDir: ref({ x: 0, y: -1, z: 0 } as never),
      gravityPower: ref(0),
      collidersEnabled: ref(true),
    };
    const Child = defineComponent({
      setup() {
        const s = inject(SpringBoneStateKey)!;
        s.enabled.value = false;
        return () => h('span');
      },
    });
    const Parent = defineComponent({
      setup() {
        provide(SpringBoneStateKey, state);
        return () => h(Child);
      },
    });
    const m = mountIn(Parent);
    expect(state.enabled.value).toBe(false);
    m.unmount();
  });

  test('VrmContextKey は status と reload を子に届ける', () => {
    const reloadCalls: number[] = [];
    const ctx: VrmContextValue = {
      vrm: ref(null),
      status: ref('loaded'),
      progress: ref(1),
      error: ref(null),
      version: ref('v1'),
      reloadToken: ref(0),
      reload: () => {
        reloadCalls.push(Date.now());
      },
    };
    const Child = defineComponent({
      setup() {
        const c = inject(VrmContextKey)!;
        expect(c.status.value).toBe('loaded');
        c.reload();
        return () => h('span');
      },
    });
    const Parent = defineComponent({
      setup() {
        provide(VrmContextKey, ctx);
        return () => h(Child);
      },
    });
    const m = mountIn(Parent);
    expect(reloadCalls).toHaveLength(1);
    m.unmount();
  });
});
