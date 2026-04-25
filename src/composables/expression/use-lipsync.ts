import { ref, watch, onScopeDispose, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import type { AudioSource, ExpressionName, LipSyncOptions, VrmInstance } from '../../types';
import { detectVrmVersion, resolveExpressionName } from '../../compat/normalize';
import { resolveMouth, type ResolvedMouth } from './mouth-resolver';

export interface UseLipSyncReturn {
  enabled: Ref<boolean>;
  level: Ref<number>;
  start: () => void;
  stop: () => void;
}

const DEFAULT_SHAPES: ExpressionName[] = ['aa', 'ih', 'ou', 'ee', 'oh'];

interface Pipeline {
  ctx: AudioContext;
  analyser: AnalyserNode;
  sourceNode: AudioNode;
  rafId: number | null;
  destroy: () => void;
}

async function buildPipeline(source: AudioSource): Promise<Pipeline> {
  const Ctor = (window as unknown as { AudioContext: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
    .AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx: AudioContext = new Ctor();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.7;

  let sourceNode: AudioNode;
  let cleanup = (): void => {};

  if (source instanceof HTMLAudioElement) {
    sourceNode = ctx.createMediaElementSource(source);
    sourceNode.connect(analyser);
    analyser.connect(ctx.destination);
  } else if (typeof MediaStream !== 'undefined' && source instanceof MediaStream) {
    sourceNode = ctx.createMediaStreamSource(source);
    sourceNode.connect(analyser);
  } else {
    const buffer = source as AudioBuffer;
    const bs = ctx.createBufferSource();
    bs.buffer = buffer;
    bs.loop = false;
    bs.connect(analyser);
    analyser.connect(ctx.destination);
    bs.start(0);
    sourceNode = bs;
    cleanup = () => {
      try {
        bs.stop();
      } catch {
        // noop
      }
    };
  }

  return {
    ctx,
    analyser,
    sourceNode,
    rafId: null,
    destroy: () => {
      cleanup();
      try {
        sourceNode.disconnect();
      } catch {
        // noop
      }
      try {
        analyser.disconnect();
      } catch {
        // noop
      }
      void ctx.close();
    },
  };
}

function estimateVowel(spectrum: Uint8Array): { vowel: ExpressionName; level: number } {
  // Very rough formant approximation: split spectrum into 5 bands.
  let total = 0;
  const bandSize = Math.floor(spectrum.length / 5);
  const bands = [0, 0, 0, 0, 0];
  for (let i = 0; i < spectrum.length; i++) {
    total += spectrum[i] ?? 0;
    const idx = Math.min(4, Math.floor(i / bandSize));
    bands[idx] = (bands[idx] ?? 0) + (spectrum[i] ?? 0);
  }
  const level = Math.min(1, total / spectrum.length / 128);
  let maxIdx = 0;
  let maxVal = 0;
  for (let i = 0; i < bands.length; i++) {
    const v = bands[i] ?? 0;
    if (v > maxVal) {
      maxVal = v;
      maxIdx = i;
    }
  }
  const vowel = (DEFAULT_SHAPES[maxIdx] ?? 'aa') as ExpressionName;
  return { vowel, level };
}

export function useLipSync(
  vrm: MaybeRefOrGetter<VrmInstance | null>,
  source: MaybeRefOrGetter<AudioSource | null>,
  options: LipSyncOptions = {},
): UseLipSyncReturn {
  const cfg = {
    analyzer: options.analyzer ?? 'volume',
    gain: options.gain ?? 1.0,
    mouthShapes: options.mouthShapes ?? DEFAULT_SHAPES,
    smoothing: options.smoothing ?? 0.6,
  };
  const initial = options.enabled !== undefined ? Boolean(options.enabled) : true;
  const enabled = ref(initial);
  const level = ref(0);

  let pipeline: Pipeline | null = null;
  let lastVowel: ExpressionName | null = null;
  let resolved: ResolvedMouth = { mode: 'disabled', shapes: [], jawBone: null };
  let jawRest = 0;
  const data = new Uint8Array(1024);

  function setExpr(name: ExpressionName, value: number): void {
    const v = toValue(vrm);
    if (!v?.expressionManager) return;
    const ver = detectVrmVersion(v);
    try {
      v.expressionManager.setValue(resolveExpressionName(name, ver), value);
    } catch {
      // noop
    }
  }

  function pickVowelFromResolved(idx: number): ExpressionName {
    if (resolved.shapes.length === 0) return 'aa';
    return resolved.shapes[idx % resolved.shapes.length] as ExpressionName;
  }

  function applyMouth(vowel: ExpressionName, value: number): void {
    if (resolved.mode === 'expressions') {
      if (lastVowel && lastVowel !== vowel) setExpr(lastVowel, 0);
      setExpr(vowel, value);
      lastVowel = vowel;
    } else if (resolved.mode === 'jaw' && resolved.jawBone) {
      // open jaw proportionally; rotation around X (positive opens mouth on Y-up rigs)
      resolved.jawBone.rotation.x = jawRest + value * 0.45;
    }
  }

  function clearMouth(): void {
    if (resolved.mode === 'expressions' && lastVowel) {
      setExpr(lastVowel, 0);
      lastVowel = null;
    } else if (resolved.mode === 'jaw' && resolved.jawBone) {
      resolved.jawBone.rotation.x = jawRest;
    }
  }

  function loop(): void {
    if (!pipeline || !enabled.value) return;
    pipeline.rafId = requestAnimationFrame(loop);
    pipeline.analyser.getByteFrequencyData(data);

    let next = 0;
    let vowelIdx = 0;
    if (cfg.analyzer === 'vowel') {
      const e = estimateVowel(data);
      next = Math.min(1, e.level * cfg.gain);
      vowelIdx = DEFAULT_SHAPES.indexOf(e.vowel);
      if (vowelIdx < 0) vowelIdx = 0;
    } else {
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i] ?? 0;
      next = Math.min(1, (sum / data.length / 128) * cfg.gain);
      vowelIdx = 0;
    }
    level.value = level.value * cfg.smoothing + next * (1 - cfg.smoothing);
    applyMouth(pickVowelFromResolved(vowelIdx), level.value);
  }

  async function start(): Promise<void> {
    const src = toValue(source);
    if (!src) return;
    stop();
    resolved = resolveMouth(toValue(vrm), cfg.mouthShapes);
    if (resolved.mode === 'jaw' && resolved.jawBone) jawRest = resolved.jawBone.rotation.x;
    if (resolved.mode === 'disabled') return;
    pipeline = await buildPipeline(src);
    if (!enabled.value) return;
    loop();
  }

  function stop(): void {
    if (pipeline) {
      if (pipeline.rafId !== null) cancelAnimationFrame(pipeline.rafId);
      pipeline.destroy();
      pipeline = null;
    }
    clearMouth();
    level.value = 0;
  }

  watch(
    () => [toValue(source), enabled.value] as const,
    () => {
      if (enabled.value && toValue(source)) void start();
      else stop();
    },
    { immediate: true },
  );

  onScopeDispose(() => stop());

  return {
    enabled,
    level,
    start: () => void start(),
    stop,
  };
}
