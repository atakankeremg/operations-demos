import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    // Each demo is loaded on demand; the UI libraries make up the larger chunks.
    chunkSizeWarningLimit: 1300,
    rollupOptions: {
      onwarn(warning, warn) {
        // "use client" directives inside UI libraries are irrelevant when bundling.
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE') return
        warn(warning)
      }
    }
  }
})
