import { describe, expect, test } from 'bun:test';
import { safeNormalizeUrl, isAbsoluteHttpUrl } from '../src/utils/url';
import { TresVrmError } from '../src/utils/error';

describe('url', () => {
  test('rejects javascript: scheme', () => {
    expect(() => safeNormalizeUrl('javascript:alert(1)')).toThrow(TresVrmError);
  });

  test('accepts http and https', () => {
    expect(safeNormalizeUrl('http://example.com/a.vrm')).toBe('http://example.com/a.vrm');
    expect(safeNormalizeUrl('https://example.com/a.vrm')).toBe('https://example.com/a.vrm');
  });

  test('detects absolute http urls', () => {
    expect(isAbsoluteHttpUrl('http://example.com')).toBe(true);
    expect(isAbsoluteHttpUrl('/x')).toBe(false);
  });
});
