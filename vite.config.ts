/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// GitHub Pages serves the site under /<repo>/, so the build, and the preview
// that serves that build, use the same base. Only the dev server stays at /.
export default defineConfig(({ command, mode }) => ({
  base: command === 'build' || mode === 'production' ? '/Weather-App/' : '/',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/main.tsx', 'src/types.ts'],
    },
  },
}))
