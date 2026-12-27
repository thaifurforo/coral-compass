import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

const persistenceMessage = 'mova a leitura e a gravação para Repository'
const domainMessage = 'mova a regra para Service'
const runtimeMessage = 'a UI chama só o Runtime'

function restricted(patterns) {
  return {
    'no-restricted-imports': ['error', { patterns }],
  }
}

export default defineConfig([
  globalIgnores(['dist', 'e2e', 'fixtures', 'node_modules', 'playwright.config.ts']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    files: ['src/types/**/*.{ts,tsx}'],
    rules: restricted([
      {
        regex: '(^|/)(config|repository|service|runtime|ui)(/|$)',
        message: 'Types não importa outra camada.',
      },
    ]),
  },
  {
    files: ['src/config/**/*.{ts,tsx}'],
    rules: restricted([
      {
        regex: '(^|/)(repository|service|runtime|ui)(/|$)',
        message: persistenceMessage,
      },
    ]),
  },
  {
    files: ['src/repository/**/*.{ts,tsx}'],
    rules: restricted([
      {
        regex: '(^|/)(service|runtime|ui)(/|$)',
        message: domainMessage,
      },
    ]),
  },
  {
    files: ['src/service/**/*.{ts,tsx}'],
    rules: restricted([
      {
        regex: '(^|/)(runtime|ui)(/|$)',
        message: runtimeMessage,
      },
    ]),
  },
  {
    files: ['src/runtime/**/*.{ts,tsx}'],
    rules: restricted([
      {
        regex: '(^|/)ui(/|$)',
        message: runtimeMessage,
      },
    ]),
  },
  {
    files: ['src/ui/**/*.{ts,tsx}', 'fixtures/**/*.{ts,tsx}'],
    rules: restricted([
      {
        regex: '(^|/)repository(/|$)',
        message: persistenceMessage,
      },
      {
        regex: '(^|/)service(/|$)',
        message: domainMessage,
      },
      {
        regex: '(^|/)config(/|$)',
        message: persistenceMessage,
      },
    ]),
  },
])
