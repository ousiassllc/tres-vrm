import { describe, expect, test } from 'bun:test';
import { effectScope } from 'vue';
import { AnimationClip, Group, VectorKeyframeTrack } from 'three';
import type { VRM } from '@pixiv/three-vrm';
import { useVrmAnimation } from '../src/composables/animation/use-vrm-animation';

function fakeVrm(): VRM {
  const scene = new Group();
  scene.name = 'Avatar';
  return { meta: {}, scene } as unknown as VRM;
}

function makeClip(name: string, duration = 0.5): AnimationClip {
  const track = new VectorKeyframeTrack(
    '.position',
    [0, duration],
    [0, 0, 0, 0, 1, 0],
  );
  return new AnimationClip(name, duration, [track]);
}

describe('useVrmAnimation', () => {
  test('crossfade で current が新しいクリップ名に切り替わる', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const vrm = fakeVrm();
      const a = useVrmAnimation(() => vrm, () => null, { autoplay: false });
      a.registerClip('idle', makeClip('idle'));
      await a.crossfade(makeClip('wave'), 0);
      expect(a.current.value).toBe('wave');
    });
    scope.stop();
  });

  test('onLoop は mixer の loop イベントで該当 action 名と count を渡して呼ばれる', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const vrm = fakeVrm();
      const a = useVrmAnimation(() => vrm, () => null, { autoplay: false });
      const events: Array<{ name: string | null; count: number }> = [];
      a.onLoop((e) => events.push(e));
      const clip = makeClip('walk', 0.5);
      a.registerClip('walk', clip);
      await a.crossfade(clip, 0);

      const action = a.mixer.value!.clipAction(clip);
      a.mixer.value!.dispatchEvent({ type: 'loop', action, loopDelta: 1 } as never);
      a.mixer.value!.dispatchEvent({ type: 'loop', action, loopDelta: 1 } as never);
      expect(events).toHaveLength(2);
      expect(events[0]?.name).toBe('walk');
      expect(events[0]?.count).toBe(1);
      expect(events[1]?.count).toBe(2);
    });
    scope.stop();
  });

  test('onFinish は finished イベントで current=null と name を返す', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const vrm = fakeVrm();
      const a = useVrmAnimation(() => vrm, () => null, { autoplay: false });
      const events: Array<{ name: string | null }> = [];
      a.onFinish((e) => events.push(e));
      const clip = makeClip('jump', 0.2);
      a.registerClip('jump', clip);
      await a.crossfade(clip, 0);

      const action = a.mixer.value!.clipAction(clip);
      a.mixer.value!.dispatchEvent({ type: 'finished', action, direction: 1 } as never);
      expect(events).toHaveLength(1);
      expect(events[0]?.name).toBe('jump');
      expect(a.current.value).toBeNull();
    });
    scope.stop();
  });

  test('removeClip で actions から削除し current を null にする', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const vrm = fakeVrm();
      const a = useVrmAnimation(() => vrm, () => null, { autoplay: false });
      const clip = makeClip('jump');
      a.registerClip('jump', clip);
      await a.crossfade(clip, 0);
      expect(a.current.value).toBe('jump');
      a.removeClip('jump');
      expect(a.current.value).toBeNull();
    });
    scope.stop();
  });

  test('onLoop の解除関数は二重呼び出しに耐える', async () => {
    const scope = effectScope();
    await scope.run(async () => {
      const vrm = fakeVrm();
      const a = useVrmAnimation(() => vrm, () => null, { autoplay: false });
      const off = a.onLoop(() => {});
      off();
      off();
      // ハンドラが残っていない: dispatch しても events は増えない
      const events: Array<{ count: number }> = [];
      const off2 = a.onLoop((e) => events.push({ count: e.count }));
      off2();
      a.mixer.value?.dispatchEvent({ type: 'loop', action: {} as never, loopDelta: 1 } as never);
      expect(events).toEqual([]);
    });
    scope.stop();
  });
});
