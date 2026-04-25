import { createApp, type App, type Component } from 'vue';

export interface MountResult<T = unknown> {
  app: App;
  vm: T;
  el: HTMLElement;
  unmount: () => void;
}

export function mountIn<T = unknown>(
  component: Component,
  options: { props?: Record<string, unknown>; setup?: () => void } = {},
): MountResult<T> {
  const el = document.createElement('div');
  document.body.appendChild(el);
  const app = createApp(component, options.props ?? {});
  if (options.setup) {
    const original = app._context.config.globalProperties;
    void original;
  }
  const vm = app.mount(el) as T;
  return {
    app,
    vm,
    el,
    unmount() {
      app.unmount();
      el.remove();
    },
  };
}
