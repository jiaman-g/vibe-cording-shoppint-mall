import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const root = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(root, 'src'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        timeout: 30_000,
        proxyTimeout: 30_000,
        rewrite: (pathname) => {
          const next = pathname.replace(/^\/api/, '')
          return next.length > 0 ? next : '/'
        },
      },
    },
  },
  preview: {
    port: 4173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        timeout: 30_000,
        proxyTimeout: 30_000,
        rewrite: (pathname) => {
          const next = pathname.replace(/^\/api/, '')
          return next.length > 0 ? next : '/'
        },
      },
    },
  },
})
