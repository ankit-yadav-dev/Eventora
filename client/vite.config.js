import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'

// https://vite.dev/config/
export default defineConfig({
  // Nginx allows only same-origin font files, including small font subsets.
  build: { assetsInlineLimit: 0 },
  server: { proxy: { '/api': 'http://127.0.0.1:5000' } },
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
})
