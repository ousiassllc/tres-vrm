import type { VRM } from '@pixiv/three-vrm';
import type { CompatMode } from '../types';
import { devWarn } from '../utils/dev';
import { TresVrmError } from '../utils/error';
import { mapExpressionName } from './expression-map';

export function detectVrmVersion(vrm: VRM | null | undefined): 'v0' | 'v1' {
  if (!vrm) return 'v1';
  const meta = vrm.meta as unknown as Record<string, unknown> | undefined;
  if (meta && typeof meta.metaVersion === 'string') return 'v1';
  if (meta && (meta.authors || meta.licenseUrl)) return 'v1';
  return 'v0';
}

export interface NormalizeResult {
  vrm: VRM;
  version: 'v0' | 'v1';
  mode: CompatMode;
}

export function normalizeVrm(vrm: VRM, mode: CompatMode = 'auto'): NormalizeResult {
  const detected = detectVrmVersion(vrm);
  const resolved = mode === 'auto' ? detected : mode;

  // 利用者が compat='v1' を強制したのに 0.x を渡された (0.x → 1.0 のメタ
  // 構造変換は本ライブラリ範囲外のため吸収できない) → 明示的に E_VRM_COMPAT。
  if (mode === 'v1' && detected === 'v0') {
    throw new TresVrmError(
      'E_VRM_COMPAT',
      'compat="v1" was requested but a VRM 0.x file was loaded; meta/expression schema cannot be coerced to 1.0 in-library.',
    );
  }
  if (mode === 'v0' && detected === 'v1') {
    throw new TresVrmError(
      'E_VRM_COMPAT',
      'compat="v0" was requested but a VRM 1.0 file was loaded; downgrading 1.0 → 0.x is not supported.',
    );
  }

  if (resolved === 'v0' && detected === 'v0') {
    devWarn(
      'compat:v0',
      'Loaded VRM 0.x; expression keys will be normalized to 1.0 names (e.g. "joy" → "happy").',
    );
  }
  return { vrm, version: detected, mode: resolved };
}

/**
 * 1.0 にしか存在しないキーを VRM 0.x で要求した場合 (例: `relaxed` / `surprised`) に
 * E_VRM_COMPAT を throw する。VRM 0.x には等価表現が存在しないため。
 */
const V0_UNSUPPORTED_EXPRESSIONS = new Set(['relaxed', 'surprised']);

export function resolveExpressionName(name: string, version: 'v0' | 'v1'): string {
  if (version === 'v0') {
    if (V0_UNSUPPORTED_EXPRESSIONS.has(name)) {
      throw new TresVrmError(
        'E_VRM_COMPAT',
        `Expression "${name}" exists in VRM 1.0 but has no equivalent in 0.x; map it manually before applying.`,
      );
    }
    return mapExpressionName(name, 'v0->v1');
  }
  return name;
}
