import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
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
    rules: {
      // React 17+ ใช้ new JSX transform ไม่ต้อง import React แล้ว
      'react/react-in-jsx-scope': 'off',
      // ปิด no-unescaped-entities (Don't, We're ฯลฯ ใน JSX)
      'react/no-unescaped-entities': 'off',
      // ใช้ TypeScript no-unused-vars แทน JS ธรรมดา
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // อนุญาต explicit any เฉพาะเมื่อจำเป็น
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
])
