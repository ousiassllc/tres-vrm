import { describe, expect, test } from 'bun:test';
import { effectScope } from 'vue';
import { AnimationClip, Group, VectorKeyframeTrack } from 'three';
import type { VRM } from '@pixiv/three-vrm';
import { useVrmAnimation } from '../src/composables/animation/use-vrm-animation';

function fakeVrm(): VRM {
  return { meta: {}, scene: new Group() } as unknown as VRM;
}
function clip(name: string, duration = 0.5): AnimationClip {
  return new AnimationClip(name, duration, [
    new VectorKeyframeTrack('.position', [0, duration], [0, 0, 0, 0, 1, 0]),
  ]);
}

describe('useVrmAnimation extra', () => {
  test('pause → play(undefined) で current action が resume される', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const vrm = fakeVrm();
      const a = useVrmAnimation(() => vrm, () => null, { autoplay: false });
      const c = clip('walk');
      a.registerClip('walk', c);
      await a.crossfade(c, 0);
      expect(a.current.value).toBe('walk');

      const action = a.mixer.value!.clipAction(c);
      a.pause();
      expect(action.paused).toBe(true);

      // play(undefined) で resume
      await a.play();
      expect(action.paused).toBe(false);
    });
    scope.stop();
  });

  test('setTimeScale で current action の timeScale が変わる', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const vrm = fakeVrm();
      const a = useVrmAnimation(() => vrm, () => null, { autoplay: false });
      const c = clip('run');
      a.registerClip('run', c);
      await a.crossfade(c, 0);

      a.setTimeScale(2.0);
      const action = a.mixer.value!.clipAction(c);
      expect(action.timeScale).toBe(2.0);

      a.setTimeScale(0.5);
      expect(action.timeScale).toBe(0.5);
    });
    scope.stop();
  });

  test('current が無い時 setTimeScale は no-op', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const vrm = fakeVrm();
      const a = useVrmAnimation(() => vrm, () => null, { autoplay: false });
      expect(() => a.setTimeScale(1.5)).not.toThrow();
    });
    scope.stop();
  });

  test('stop の後 current が null に戻り、play(undefined) でも resume されない', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const vrm = fakeVrm();
      const a = useVrmAnimation(() => vrm, () => null, { autoplay: false });
      const c = clip('stopme');
      a.registerClip('stopme', c);
      await a.crossfade(c, 0);
      a.stop();
      expect(a.current.value).toBeNull();
      await a.play();
      expect(a.current.value).toBeNull();
    });
    scope.stop();
  });

  test('crossfade で 2 つのクリップを切り替え、current が更新される', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const vrm = fakeVrm();
      const a = useVrmAnimation(() => vrm, () => null, { autoplay: false });
      await a.crossfade(clip('idle'), 0);
      expect(a.current.value).toBe('idle');
      await a.crossfade(clip('wave'), 100);
      expect(a.current.value).toBe('wave');
    });
    scope.stop();
  });

  test('update(dt) を呼ぶと mixer.time が経過する', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const vrm = fakeVrm();
      const a = useVrmAnimation(() => vrm, () => null, { autoplay: false });
      await a.crossfade(clip('walk', 1), 0);
      const t0 = a.mixer.value!.time;
      a.update(0.05);
      a.update(0.05);
      a.update(0.05);
      expect(a.mixer.value!.time - t0).toBeCloseTo(0.15, 2);
    });
    scope.stop();
  });
});
