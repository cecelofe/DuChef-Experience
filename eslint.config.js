const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  {
    ignores: ['dist/**', '.expo/**', 'node_modules/**'],
  },
  expoConfig,
  {
    rules: {
      'import/no-unresolved': 'off',
    },
  },
]);
