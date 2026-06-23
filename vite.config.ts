import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
//
// `base: './'` (instead of an absolute path) makes the production build use
// relative asset URLs. That means the exact same build works whether it's
// served from https://<user>.github.io/ (user/org page) or
// https://<user>.github.io/<repo>/ (project page) — no repo name to hardcode.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    // Keep the heavy, rarely-changing document libraries in their own chunks
    // so a content/UI change doesn't force users to re-download pdf.js etc.
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('pdfjs-dist')) return 'pdf'
          if (id.includes('mammoth') || id.includes('node_modules/xlsx')) return 'office'
          if (id.includes('marked') || id.includes('dompurify')) return 'preview'
          return undefined
        },
      },
    },
    chunkSizeWarningLimit: 1200,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: true,
  },
})
