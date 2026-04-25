import { ref, shallowRef, watch, onScopeDispose, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { Object3D, Raycaster, Vector2, Vector3 } from 'three';
import type { LookAtTarget, VrmInstance } from '../../types';

export interface UseLookAtOptions {
  rangeYawDeg?: number;
  rangePitchDeg?: number;
  enabled?: MaybeRefOrGetter<boolean>;
}

export interface UseLookAtReturn {
  enabled: Ref<boolean>;
  target: Ref<LookAtTarget>;
  rangeYawDeg: Ref<number>;
  rangePitchDeg: Ref<number>;
}

const POINTER_PROBE = new Object3D();

function getCamera(vrm: VrmInstance | null): import('three').Camera | null {
  const v = vrm as { _tresVrmCamera?: import('three').Camera } | null;
  return v?._tresVrmCamera ?? null;
}

export function bindCameraForLookAt(vrm: VrmInstance | null, camera: import('three').Camera | null): void {
  if (!vrm) return;
  (vrm as unknown as { _tresVrmCamera: import('three').Camera | null })._tresVrmCamera = camera;
}

function pointerToWorld(
  camera: import('three').Camera,
  ndc: Vector2,
  out: Vector3,
): Vector3 {
  const ray = new Raycaster();
  ray.setFromCamera(ndc, camera);
  out.copy(ray.ray.origin).addScaledVector(ray.ray.direction, 1.5);
  return out;
}

export function useLookAt(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
  target: MaybeRefOrGetter<LookAtTarget>,
  options: UseLookAtOptions = {},
): UseLookAtReturn {
  const enabled = ref(options.enabled !== undefined ? Boolean(toValue(options.enabled)) : true);
  const targetRef = shallowRef<LookAtTarget>(toValue(target)) as Ref<LookAtTarget>;
  const rangeYawDeg = ref(options.rangeYawDeg ?? 90);
  const rangePitchDeg = ref(options.rangePitchDeg ?? 45);

  const ndc = new Vector2();
  function onPointerMove(e: PointerEvent): void {
    if (typeof window === 'undefined') return;
    ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
    ndc.y = -((e.clientY / window.innerHeight) * 2 - 1);
  }

  function attachPointer(): void {
    if (typeof window === 'undefined') return;
    window.addEventListener('pointermove', onPointerMove, { passive: true });
  }
  function detachPointer(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('pointermove', onPointerMove);
  }

  let pointerActive = false;
  watch(
    () => toValue(target),
    (t) => {
      targetRef.value = t;
      const want = t === 'pointer';
      if (want && !pointerActive) {
        attachPointer();
        pointerActive = true;
      } else if (!want && pointerActive) {
        detachPointer();
        pointerActive = false;
      }
    },
    { immediate: true },
  );

  if (options.enabled !== undefined) {
    watch(
      () => toValue(options.enabled!),
      (v) => {
        enabled.value = Boolean(v);
      },
    );
  }

  // Per-frame update bound to <TresVrm> (called externally by component)
  function tick(_dt: number): void {
    const v = toValue(vrm);
    if (!v?.lookAt || !enabled.value) return;
    const t = targetRef.value;
    const lookAt = v.lookAt as unknown as { target?: Object3D | null; update: (dt: number) => void };
    let probe: Object3D | null = null;

    if (t === null || t === undefined) {
      lookAt.target = null;
    } else if (t === 'pointer') {
      const camera = getCamera(v);
      if (camera) {
        const out = new Vector3();
        pointerToWorld(camera, ndc, out);
        POINTER_PROBE.position.copy(out);
        probe = POINTER_PROBE;
      }
    } else if (t === 'camera') {
      probe = getCamera(v) as Object3D | null;
    } else if (t instanceof Object3D) {
      probe = t;
    } else if (t instanceof Vector3) {
      POINTER_PROBE.position.copy(t);
      probe = POINTER_PROBE;
    } else if (typeof t === 'object' && 'value' in t) {
      const val = (t as { value: Vector3 | null }).value;
      if (val) {
        POINTER_PROBE.position.copy(val);
        probe = POINTER_PROBE;
      }
    }
    lookAt.target = probe;
    lookAt.update(_dt);
  }

  // Allow external tick by attaching to vrm via symbol-keyed slot
  const TICK_SLOT = Symbol.for('tres-vrm:lookat:tick');
  watch(
    () => toValue(vrm),
    (v) => {
      if (v) (v as unknown as Record<symbol, (dt: number) => void>)[TICK_SLOT] = tick;
    },
    { immediate: true },
  );

  onScopeDispose(() => {
    detachPointer();
    const v = toValue(vrm);
    if (v) delete (v as unknown as Record<symbol, unknown>)[TICK_SLOT];
  });

  return { enabled, target: targetRef, rangeYawDeg, rangePitchDeg };
}

export const LOOKAT_TICK_KEY = Symbol.for('tres-vrm:lookat:tick');
