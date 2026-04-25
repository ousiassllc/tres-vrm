import type { VRM } from '@pixiv/three-vrm';
import type { CompatMode } from '../types';
import { devWarn } from '../utils/dev';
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

  if (resolved === 'v0' && detected === 'v0') {
    devWarn(
      'compat:v0',
      'Loaded VRM 0.x; expression keys will be normalized to 1.0 names (e.g. "joy" → "happy").',
    );
  }
  return { vrm, version: detected, mode: resolved };
}

export function resolveExpressionName(name: string, version: 'v0' | 'v1'): string {
  if (version === 'v0') return mapExpressionName(name, 'v0->v1');
  return name;
}
