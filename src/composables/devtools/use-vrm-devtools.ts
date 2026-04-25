import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import { Vector3 } from 'three';
import type {
  HumanoidBoneNode,
  HumanoidBoneTree,
  VrmInstance,
  VrmDevtoolsSnapshot,
} from '../../types';
import { unifyMeta } from '../../compat/meta';

function buildBoneTree(vrm: VrmInstance | null): HumanoidBoneTree {
  if (!vrm) return { root: null };
  const humanoid = vrm.humanoid as unknown as {
    getNormalizedBoneNode?: (n: string) => import('three').Object3D | null;
  };
  const root = humanoid.getNormalizedBoneNode?.('hips') ?? null;
  function walk(o: import('three').Object3D | null): HumanoidBoneNode | null {
    if (!o) return null;
    const p = o.getWorldPosition(new Vector3());
    return {
      name: o.name,
      position: [p.x, p.y, p.z],
      children: o.children.map(walk).filter((x): x is HumanoidBoneNode => x !== null),
    };
  }
  return { root: walk(root) };
}

function readExpressions(vrm: VrmInstance | null): Record<string, number> {
  if (!vrm?.expressionManager) return {};
  const result: Record<string, number> = {};
  const mgr = vrm.expressionManager as unknown as {
    expressions?: Array<{ expressionName: string; weight: number }>;
  };
  for (const e of mgr.expressions ?? []) {
    result[e.expressionName] = e.weight;
  }
  return result;
}

export function useVrmDevtools(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
): { snapshot: ComputedRef<VrmDevtoolsSnapshot> } {
  const snapshot = computed<VrmDevtoolsSnapshot>(() => {
    const v = toValue(vrm);
    const meta = unifyMeta(v);
    return {
      meta: {
        title: meta?.title ?? '',
        author: meta?.author ?? '',
        thumbnail: meta?.thumbnail ?? '',
        version: meta?.version ?? '',
        allowedUserName: meta?.allowFlags.allowedUserName ?? '',
      },
      bones: buildBoneTree(v),
      expressions: readExpressions(v),
      animations: { current: null, weights: {} },
      perf: { frameMs: 0, drawCalls: 0, triangles: 0 },
    };
  });
  return { snapshot };
}
