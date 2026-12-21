// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'server/*'],
  },
  {
    // The app does not use the React Compiler. These compiler-oriented rules flag the
    // standard `useRef(new Animated.Value(0)).current` animation pattern and timestamps
    // taken for game timing, so keep them visible as warnings rather than errors.
    rules: {
      'react-hooks/refs': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/immutability': 'warn',
    },
  },
]);
