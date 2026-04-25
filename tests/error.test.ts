import { describe, expect, test } from 'bun:test';
import { TresVrmError, isTresVrmError } from '../src/utils/error';

describe('TresVrmError', () => {
  test('carries code and cause', () => {
    const cause = new Error('underlying');
    const err = new TresVrmError('E_VRM_LOAD', 'failed', { cause });
    expect(err.code).toBe('E_VRM_LOAD');
    expect(err.cause).toBe(cause);
    expect(err.name).toBe('TresVrmError');
    expect(isTresVrmError(err)).toBe(true);
    expect(isTresVrmError(new Error('x'))).toBe(false);
  });
});
