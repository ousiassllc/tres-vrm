import { describe, expect, test } from 'bun:test';
import type { VRM } from '@pixiv/three-vrm';
import { normalizeVrm, resolveExpressionName } from '../src/compat/normalize';
import { TresVrmError } from '../src/utils/error';

function vrmV1(): VRM {
  return { meta: { metaVersion: '1.0', name: 'A', authors: ['x'] } } as unknown as VRM;
}
function vrmV0(): VRM {
  return { meta: { title: 'old', author: 'y' } } as unknown as VRM;
}

describe('normalizeVrm', () => {
  test('auto + v1 vrm → v1 として解決', () => {
    const r = normalizeVrm(vrmV1(), 'auto');
    expect(r.version).toBe('v1');
    expect(r.mode).toBe('v1');
  });

  test('auto + v0 vrm → v0 として解決 (warn 付き)', () => {
    const r = normalizeVrm(vrmV0(), 'auto');
    expect(r.version).toBe('v0');
    expect(r.mode).toBe('v0');
  });

  test('compat="v1" を v0 vrm に当てると E_VRM_COMPAT を throw', () => {
    expect(() => normalizeVrm(vrmV0(), 'v1')).toThrow(TresVrmError);
    try {
      normalizeVrm(vrmV0(), 'v1');
    } catch (e) {
      expect((e as TresVrmError).code).toBe('E_VRM_COMPAT');
    }
  });

  test('compat="v0" を v1 vrm に当てると E_VRM_COMPAT を throw', () => {
    expect(() => normalizeVrm(vrmV1(), 'v0')).toThrow(TresVrmError);
  });
});

describe('resolveExpressionName', () => {
  test('v0 → v1 マップで joy → happy', () => {
    expect(resolveExpressionName('joy', 'v0')).toBe('happy');
  });

  test('v1 はパススルー', () => {
    expect(resolveExpressionName('happy', 'v1')).toBe('happy');
    expect(resolveExpressionName('relaxed', 'v1')).toBe('relaxed');
  });

  test('v0 で 1.0 にしかない expression を要求すると E_VRM_COMPAT', () => {
    expect(() => resolveExpressionName('relaxed', 'v0')).toThrow(TresVrmError);
    expect(() => resolveExpressionName('surprised', 'v0')).toThrow(TresVrmError);
    try {
      resolveExpressionName('relaxed', 'v0');
    } catch (e) {
      expect((e as TresVrmError).code).toBe('E_VRM_COMPAT');
    }
  });
});
