import { describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import { Group, Object3D } from 'three';
import { ref, shallowRef } from 'vue';
import TresVrmInspector from '../src/components/devtools/TresVrmInspector.vue';
import type { ExpressionStateValue, VrmContextValue } from '../src/context/keys';

function fakeVrm(): unknown {
  const head = new Group();
  head.name = 'head';
  head.position.set(0, 1.6, 0);
  const hips = new Group();
  hips.name = 'hips';
  hips.add(head);
  return {
    meta: { metaVersion: '1.0', name: 'A', authors: ['x'] },
    expressionManager: {
      expressions: [{ expressionName: 'happy', weight: 0.3 }],
    },
    humanoid: {
      getNormalizedBoneNode: (n: string) => (n === 'hips' ? (hips as unknown as Object3D) : null),
    },
  };
}

describe('<TresVrmInspector> SFC mount', () => {
  test('vrm prop を渡すと Meta / Expressions / Bones セクションを描画する', () => {
    const vrm = shallowRef(fakeVrm() as never);
    const wrapper = mount(TresVrmInspector, {
      props: { enabled: true, vrm: vrm as never },
    });
    const headings = wrapper.findAll('h4').map((h) => h.text());
    expect(headings).toContain('Meta');
    expect(headings).toContain('Expressions');
    expect(headings).toContain('Bones');
    const boneNames = wrapper.findAll('.bone-tree-node .name').map((n) => n.text());
    expect(boneNames.some((n) => n.includes('hips'))).toBe(true);
  });

  test('enabled=false なら何も描画しない', () => {
    const vrm = shallowRef(fakeVrm() as never);
    const wrapper = mount(TresVrmInspector, {
      props: { enabled: false, vrm: vrm as never },
    });
    expect(wrapper.find('.tres-vrm-inspector').exists()).toBe(false);
  });

  test('expression prop の set がスライダ操作で呼ばれる', async () => {
    const calls: Array<[string, number]> = [];
    const expression: ExpressionStateValue = {
      values: new Map(),
      set: (n, v) => calls.push([n as string, v]),
      setMany: () => {},
      reset: () => {},
    };
    const vrm = shallowRef(fakeVrm() as never);
    const wrapper = mount(TresVrmInspector, {
      props: {
        enabled: true,
        vrm: vrm as never,
        expression: expression as never,
      },
    });
    const range = wrapper.find('input[type="range"]').element as HTMLInputElement;
    range.value = '0.6';
    range.dispatchEvent(new Event('input'));
    expect(calls).toEqual([['happy', 0.6]]);
  });

  test('panel prop で data-panel 属性が切り替わる', () => {
    const vrm = shallowRef(fakeVrm() as never);
    const wrapper = mount(TresVrmInspector, {
      props: { enabled: true, vrm: vrm as never, panel: 'left' },
    });
    expect(wrapper.find('.tres-vrm-inspector').attributes('data-panel')).toBe('left');
  });

  test('vrm が無く inject context もない場合は描画されない', () => {
    const wrapper = mount(TresVrmInspector, { props: { enabled: true } });
    expect(wrapper.find('.tres-vrm-inspector').exists()).toBe(false);
    void ref;
  });
});

// satisfies type-only import (avoid unused-warning)
void ({} as VrmContextValue);
