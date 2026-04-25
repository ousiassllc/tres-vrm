import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import {
  defineNuxtModule,
  addImports,
  addComponent,
  addPlugin,
  addServerHandler,
  createResolver,
} from '@nuxt/kit';
import { DEFAULT_MODULE_OPTIONS, type TresVrmModuleOptions } from './options';

export type { TresVrmModuleOptions };

const COMPONENTS = [
  'TresVrm',
  'TresVrmDropzone',
  'TresVrmExpression',
  'TresVrmPose',
  'TresVrmLookAt',
  'TresVrmAnimation',
  'TresVrmCameraRig',
  'TresVrmOutline',
  'TresVrmInspector',
  'TresVrmGround',
];

const COMPOSABLES = [
  'useVrm',
  'useVrmLoader',
  'useVrmMeta',
  'useVrmContext',
  'useExpression',
  'useBlink',
  'useLipSync',
  'useLookAt',
  'useFirstPerson',
  'useHumanoid',
  'useRetarget',
  'useVrmAnimation',
  'useMixamoAnimation',
  'useAnimationMixer',
  'useIdle',
  'useSpringBone',
  'useNodeConstraint',
  'useMToon',
  'useCameraRig',
  'useVrmDevtools',
  'defineVrmExtension',
  'useVrmExtension',
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const _module: any = defineNuxtModule<TresVrmModuleOptions>({
  meta: {
    name: 'tres-vrm',
    configKey: 'tresVrm',
    compatibility: { nuxt: '>=3.10.0' },
  },
  defaults: DEFAULT_MODULE_OPTIONS,
  setup(options, nuxt) {
    const opts = { ...DEFAULT_MODULE_OPTIONS, ...options };
    const resolver = createResolver(import.meta.url);

    // Resolve path to the published package or local src
    const pkgRoot = (() => {
      try {
        const here = typeof __filename !== 'undefined'
          ? __filename
          : fileURLToPath(import.meta.url);
        return dirname(here);
      } catch {
        return resolver.resolve('.');
      }
    })();
    void pkgRoot;
    void createRequire; // referenced for typing

    // 1. composable auto-imports
    if (opts.autoImport && opts.composables !== false) {
      for (const name of COMPOSABLES) {
        addImports({ name, from: 'tres-vrm' });
      }
      addImports({ name: 'useVrmAsset', from: resolver.resolve('./runtime/use-vrm-asset') });
    }

    // 2. component auto-imports
    if (opts.components !== false) {
      const prefix = typeof opts.components === 'object' && opts.components?.prefix
        ? opts.components.prefix
        : '';
      for (const c of COMPONENTS) {
        addComponent({
          name: prefix ? `${prefix}${c.replace(/^Tres/, '')}` : c,
          export: c,
          filePath: 'tres-vrm',
        });
      }
    }

    // 3. devtools tab
    if (opts.devtools && nuxt.options.dev) {
      const hooks = nuxt.hook as unknown as (
        name: string,
        cb: (api: { addCustomTab: (tab: unknown) => void }) => void,
      ) => void;
      hooks('devtools:customTabs', (api) => {
        api.addCustomTab({
          name: 'tres-vrm',
          title: 'tres-vrm',
          icon: 'carbon:cube',
          view: { type: 'iframe', src: '/__tres_vrm_devtools__' },
        });
      });
    }

    // 4. routeRules cache helper
    if (opts.cacheRoutes && opts.cacheRoutes.length > 0) {
      const optionsAny = nuxt.options as unknown as {
        routeRules?: Record<string, { headers?: Record<string, string> }>;
      };
      const rules = (optionsAny.routeRules ??= {});
      for (const pattern of opts.cacheRoutes) {
        rules[pattern] = {
          ...(rules[pattern] ?? {}),
          headers: {
            ...(rules[pattern]?.headers ?? {}),
            'cache-control': 'public, max-age=31536000, immutable',
          },
        };
      }
    }

    // 5. devtools server route (iframe handler)
    if (opts.devtools && nuxt.options.dev) {
      addServerHandler({
        route: '/__tres_vrm_devtools__',
        handler: resolver.resolve('./runtime/devtools-handler'),
      });
    }

    // 6. SSR placeholder component (Nuxt 専用、ssrPlaceholder の値を反映)
    addComponent({
      name: 'TresVrmSsrPlaceholder',
      filePath: resolver.resolve('./runtime/TresVrmSsrPlaceholder.vue'),
    });

    // 7. plugin to inject runtime config
    addPlugin(resolver.resolve('./runtime/plugin'));

    // 8. expose runtime config (used by SSR placeholder, devtools settings)
    nuxt.options.runtimeConfig.public.tresVrm = {
      devtools: opts.devtools ?? true,
      ssrPlaceholder: opts.ssrPlaceholder ?? 'transparent',
    };
  },
});

export default _module;
