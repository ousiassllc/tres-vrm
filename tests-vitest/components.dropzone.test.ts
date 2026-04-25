import { describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import TresVrmDropzone from '../src/components/core/TresVrmDropzone.vue';

describe('<TresVrmDropzone> SFC mount', () => {
  test('input change で drop イベントが発火し File[] が emit される', async () => {
    const wrapper = mount(TresVrmDropzone, { props: { accept: '.vrm' } });
    const file = new File(['x'], 'a.vrm', { type: 'application/octet-stream' });
    const input = wrapper.find('input[type="file"]').element as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    const events = wrapper.emitted('drop');
    expect(events).toBeDefined();
    expect(events?.[0]?.[0]).toEqual([file]);
  });

  test('multiple=true で複数ファイルを通す', async () => {
    const wrapper = mount(TresVrmDropzone, { props: { multiple: true } });
    const files = [new File(['1'], 'a.vrm'), new File(['2'], 'b.vrm')];
    const input = wrapper.find('input[type="file"]').element as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: files });
    input.dispatchEvent(new Event('change'));
    const events = wrapper.emitted('drop');
    expect(events?.[0]?.[0]).toEqual(files);
  });
});
