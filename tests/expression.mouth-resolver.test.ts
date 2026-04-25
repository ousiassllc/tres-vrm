import { describe, expect, test } from 'bun:test';
import { Bone } from 'three';
import type { VRM } from '@pixiv/three-vrm';
import { resolveMouth } from '../src/composables/expression/mouth-resolver';

function fakeVrm(opts: {
  expressions?: string[];
  jaw?: Bone | null;
}): VRM {
  return {
    meta: { metaVersion: '1.0' },
    expressionManager: {
      expressions: (opts.expressions ?? []).map((expressionName) => ({ expressionName })),
      setValue: () => {},
    },
    humanoid: {
      getNormalizedBoneNode: (n: string) => (n === 'jaw' ? opts.jaw ?? null : null),
    },
  } as unknown as VRM;
}

describe('resolveMouth', () => {
  test('uses requested shapes when all are registered', () => {
    const v = fakeVrm({ expressions: ['aa', 'ih', 'ou', 'ee', 'oh'] });
    const r = resolveMouth(v, ['aa', 'ih', 'ou', 'ee', 'oh']);
    expect(r.mode).toBe('expressions');
    expect(r.shapes).toEqual(['aa', 'ih', 'ou', 'ee', 'oh']);
  });

  test('drops requested shapes that are missing', () => {
    const v = fakeVrm({ expressions: ['aa'] });
    const r = resolveMouth(v, ['aa', 'ih', 'ou', 'ee', 'oh']);
    expect(r.mode).toBe('expressions');
    expect(r.shapes).toEqual(['aa']);
  });

  test('falls back to a generic single mouth shape', () => {
    const v = fakeVrm({ expressions: ['mouthOpen'] });
    const r = resolveMouth(v, ['aa', 'ih', 'ou', 'ee', 'oh']);
    expect(r.mode).toBe('expressions');
    expect(r.shapes).toEqual(['mouthOpen']);
  });

  test('falls back to jaw bone when no expressions found', () => {
    const jaw = new Bone();
    const v = fakeVrm({ expressions: [], jaw });
    const r = resolveMouth(v, ['aa', 'ih', 'ou', 'ee', 'oh']);
    expect(r.mode).toBe('jaw');
    expect(r.jawBone).toBe(jaw);
  });

  test('disables when no expressions and no jaw', () => {
    const v = fakeVrm({ expressions: [], jaw: null });
    const r = resolveMouth(v, ['aa', 'ih', 'ou', 'ee', 'oh']);
    expect(r.mode).toBe('disabled');
  });
});
