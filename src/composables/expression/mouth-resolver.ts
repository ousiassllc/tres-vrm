import type { Object3D } from 'three';
import type { ExpressionName, VrmInstance } from '../../types';
import { detectVrmVersion, resolveExpressionName } from '../../compat/normalize';
import { devWarn } from '../../utils/dev';

export type MouthMode = 'expressions' | 'jaw' | 'disabled';

export interface ResolvedMouth {
  mode: MouthMode;
  shapes: ExpressionName[];
  jawBone: Object3D | null;
}

const FALLBACK_NAMES = [
  // VRM 1.0 (already mapped via compat) — for VRMs that registered partial sets
  'mouth', 'mouthOpen', 'mouth_open', 'mouthA', 'jaw',
  // 0.x leftovers (in case compat layer didn't translate)
  'a', 'mouth_a',
];

function listAvailable(vrm: VrmInstance | null): Set<string> {
  if (!vrm?.expressionManager) return new Set();
  const mgr = vrm.expressionManager as unknown as {
    expressions?: Array<{ expressionName: string }>;
  };
  return new Set((mgr.expressions ?? []).map((e) => e.expressionName));
}

function findJaw(vrm: VrmInstance | null): Object3D | null {
  if (!vrm) return null;
  const humanoid = vrm.humanoid as unknown as {
    getNormalizedBoneNode?: (name: string) => Object3D | null;
  };
  return humanoid.getNormalizedBoneNode?.('jaw') ?? null;
}

export function resolveMouth(
  vrm: VrmInstance | null,
  requested: ExpressionName[],
): ResolvedMouth {
  if (!vrm) return { mode: 'disabled', shapes: [], jawBone: null };
  const available = listAvailable(vrm);
  const version = detectVrmVersion(vrm);

  // 1. requested shapes that actually exist (apply compat name resolution)
  const valid: ExpressionName[] = [];
  for (const r of requested) {
    const resolved = resolveExpressionName(r, version);
    if (available.has(resolved)) valid.push(resolved as ExpressionName);
  }
  if (valid.length > 0) {
    return { mode: 'expressions', shapes: valid, jawBone: null };
  }

  // 2. heuristic single-shape fallback
  const generic = FALLBACK_NAMES.find((n) => available.has(n));
  if (generic) {
    devWarn(
      `lipsync:fallback:${generic}`,
      `Requested mouth shapes are not registered on this VRM. Using "${generic}" as a single fallback shape.`,
    );
    return { mode: 'expressions', shapes: [generic as ExpressionName], jawBone: null };
  }

  // 3. jaw bone direct
  const jaw = findJaw(vrm);
  if (jaw) {
    devWarn(
      'lipsync:fallback:jaw',
      'No mouth expressions registered on this VRM. Falling back to jaw bone rotation.',
    );
    return { mode: 'jaw', shapes: [], jawBone: jaw };
  }

  // 4. give up
  devWarn(
    'lipsync:disabled',
    'Lip sync disabled: no mouth expressions and no jaw bone available on this VRM.',
  );
  return { mode: 'disabled', shapes: [], jawBone: null };
}
