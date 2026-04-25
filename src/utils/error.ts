export type TresVrmErrorCode =
  | 'E_VRM_NO_CONTEXT'
  | 'E_VRM_LOAD'
  | 'E_VRM_INVALID'
  | 'E_VRM_COMPAT'
  | 'E_RETARGET_BONE'
  | 'E_VRM_UNSUPPORTED_SOURCE'
  | 'E_VRM_DISPOSED';

export interface TresVrmErrorInit {
  cause?: unknown;
}

export class TresVrmError extends Error {
  readonly code: TresVrmErrorCode;
  override readonly cause?: unknown;

  constructor(code: TresVrmErrorCode, message: string, init?: TresVrmErrorInit) {
    super(message);
    this.name = 'TresVrmError';
    this.code = code;
    if (init?.cause !== undefined) this.cause = init.cause;
  }
}

export function isTresVrmError(value: unknown): value is TresVrmError {
  return value instanceof TresVrmError;
}
