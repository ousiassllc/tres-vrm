<script setup lang="ts">
import {
  computed,
  onScopeDispose,
  provide,
  ref,
  toRef,
  watch,
  watchEffect,
  type PropType,
} from 'vue';
import { Euler, Vector3 } from 'three';
import { useLoop, useTresContext } from '@tresjs/core';
import {
  AnimationStateKey,
  ExpressionStateKey,
  LookAtStateKey,
  SpringBoneStateKey,
  VrmContextKey,
  VrmInjectionKey,
  type AnimationStateValue,
  type ExpressionStateValue,
  type LookAtStateValue,
  type SpringBoneStateValue,
  type VrmContextValue,
} from '../../context/keys';
import { useVrm } from '../../composables/core/use-vrm';
import { useExpression } from '../../composables/expression/use-expression';
import { useBlink } from '../../composables/expression/use-blink';
import { useLookAt, bindCameraForLookAt, LOOKAT_TICK_KEY } from '../../composables/lookat/use-lookat';
import { useSpringBone, SPRINGBONE_TICK_KEY } from '../../composables/springbone/use-springbone';
import { useNodeConstraint, CONSTRAINT_TICK_KEY } from '../../composables/constraint/use-node-constraint';
import { useVrmAnimation } from '../../composables/animation/use-vrm-animation';
import { useMToon } from '../../composables/mtoon/use-mtoon';
import { detectVrmVersion } from '../../compat/normalize';
import { disposeObject3D } from '../../utils/dispose';
import type {
  CompatMode,
  ExpressionName,
  LookAtTarget,
  MToonOptions,
  VrmSource,
  HumanoidBoneName,
  BoneTransform,
} from '../../types';

const props = defineProps({
  src: { type: [String, Object] as PropType<VrmSource>, required: true },
  position: { type: [Array, Object] as PropType<[number, number, number] | Vector3>, default: () => [0, 0, 0] },
  rotation: { type: [Array, Object] as PropType<[number, number, number] | Euler>, default: () => [0, 0, 0] },
  scale: { type: [Number, Array] as PropType<number | [number, number, number]>, default: 1 },
  autoLookAt: { type: Boolean, default: true },
  autoBlink: { type: Boolean, default: true },
  springBone: { type: Boolean, default: true },
  nodeConstraint: { type: Boolean, default: true },
  mtoon: { type: Object as PropType<MToonOptions>, default: undefined },
  compat: { type: String as PropType<CompatMode>, default: 'auto' },
  placeholderHeight: { type: [Number, String], default: 0 },
  modelExpression: { type: Object as PropType<Partial<Record<ExpressionName, number>>>, default: undefined },
  modelLookAt: { type: null as unknown as PropType<LookAtTarget>, default: null },
  modelPose: { type: Object as PropType<Partial<Record<HumanoidBoneName, BoneTransform>>>, default: undefined },
});

const emit = defineEmits<{
  load: [{ source: VrmSource }];
  progress: [number];
  loaded: [import('@pixiv/three-vrm').VRM];
  error: [Error];
  'update:expression': [Partial<Record<ExpressionName, number>>];
  'update:lookAt': [LookAtTarget];
  'update:pose': [Partial<Record<HumanoidBoneName, BoneTransform>>];
}>();

defineSlots<{
  default(props: { vrm: import('@pixiv/three-vrm').VRM | null; status: string; progress: number; error: Error | null }): unknown;
  loading(props: { progress: number }): unknown;
  error(props: { error: Error; retry: () => void }): unknown;
}>();

const tres = useTresContext();
const loop = useLoop();
const onLoop = (cb: (ctx: { delta: number }) => void): unknown =>
  (loop as unknown as { onBeforeRender: (cb: (ctx: { delta: number }) => void) => unknown }).onBeforeRender(cb);

const { vrm, status, progress, error, reload } = useVrm(toRef(props, 'src'), {
  autoLookAt: props.autoLookAt,
  autoBlink: props.autoBlink,
  springBone: props.springBone,
  nodeConstraint: props.nodeConstraint,
  mtoon: props.mtoon,
  compat: props.compat,
  onProgress: (p) => emit('progress', p),
});

emit('load', { source: props.src });

watch(vrm, (v) => {
  if (v) emit('loaded', v);
});
watch(error, (e) => {
  if (e) emit('error', e);
});

const version = computed(() => detectVrmVersion(vrm.value));

const ctx: VrmContextValue = {
  vrm,
  status,
  progress,
  error,
  version,
  reloadToken: ref(0),
  reload: () => {
    void reload();
  },
};

const expression = useExpression(vrm);
const lookAt = useLookAt(vrm, toRef(props, 'modelLookAt'));
const spring = useSpringBone(vrm);
const constraint = useNodeConstraint(vrm);
const animation = useVrmAnimation(vrm, () => null, { autoplay: false });
useMToon(vrm);
if (props.autoBlink) useBlink(vrm);

const expressionState: ExpressionStateValue = {
  values: expression.values,
  set: (n, v) => {
    expression.set(n, v);
    emit('update:expression', collectExpressionMap());
  },
  setMany: (m) => {
    expression.setMany(m);
    emit('update:expression', collectExpressionMap());
  },
  reset: expression.reset,
};

function collectExpressionMap(): Partial<Record<ExpressionName, number>> {
  const out: Partial<Record<ExpressionName, number>> = {};
  for (const [k, r] of expression.values) out[k] = r.value;
  return out;
}

const lookAtState: LookAtStateValue = {
  target: lookAt.target,
  enabled: lookAt.enabled,
  rangeYawDeg: lookAt.rangeYawDeg,
  rangePitchDeg: lookAt.rangePitchDeg,
};

const springState: SpringBoneStateValue = {
  enabled: spring.enabled,
  stiffness: spring.stiffness,
  drag: spring.drag,
  gravityDir: spring.gravityDir,
  gravityPower: spring.gravityPower,
  collidersEnabled: spring.collidersEnabled,
};

const animationState: AnimationStateValue = {
  current: animation.current,
  play: (src, opts) => (src !== undefined ? animation.crossfade(src, opts?.fadeInMs ?? 0) : animation.play(opts)),
  crossfade: animation.crossfade,
  pause: animation.pause,
  stop: animation.stop,
  registerClip: animation.registerClip,
  removeClip: animation.removeClip,
  onLoop: animation.onLoop,
  onFinish: animation.onFinish,
  setTimeScale: animation.setTimeScale,
};

provide(VrmContextKey, ctx);
provide(VrmInjectionKey, vrm);
provide(ExpressionStateKey, expressionState);
provide(LookAtStateKey, lookAtState);
provide(SpringBoneStateKey, springState);
provide(AnimationStateKey, animationState);

defineExpose({ vrm, status, progress, error, expression: expressionState });

watchEffect(() => {
  if (!vrm.value) return;
  const scene = tres.scene.value;
  if (!scene) return;
  scene.add(vrm.value.scene);
  bindCameraForLookAt(vrm.value, tres.camera.value ?? null);
  applyTransform();
});

watch(() => props.modelExpression, (m) => {
  if (m) expression.setMany(m);
}, { deep: true, immediate: true });

watch(() => props.modelPose, (pose) => {
  if (!pose || !vrm.value) return;
  const humanoid = vrm.value.humanoid as unknown as {
    getNormalizedBoneNode?: (n: string) => import('three').Object3D | null;
  };
  for (const [name, t] of Object.entries(pose)) {
    if (!t) continue;
    const node = humanoid.getNormalizedBoneNode?.(name);
    if (!node) continue;
    if (t.position) node.position.set(...t.position);
    if (t.rotation) node.quaternion.set(...t.rotation);
    if (t.scale) node.scale.set(...t.scale);
  }
}, { deep: true });

function applyTransform(): void {
  if (!vrm.value) return;
  const root = vrm.value.scene;
  const p = props.position;
  const r = props.rotation;
  const s = props.scale;
  if (Array.isArray(p)) root.position.set(p[0], p[1], p[2]);
  else if (p instanceof Vector3) root.position.copy(p);
  if (Array.isArray(r)) root.rotation.set(r[0], r[1], r[2]);
  else if (r instanceof Euler) root.rotation.copy(r);
  if (typeof s === 'number') root.scale.set(s, s, s);
  else root.scale.set(s[0], s[1], s[2]);
}

watch(() => [props.position, props.rotation, props.scale], applyTransform, { deep: true });

let disposed = false;
const offLoop = onLoop(({ delta }: { delta: number }) => {
  if (disposed || !vrm.value) return;
  // 1. AnimationMixer first
  animation.update(delta);
  // 2. LookAt
  if (props.autoLookAt) {
    const fn = (vrm.value as unknown as Record<symbol, (dt: number) => void>)[LOOKAT_TICK_KEY];
    if (fn) fn(delta);
    else vrm.value.lookAt?.update?.(delta);
  }
  // 3. Expressions
  vrm.value.expressionManager?.update?.();
  // 4. NodeConstraint
  if (props.nodeConstraint) constraint.tick(delta);
  // 5. SpringBone
  if (props.springBone) spring.tick(delta);
  // 6. extension ticks
  for (const sym of [SPRINGBONE_TICK_KEY, CONSTRAINT_TICK_KEY]) {
    void sym;
  }
  // 7. master vrm.update for any remaining。
  // VRM が disposed 直後の race で内部 bone が null になることがあるため try/catch で吸収する。
  try {
    vrm.value.update?.(delta);
  } catch {
    // noop: dispose / re-load の race。次フレームで安定する。
  }
});

onScopeDispose(() => {
  disposed = true;
  if (typeof offLoop === 'function') {
    try {
      (offLoop as () => void)();
    } catch {
      // noop
    }
  }
  if (vrm.value) {
    disposeObject3D(vrm.value.scene);
  }
});
</script>

<template>
  <slot
    :vrm="vrm"
    :status="status"
    :progress="progress"
    :error="error"
  />
  <slot
    v-if="status === 'loading'"
    name="loading"
    :progress="progress"
  />
  <slot
    v-if="status === 'error' && error"
    name="error"
    :error="error"
    :retry="ctx.reload"
  />
</template>
