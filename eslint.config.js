import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: [
      'dist',
      'dist-pages',
      'review-artifacts',
      'coverage',
      'playwright-report',
      'test-results',
      'tools/cloudflare-poc/.wrangler/',
      'tools/matrix-poc/.local/',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['tools/{cloudflare-poc,matrix-poc}/**/*.mjs'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser } },
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  prettier,
)
