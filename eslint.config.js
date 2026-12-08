const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  {
    ignores: [
      'dist/**',
      'dist-native/**',
      '.expo/**',
      'node_modules/**',
      'test-results/**',
      'playwright-report/**',
    ],
  },
  expoConfig,
  {
    rules: {
      'import/no-unresolved': 'off',
    },
  },
]);
