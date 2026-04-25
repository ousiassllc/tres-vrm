import vueTsConfig from '@vue/eslint-config-typescript';
import vue from 'eslint-plugin-vue';

export default [
  ...vue.configs['flat/recommended'],
  ...vueTsConfig(),
  {
    rules: {
      'vue/multi-word-component-names': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },
  {
    ignores: ['dist/', 'node_modules/', 'examples/', 'coverage/', 'src/module/runtime/'],
  },
];
