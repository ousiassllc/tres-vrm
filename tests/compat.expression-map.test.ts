import { describe, expect, test } from 'bun:test';
import { mapExpressionName, EXPRESSION_V0_TO_V1 } from '../src/compat/expression-map';

describe('expression-map', () => {
  test('maps 0.x → 1.0', () => {
    expect(mapExpressionName('joy', 'v0->v1')).toBe('happy');
    expect(mapExpressionName('a', 'v0->v1')).toBe('aa');
    expect(mapExpressionName('blink_l', 'v0->v1')).toBe('blinkLeft');
  });

  test('maps 1.0 → 0.x', () => {
    expect(mapExpressionName('happy', 'v1->v0')).toBe('joy');
    expect(mapExpressionName('aa', 'v1->v0')).toBe('a');
  });

  test('returns input for unknown keys', () => {
    expect(mapExpressionName('custom', 'v0->v1')).toBe('custom');
  });

  test('contains expected keys', () => {
    expect(EXPRESSION_V0_TO_V1.joy).toBe('happy');
    expect(EXPRESSION_V0_TO_V1.fun).toBe('happy');
    expect(EXPRESSION_V0_TO_V1.sorrow).toBe('sad');
  });
});
