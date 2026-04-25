export interface TresVrmModuleOptions {
  devtools?: boolean;
  autoImport?: boolean;
  components?: boolean | { prefix?: string };
  composables?: boolean;
  cacheRoutes?: string[];
  ssrPlaceholder?: 'transparent' | 'opaque';
}

export const DEFAULT_MODULE_OPTIONS: Required<Omit<TresVrmModuleOptions, 'cacheRoutes' | 'components'>> & {
  components: TresVrmModuleOptions['components'];
  cacheRoutes: string[];
} = {
  devtools: true,
  autoImport: true,
  components: true,
  composables: true,
  cacheRoutes: [],
  ssrPlaceholder: 'transparent',
};
