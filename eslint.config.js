import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
  {
    // The entry file mounts the app; it is never hot-swapped as a component module.
    files: ['src/main.jsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    // Video studio: browser scripts that share globals through window, plus a small Node server.
    files: ['tools/video-studio/**/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: { ...globals.browser, CLIPS: 'readonly', encodeCanvas: 'readonly', muxMp4: 'readonly' },
    },
  },
  {
    files: ['tools/video-studio/studio.js'],
    languageOptions: { globals: globals.node },
  },
])
